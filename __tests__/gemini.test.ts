import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { analyzeDocument, GeminiParseError } from "@/lib/gemini";
import type { AnalyzeRequest } from "@/lib/types";

const baseRequest: AnalyzeRequest = {
  documentType: "resume",
  text: "Managed a team of engineers and shipped several projects on time.",
  jobDescription: "",
};

const validAnalysis = {
  overallScore: 68,
  verdict: "Needs quantified impact",
  summary: "Reasonable structure but light on specifics.",
  strengths: ["Clear role progression"],
  weaknesses: ["No metrics"],
  atsKeywords: { present: ["engineering"], missing: ["leadership"] },
  redlines: [{ original: "Managed a team", revised: "Led a team of 6", reason: "Quantify scope." }],
};

function geminiResponse(text: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
    text: async () => text,
  };
}

function httpError(status: number) {
  return {
    ok: false,
    status,
    text: async () => "server error",
  };
}

describe("analyzeDocument", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("returns a validated Analysis on a clean first response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(geminiResponse(JSON.stringify(validAnalysis)));
    vi.stubGlobal("fetch", fetchMock);

    const result = await analyzeDocument(baseRequest, "test-key");

    expect(result.overallScore).toBe(68);
    expect(result.redlines[0].revised).toBe("Led a team of 6");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a transient 503 and succeeds on the second attempt", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(httpError(503))
      .mockResolvedValueOnce(geminiResponse(JSON.stringify(validAnalysis)));
    vi.stubGlobal("fetch", fetchMock);

    const promise = analyzeDocument(baseRequest, "test-key");
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result.overallScore).toBe(68);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("re-prompts with a stricter instruction when the model returns malformed JSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(geminiResponse("not valid json at all"))
      .mockResolvedValueOnce(geminiResponse(JSON.stringify(validAnalysis)));
    vi.stubGlobal("fetch", fetchMock);

    const promise = analyzeDocument(baseRequest, "test-key");
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result.overallScore).toBe(68);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // second call's prompt should contain the stricter follow-up nudge
    const secondCallBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(secondCallBody.contents[0].parts[0].text).toMatch(/ONLY the JSON object/);
  });

  it("throws GeminiParseError when the JSON structurally doesn't match the schema, even after retry", async () => {
    const malformedShape = { overallScore: "not-a-number" };
    const fetchMock = vi.fn().mockResolvedValue(geminiResponse(JSON.stringify(malformedShape)));
    vi.stubGlobal("fetch", fetchMock);

    const promise = analyzeDocument(baseRequest, "test-key");
    const assertion = expect(promise).rejects.toBeInstanceOf(GeminiParseError);
    await vi.runAllTimersAsync();
    await assertion;
  });

  it("gives up after repeated 500s and surfaces a GeminiRequestError", async () => {
    const fetchMock = vi.fn().mockResolvedValue(httpError(500));
    vi.stubGlobal("fetch", fetchMock);

    const promise = analyzeDocument(baseRequest, "test-key");
    const assertion = expect(promise).rejects.toThrow(/500/);
    await vi.runAllTimersAsync();
    await assertion;
  });
});
