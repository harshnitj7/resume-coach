import type { Redline } from "@/lib/types";

export function RedlineCard({ redline, index }: { redline: Redline; index: number }) {
  return (
    <li className="relative border-l-2 border-line-strong pl-4 py-3">
      <span className="absolute -left-[13px] top-3.5 h-[9px] w-[9px] rounded-full bg-redline" aria-hidden="true" />
      <p className="font-utility text-[11px] text-graphite mb-1.5">EDIT {index + 1}</p>
      <p className="leading-relaxed text-[15px]">
        <span className="redline-strike">{redline.original}</span>
        <span className="text-graphite mx-1.5" aria-hidden="true">
          →
        </span>
        <span className="redline-ink font-medium">{redline.revised}</span>
      </p>
      <p className="font-display italic text-ink-soft text-sm mt-1.5">{redline.reason}</p>
    </li>
  );
}
