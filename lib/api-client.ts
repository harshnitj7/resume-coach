import type { Analysis, AnalyzeErrorBody } from "./types";
import type { DocumentFormValues } from "@/components/DocumentForm";

export class ApiError extends Error {}

export async function fetchAnalysis(values: DocumentFormValues): Promise<Analysis> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new ApiError("The server sent back something unreadable. Please try again.");
  }

  if (!res.ok) {
    const message = (payload as AnalyzeErrorBody)?.error || "Something went wrong. Please try again.";
    throw new ApiError(message);
  }

  return payload as Analysis;
}
