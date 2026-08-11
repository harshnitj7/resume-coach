export function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="py-10">
      <div className="flex items-center gap-3">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="pen-scan">
          <path
            d="M4 22 L18 8 L22 12 L8 26 Z M17 9 L21 13"
            fill="none"
            stroke="var(--redline)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        <p className="font-display italic text-lg text-ink-soft">Reading it closely…</p>
      </div>
      <div className="mt-6 space-y-3" aria-hidden="true">
        <div className="h-3 w-2/3 rounded bg-line" />
        <div className="h-3 w-full rounded bg-line" />
        <div className="h-3 w-5/6 rounded bg-line" />
      </div>
      <span className="sr-only">Analyzing your document, please wait.</span>
    </div>
  );
}
