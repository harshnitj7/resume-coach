import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AnalysisResult } from "@/components/AnalysisResult";
import type { Analysis } from "@/lib/types";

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

describe("AnalysisResult", () => {
  it("renders the score, verdict, and summary", () => {
    render(<AnalysisResult analysis={sample} />);
    expect(screen.getByText("74")).toBeInTheDocument();
    expect(screen.getByText("Solid, needs numbers")).toBeInTheDocument();
    expect(screen.getByText(/light on quantified impact/i)).toBeInTheDocument();
  });

  it("renders strengths and weaknesses", () => {
    render(<AnalysisResult analysis={sample} />);
    expect(screen.getByText("Clean chronological format")).toBeInTheDocument();
    expect(screen.getByText("No metrics on any bullet")).toBeInTheDocument();
  });

  it("renders present and missing ATS keywords distinctly", () => {
    render(<AnalysisResult analysis={sample} />);
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("+ GraphQL")).toBeInTheDocument();
  });

  it("renders each redline with original, revised, and reason", () => {
    render(<AnalysisResult analysis={sample} />);
    expect(screen.getByText("Managed a team")).toBeInTheDocument();
    expect(screen.getByText("Led 8 engineers across 3 releases")).toBeInTheDocument();
    expect(screen.getByText(/quantify scope and impact/i)).toBeInTheDocument();
  });
});
