import { Span } from '../ui/balises';
import type { WaterStatus } from '../data/biofloc';

interface StatusLabelProps {
  status: WaterStatus;
  text?: string;
  compact?: boolean;
}

export function StatusLabel({ status, text, compact = false }: StatusLabelProps) {
  if (status === 'stable') {
    return (
      <Span
        className={`inline-flex items-center gap-1.5 rounded-full bg-biofloc-soft text-ink font-medium whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]'
        }`}
      >
        <Span className="text-biofloc leading-none" aria-hidden="true">•</Span>
        <Span>{text ?? 'Stable'}</Span>
      </Span>
    );
  }

  if (status === 'vigilance') {
    return (
      <Span
        className={`inline-flex items-center gap-1.5 rounded-full bg-warn-soft text-[var(--bft-on-vigilance)] font-medium whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]'
        }`}
      >
        <Span className="text-[10px] leading-none" aria-hidden="true">▲</Span>
        <Span>{text ?? 'Vigilance'}</Span>
      </Span>
    );
  }

  return (
    <Span
      className={`inline-flex items-center gap-1.5 rounded-full bg-danger text-white font-semibold whitespace-nowrap shrink-0 ${
        compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]'
      }`}
    >
      <Span className="text-[9px] leading-none" aria-hidden="true">■</Span>
      <Span>{text ?? 'Urgence'}</Span>
    </Span>
  );
}
