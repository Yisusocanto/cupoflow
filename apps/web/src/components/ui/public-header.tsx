import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';

interface PublicHeaderProps {
  businessName: string;
  bookingSlug?: string;
  actionLabel?: string;
}

export function PublicHeader({
  businessName,
  bookingSlug,
  actionLabel,
}: PublicHeaderProps) {
  const t = useTranslations('booking.header');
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
              {t('subtitle')}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {bookingSlug && actionLabel ? (
            <Link
              href={{ pathname: '/book/[slug]', params: { slug: bookingSlug } }}
              className="inline-flex h-9 items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:border-[var(--cf-border-strong)]"
            >
              {actionLabel}
            </Link>
          ) : null}
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
