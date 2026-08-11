interface ScoreStampProps {
  score: number;
  verdict: string;
}

function tone(score: number) {
  if (score >= 80) return { color: "var(--approve)", label: "strong" };
  if (score >= 60) return { color: "var(--stamp-yellow)", label: "workable" };
  return { color: "var(--redline)", label: "needs work" };
}

export function ScoreStamp({ score, verdict }: ScoreStampProps) {
  const { color } = tone(score);
  return (
    <div className="flex items-center gap-4">
      <div
        className="relative shrink-0 -rotate-6 select-none"
        role="img"
        aria-label={`Overall score: ${score} out of 100, ${verdict}`}
      >
        <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
          <circle cx="46" cy="46" r="42" fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx="46" cy="46" r="36" fill="none" stroke={color} strokeWidth="1" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-utility font-medium text-2xl leading-none" style={{ color }}>
            {score}
          </span>
          <span className="font-utility text-[10px] tracking-wider text-graphite mt-0.5">/ 100</span>
        </div>
      </div>
      <div>
        <p className="font-display italic text-2xl text-ink leading-tight">{verdict}</p>
      </div>
    </div>
  );
}
