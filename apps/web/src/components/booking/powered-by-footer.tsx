import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export type PoweredBySource = 'booking_page' | 'manage_appointment' | 'claim_offer';

interface PoweredByFooterProps {
  source: PoweredBySource;
  tenantSlug?: string;
}

export function PoweredByFooter({ source, tenantSlug }: PoweredByFooterProps) {
  const t = useTranslations('booking.poweredBy');
  const query: Record<string, string> = {
    utm_source: source,
    utm_medium: 'powered_by',
  };
  if (tenantSlug) {
    query.utm_campaign = tenantSlug;
  }

  return (
    <footer className="mt-12 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-6 text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
      <span>
        {t('label')}{' '}
        <Link
          href={{ pathname: '/', query }}
          className="font-semibold text-[var(--cf-ink-2)] underline decoration-[var(--cf-border-strong)] underline-offset-4 transition hover:text-[var(--cf-accent)]"
        >
          CupoFlow
        </Link>
      </span>
      <span aria-hidden="true">·</span>
      <Link href={{ pathname: '/register', query }} className="transition hover:text-[var(--cf-accent)]">
        {t('cta')}
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/privacy" className="transition hover:text-[var(--cf-ink)]">
        {t('privacy')}
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/terms" className="transition hover:text-[var(--cf-ink)]">
        {t('terms')}
      </Link>
    </footer>
  );
}
