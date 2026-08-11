import type { Analysis } from "@/lib/types";
import { ScoreStamp } from "./ScoreStamp";
import { RedlineCard } from "./RedlineCard";

export function AnalysisResult({ analysis }: { analysis: Analysis }) {
  return (
    <section aria-labelledby="results-heading" className="animate-in fade-in">
      <h2 id="results-heading" className="font-display text-2xl text-ink mb-5">
        The redline
      </h2>

      <ScoreStamp score={analysis.overallScore} verdict={analysis.verdict} />

      <p className="mt-5 text-ink-soft leading-relaxed">{analysis.summary}</p>

      <div className="grid sm:grid-cols-2 gap-6 mt-7">
        <div>
          <h3 className="font-utility text-xs tracking-wider text-approve mb-2">STRENGTHS</h3>
          <ul className="space-y-1.5">
            {analysis.strengths.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm leading-snug">
                <span aria-hidden="true" className="text-approve">
                  +
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-utility text-xs tracking-wider text-redline mb-2">WEAKNESSES</h3>
          <ul className="space-y-1.5">
            {analysis.weaknesses.map((w, i) => (
              <li key={i} className="flex gap-2 text-sm leading-snug">
                <span aria-hidden="true" className="text-redline">
                  −
                </span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {(analysis.atsKeywords.present.length > 0 || analysis.atsKeywords.missing.length > 0) && (
        <div className="mt-7">
          <h3 className="font-utility text-xs tracking-wider text-ink-soft mb-2">ATS KEYWORDS</h3>
          <ul className="flex flex-wrap gap-2 list-none p-0">
            {analysis.atsKeywords.present.map((k) => (
              <li
                key={`present-${k}`}
                className="rounded-full bg-ink text-paper text-xs font-utility px-3 py-1"
              >
                {k}
              </li>
            ))}
            {analysis.atsKeywords.missing.map((k) => (
              <li
                key={`missing-${k}`}
                className="rounded-full border border-dashed border-redline text-redline text-xs font-utility px-3 py-1"
                title="Missing — consider adding this keyword"
              >
                + {k}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8">
        <h3 className="font-utility text-xs tracking-wider text-ink-soft mb-1">LINE EDITS</h3>
        <ul className="list-none p-0 mt-2">
          {analysis.redlines.map((r, i) => (
            <RedlineCard key={i} redline={r} index={i} />
          ))}
        </ul>
      </div>
    </section>
  );
}
