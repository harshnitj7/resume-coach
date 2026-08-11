import { NextRequest, NextResponse } from "next/server";
import { AnalyzeRequestSchema, AnalyzeErrorBody } from "@/lib/types";
import { analyzeDocument, GeminiParseError, GeminiRequestError } from "@/lib/gemini";

export const runtime = "nodejs";

// Very small in-memory rate limiter: protects the (shared) API key from
// being burned through by a single client hammering the endpoint. This is
// per-server-instance, which is a known limitation on serverless — see the
// README's "known limitations" section for what a production version needs.
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  timestamps.push(now);
  hits.set(key, timestamps);
  return timestamps.length > MAX_REQUESTS_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (isRateLimited(ip)) {
    return NextResponse.json<AnalyzeErrorBody>(
      { error: "Too many requests. Wait a minute and try again." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json<AnalyzeErrorBody>(
      { error: "Server is missing GEMINI_API_KEY. Add it to .env.local and restart." },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<AnalyzeErrorBody>({ error: "Request body must be JSON." }, { status: 400 });
  }

  const parsedReq = AnalyzeRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json<AnalyzeErrorBody>(
      { error: parsedReq.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzeDocument(parsedReq.data, apiKey);
    return NextResponse.json(analysis, { status: 200 });
  } catch (err) {
    if (err instanceof GeminiParseError) {
      console.error("Gemini parse error:", err.message, err.raw?.slice(0, 500));
      return NextResponse.json<AnalyzeErrorBody>(
        { error: "The AI's response couldn't be read. Please try again." },
        { status: 502 }
      );
    }
    if (err instanceof GeminiRequestError) {
      console.error("Gemini request error:", err.message);
      const status = err.status === 429 ? 429 : 502;
      return NextResponse.json<AnalyzeErrorBody>(
        {
          error:
            status === 429
              ? "The AI service is rate-limited right now. Wait a moment and try again."
              : "Couldn't reach the AI service. Please try again.",
        },
        { status }
      );
    }
    console.error("Unexpected /api/analyze error:", err);
    return NextResponse.json<AnalyzeErrorBody>({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
