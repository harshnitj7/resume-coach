"use client";

import { useState } from "react";
import { DocumentForm, type DocumentFormValues } from "@/components/DocumentForm";
import { AnalysisResult } from "@/components/AnalysisResult";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import { fetchAnalysis, ApiError } from "@/lib/api-client";
import type { Analysis } from "@/lib/types";

type Status = "idle" | "loading" | "success" | "error";

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastValues, setLastValues] = useState<DocumentFormValues | null>(null);

  async function runAnalysis(values: DocumentFormValues) {
    setLastValues(values);
    setStatus("loading");
    setErrorMessage("");
    try {
      const result = await fetchAnalysis(values);
      setAnalysis(result);
      setStatus("success");
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : "Unexpected error. Please try again.");
      setStatus("error");
    }
  }

  function retry() {
    if (lastValues) runAnalysis(lastValues);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line px-6 py-8 sm:px-10">
        <p className="font-utility text-xs tracking-widest text-graphite mb-2">AI WRITING COACH</p>
        <h1 className="font-display text-4xl sm:text-5xl text-ink">The Redline</h1>
        <p className="mt-2 max-w-xl text-ink-soft">
          Paste your résumé or cover letter. Get it marked up the way a sharp human editor would —
          scored, explained, and rewritten line by line.
        </p>
      </header>

      <main className="grid lg:grid-cols-2 gap-10 px-6 py-10 sm:px-10 max-w-6xl mx-auto">
        <div>
          <DocumentForm onSubmit={runAnalysis} isSubmitting={status === "loading"} />
        </div>

        <div className="lg:border-l lg:border-line lg:pl-10">
          {status === "idle" && (
            <div className="text-graphite">
              <h2 className="font-display text-2xl text-ink mb-2">The redline</h2>
              <p className="max-w-sm">
                Your marked-up feedback will appear here — a score, honest notes, and specific
                rewrites you can paste straight back in.
              </p>
            </div>
          )}
          {status === "loading" && <LoadingState />}
          {status === "error" && <ErrorState message={errorMessage} onRetry={retry} />}
          {status === "success" && analysis && <AnalysisResult analysis={analysis} />}
        </div>
      </main>

      <footer className="px-6 py-8 sm:px-10 text-xs text-graphite font-utility border-t border-line mt-6">
        Powered by Gemini 2.5 Flash · Nothing you paste is stored server-side.
      </footer>
    </div>
  );
}
