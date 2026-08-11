import { z } from "zod";

/** The two document types the coach knows how to review. */
export const DocumentType = z.enum(["resume", "cover_letter"]);
export type DocumentType = z.infer<typeof DocumentType>;

/**
 * A single "redline" — one concrete edit, shown the way a copyeditor would
 * mark it: what to cut, what to write instead, and why it matters.
 */
export const RedlineSchema = z.object({
  original: z.string().min(1),
  revised: z.string().min(1),
  reason: z.string().min(1),
});
export type Redline = z.infer<typeof RedlineSchema>;

export const AtsKeywordsSchema = z.object({
  present: z.array(z.string()),
  missing: z.array(z.string()),
});
export type AtsKeywords = z.infer<typeof AtsKeywordsSchema>;

/**
 * The full structured shape we require back from the model. Nothing reaches
 * the client unless it satisfies this schema — see lib/gemini.ts.
 */
export const AnalysisSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  verdict: z.string().min(1).max(80),
  summary: z.string().min(1).max(600),
  strengths: z.array(z.string()).min(1).max(6),
  weaknesses: z.array(z.string()).min(1).max(6),
  atsKeywords: AtsKeywordsSchema,
  redlines: z.array(RedlineSchema).min(1).max(8),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

/** Request body accepted by POST /api/analyze */
export const AnalyzeRequestSchema = z.object({
  documentType: DocumentType,
  text: z.string().min(50, "Paste at least a few sentences.").max(8000),
  jobDescription: z.string().max(4000).optional().default(""),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

/** Shape returned by the API on failure — always human-readable. */
export interface AnalyzeErrorBody {
  error: string;
  detail?: string;
}
