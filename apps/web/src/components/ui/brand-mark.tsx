import { useTranslations } from 'next-intl';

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
        <svg viewBox="0 0 64 64" className="h-5 w-5" fill="none">
          <g transform="translate(32 32) scale(0.82) translate(-32 -32)">
            <path
              className="cf-logo-arc-primary"
              d="M 47.0 18.0 A 20.5 20.5 0 1 0 30.0 52.4"
              stroke="var(--cf-accent)"
              strokeWidth="7.5"
              strokeLinecap="round"
              pathLength={1}
            />
            <path
              className="cf-logo-arc-recovery"
              d="M 24.5 34.5 C 29.5 42.5, 42.5 42.5, 49.5 31.5"
              stroke="var(--cf-solar)"
              strokeWidth="7"
              strokeLinecap="round"
              pathLength={1}
            />
            <circle className="cf-logo-node" cx="49.5" cy="31.5" r="3.8" fill="var(--cf-ink)" />
          </g>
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

export function HeroLogoReveal() {
  const t = useTranslations('common.brand');
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-3.5 text-left">
      <span
        aria-hidden="true"
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]"
      >
        <svg viewBox="0 0 64 64" className="h-8 w-8" fill="none">
          <g transform="translate(32 32) scale(0.82) translate(-32 -32)">
            <path
              className="cf-hero-logo-arc-primary"
              d="M 47.0 18.0 A 20.5 20.5 0 1 0 30.0 52.4"
              stroke="var(--cf-accent)"
              strokeWidth="7.5"
              strokeLinecap="round"
              pathLength={1}
            />
            <path
              className="cf-hero-logo-arc-recovery"
              d="M 24.5 34.5 C 29.5 42.5, 42.5 42.5, 49.5 31.5"
              stroke="var(--cf-solar)"
              strokeWidth="7"
              strokeLinecap="round"
              pathLength={1}
            />
            <circle className="cf-hero-logo-node" cx="49.5" cy="31.5" r="3.8" fill="var(--cf-ink)" />
          </g>
        </svg>
      </span>
      <span className="min-w-0 overflow-hidden py-0.5 pr-1">
        <span className="cf-hero-logo-wordmark block leading-none">
          <span className="block font-display text-[1.65rem] font-bold tracking-[-0.035em] text-[var(--cf-ink)] sm:text-[1.85rem]">
            Cupo<span className="text-[var(--cf-accent)]">Flow</span>
          </span>
          <span className="mt-1 block font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--cf-ink-3)]">
            {t('subtitle')}
          </span>
        </span>
      </span>
    </span>
  );
}
