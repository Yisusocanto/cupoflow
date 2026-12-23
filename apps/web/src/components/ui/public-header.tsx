import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/theme-toggle';

interface PublicHeaderProps {
  businessName: string;
  actionHref?: string;
  actionLabel?: string;
}

export function PublicHeader({
  businessName,
  actionHref,
  actionLabel,
}: PublicHeaderProps) {
  const initial = businessName.trim().charAt(0).toUpperCase() || 'C';

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] font-display text-sm font-semibold text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)]">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold tracking-tight text-[var(--cf-ink)]">
              {businessName}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--cf-ink-3)]">
              Reserva en línea
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actionHref && actionLabel ? (
            <Link
              href={actionHref}
              className="inline-flex h-9 items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:border-[var(--cf-border-strong)]"
            >
              {actionLabel}
            </Link>
          ) : null}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
