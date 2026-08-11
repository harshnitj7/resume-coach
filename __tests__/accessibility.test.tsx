import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { DocumentForm } from "@/components/DocumentForm";
import { AnalysisResult } from "@/components/AnalysisResult";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import type { Analysis } from "@/lib/types";

expect.extend(toHaveNoViolations);

const sample: Analysis = {
  overallScore: 74,
  verdict: "Solid, needs numbers",
  summary: "Clear structure but light on quantified impact.",
  strengths: ["Clean chronological format", "Strong action verbs"],
  weaknesses: ["No metrics on any bullet", "Objective statement is generic"],
  atsKeywords: { present: ["React", "TypeScript"], missing: ["GraphQL"] },
  redlines: [
    { original: "Managed a team", revised: "Led 8 engineers across 3 releases", reason: "Quantify scope and impact." },
  ],
};

describe("accessibility (axe)", () => {
  it("DocumentForm has no detectable violations", async () => {
    const { container } = render(<DocumentForm onSubmit={vi.fn()} isSubmitting={false} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("AnalysisResult has no detectable violations", async () => {
    const { container } = render(<AnalysisResult analysis={sample} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("LoadingState has no detectable violations", async () => {
    const { container } = render(<LoadingState />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("ErrorState has no detectable violations", async () => {
    const { container } = render(<ErrorState message="Couldn't reach the AI service." onRetry={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
