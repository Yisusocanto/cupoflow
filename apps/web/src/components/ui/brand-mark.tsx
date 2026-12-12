interface BrandMarkProps {
  compact?: boolean;
  subtitle?: string;
}

export function BrandMark({ compact = false, subtitle }: BrandMarkProps) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-2.5">
      <span
        aria-hidden="true"
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)]"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
          <path
            d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M16.5 4.9a8.5 8.5 0 0 1 2.6 2.6"
            stroke="var(--cf-solar)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12 7.75V12l3.2 1.85"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="min-w-0 leading-none">
        <span className="block font-display text-[1.02rem] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
          CupoFlow
        </span>
        {!compact && subtitle ? (
          <span className="mt-0.5 block truncate font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--cf-ink-3)]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
