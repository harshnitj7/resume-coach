interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="border border-redline/40 bg-redline/5 rounded-sm p-5">
      <p className="font-utility text-xs tracking-wider text-redline mb-1.5">RETURNED — NOT READ</p>
      <p className="text-ink-soft leading-relaxed">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center rounded-sm border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper transition-colors cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}
