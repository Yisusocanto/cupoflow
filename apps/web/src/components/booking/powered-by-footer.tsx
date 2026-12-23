import Link from 'next/link';

export type PoweredBySource = 'booking_page' | 'manage_appointment' | 'claim_offer';

interface PoweredByFooterProps {
  source: PoweredBySource;
  tenantSlug?: string;
}

function buildTrackingQuery(source: PoweredBySource, tenantSlug?: string): string {
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: 'powered_by',
  });
  if (tenantSlug) {
    params.set('utm_campaign', tenantSlug);
  }
  return params.toString();
}

export function PoweredByFooter({ source, tenantSlug }: PoweredByFooterProps) {
  const query = buildTrackingQuery(source, tenantSlug);
  const homeHref = `/?${query}`;
  const registerHref = `/register?${query}`;

  return (
    <footer className="mt-12 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-6 text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
      <span>
        Reservas en línea impulsadas por{' '}
        <Link
          href={homeHref}
          className="font-semibold text-[var(--cf-ink-2)] underline decoration-[var(--cf-border-strong)] underline-offset-4 transition hover:text-[var(--cf-accent)]"
        >
          CupoFlow
        </Link>
      </span>
      <span aria-hidden="true">·</span>
      <Link href={registerHref} className="transition hover:text-[var(--cf-accent)]">
        ¿Tienes negocio? Crea tu agenda gratis
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/privacidad" className="transition hover:text-[var(--cf-ink)]">
        Privacidad
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/terminos" className="transition hover:text-[var(--cf-ink)]">
        Términos
      </Link>
    </footer>
  );
}
