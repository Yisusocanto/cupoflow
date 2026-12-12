import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';

interface PublicHeaderProps {
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actionHref?: string;
  actionLabel?: string;
}

export function PublicHeader({
  subtitle,
  backHref = '/',
  backLabel = 'Volver a CupoFlow',
  actionHref,
  actionLabel,
}: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="shrink-0">
            <BrandMark compact />
          </Link>
          {subtitle ? (
            <span className="hidden truncate border-l border-[var(--cf-border-strong)] pl-3 font-mono text-xs text-[var(--cf-ink-2)] sm:inline-block">
              {subtitle}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {actionHref && actionLabel ? (
            <Link
              href={actionHref}
              className="hidden h-9 items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:border-[var(--cf-border-strong)] sm:inline-flex"
            >
              {actionLabel}
            </Link>
          ) : null}
          <Link
            href={backHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink-2)] shadow-[var(--cf-shadow-rest)] transition hover:text-[var(--cf-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{backLabel}</span>
            <span className="sm:hidden">Inicio</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
