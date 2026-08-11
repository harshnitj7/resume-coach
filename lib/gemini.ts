import { Analysis, AnalysisSchema, AnalyzeRequest } from "./types";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const REQUEST_TIMEOUT_MS = 20_000;

/** Thrown when the network/API call itself fails (retryable). */
export class GeminiRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "GeminiRequestError";
  }
}

/** Thrown when the model responded but the JSON didn't match our schema. */
export class GeminiParseError extends Error {
  constructor(message: string, public readonly raw?: string) {
    super(message);
    this.name = "GeminiParseError";
  }
}

// The JSON Schema (Gemini's OpenAPI-subset dialect) we force the model to
// answer in, via generationConfig.responseSchema. This is what keeps the
// feature from being "a text box that echoes back" — the model can't ramble,
// it has to fill in a specific, checkable structure.
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    overallScore: { type: "INTEGER", description: "0-100 quality score" },
    verdict: { type: "STRING", description: "3-6 word headline verdict" },
    summary: { type: "STRING", description: "2-3 sentence overview" },
    strengths: { type: "ARRAY", items: { type: "STRING" } },
    weaknesses: { type: "ARRAY", items: { type: "STRING" } },
    atsKeywords: {
      type: "OBJECT",
      properties: {
        present: { type: "ARRAY", items: { type: "STRING" } },
        missing: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["present", "missing"],
    },
    redlines: {
      type: "ARRAY",
      description: "Concrete line edits, most impactful first",
      items: {
        type: "OBJECT",
        properties: {
          original: { type: "STRING", description: "Exact phrase to cut, copied verbatim from the source text" },
          revised: { type: "STRING", description: "The replacement phrase" },
          reason: { type: "STRING", description: "One sentence on why this is stronger" },
        },
        required: ["original", "revised", "reason"],
      },
    },
  },
  required: [
    "overallScore",
    "verdict",
    "summary",
    "strengths",
    "weaknesses",
    "atsKeywords",
    "redlines",
  ],
} as const;

function buildPrompt(req: AnalyzeRequest): string {
  const kind = req.documentType === "resume" ? "resume" : "cover letter";
  const jobBlock = req.jobDescription?.trim()
    ? `The candidate is applying to this specific job. Weigh your feedback, especially ATS keywords, against it:\n"""\n${req.jobDescription.trim()}\n"""\n`
    : `No specific job description was provided — give general best-practice feedback for a strong ${kind}.\n`;

  return `You are a blunt, expert career coach and professional copyeditor reviewing a ${kind}. You have read thousands of these and know exactly what gets a candidate rejected versus interviewed.

${jobBlock}
Here is the candidate's ${kind}, verbatim:
"""
${req.text.trim()}
"""

Review it and respond with the required JSON only. Rules for the fields:
- overallScore: honest 0-100. Do not grade on a curve; a mediocre document should score below 60.
- redlines: pick the 4-8 highest-impact sentences or phrases to fix. "original" must be copied EXACTLY as it appears in the source text above (so it can be located), even if short. Prefer fixing weak verbs, vague claims, and missing numbers over nitpicking style.
- weaknesses/strengths: be specific to THIS document, never generic filler like "good formatting".
- atsKeywords: only if a job description was given, otherwise infer likely keywords for this kind of role from the document itself.

Do not soften the feedback to be polite. Be constructive but direct.`;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Extracts the model's text output from a Gemini generateContent response. */
function extractText(payload: unknown): string {
  const candidates = (payload as { candidates?: unknown[] })?.candidates;
  const first = Array.isArray(candidates) ? candidates[0] : undefined;
  const parts = (first as { content?: { parts?: unknown[] } })?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p) => (p as { text?: string })?.text ?? "").join("")
    : "";
  if (!text) {
    throw new GeminiParseError("Model response had no text content", JSON.stringify(payload));
  }
  return text;
}

async function callGeminiOnce(prompt: string, apiKey: string): Promise<Analysis> {
  const url = `${API_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  let res: Response;
  try {
    res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
      },
      REQUEST_TIMEOUT_MS
    );
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    throw new GeminiRequestError(aborted ? "Request to Gemini timed out" : "Network error calling Gemini");
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new GeminiRequestError(`Gemini responded with ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const payload = await res.json();
  const text = extractText(payload);

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeminiParseError("Model did not return valid JSON", text);
  }

  const parsed = AnalysisSchema.safeParse(json);
  if (!parsed.success) {
    throw new GeminiParseError(`Model JSON didn't match the expected shape: ${parsed.error.message}`, text);
  }
  return parsed.data;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

/**
 * Calls Gemini with resilience: retries transient failures (timeouts, 5xx,
 * rate limits) with backoff, and retries malformed-JSON responses once with
 * a stricter follow-up nudge. Anything left over is surfaced as a typed
 * error for the route handler to translate into a friendly message.
 */
export async function analyzeDocument(req: AnalyzeRequest, apiKey: string): Promise<Analysis> {
  const prompt = buildPrompt(req);
  const attempts = [prompt, `${prompt}\n\nIMPORTANT: your previous response was not valid JSON matching the schema. Return ONLY the JSON object, no markdown fences, no commentary.`];

  let lastError: Error = new GeminiRequestError("Unknown error");

  for (let i = 0; i < attempts.length; i++) {
    const maxNetworkRetries = 2;
    for (let attempt = 0; attempt <= maxNetworkRetries; attempt++) {
      try {
        return await callGeminiOnce(attempts[i], apiKey);
      } catch (err) {
        lastError = err as Error;
        const isRequestError = err instanceof GeminiRequestError;
        const retryableStatus = isRequestError && err.status !== undefined && RETRYABLE_STATUS.has(err.status);
        const isTimeoutOrNetwork = isRequestError && err.status === undefined;

        if ((retryableStatus || isTimeoutOrNetwork) && attempt < maxNetworkRetries) {
          const delay = 500 * 2 ** attempt;
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        break; // move on to the next prompt attempt (or give up)
      }
    }
    if (!(lastError instanceof GeminiParseError)) break; // only retry the prompt itself on parse failures
  }

  throw lastError;
}
