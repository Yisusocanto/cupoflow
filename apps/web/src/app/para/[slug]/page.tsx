import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Calculator, ChevronDown, Clock } from 'lucide-react';
import { MarketingPageShell } from '@/components/marketing/marketing-page-shell';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';
import {
  COMPARISON_PAGES,
  VERTICAL_PAGES,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  getCalculatorPresetById,
  getVerticalPageBySlug,
} from '@/lib/seo-pages';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ slug: string }> {
  return VERTICAL_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getVerticalPageBySlug(slug);

  if (!page) {
    return {
      title: 'Sector no encontrado',
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${SITE_URL}/para/${page.slug}`;

  return {
    title: page.seoTitle,
    description: page.seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${page.seoTitle} | CupoFlow`,
      description: page.seoDescription,
      url: canonicalUrl,
      siteName: 'CupoFlow',
      locale: 'es_ES',
      type: 'website',
    },
  };
}

export default async function VerticalSeoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getVerticalPageBySlug(slug);

  if (!page) {
    notFound();
  }

  const preset = getCalculatorPresetById(page.presetId);
  const canonicalUrl = `${SITE_URL}/para/${page.slug}`;
  const calcHref = `/calculadora-cancelaciones?rubro=${preset.id}&ticket=${preset.avgTicketUsd}&cancelaciones=${preset.weeklyCancels}&recuperacion=${preset.recoveryRatePct}`;
  const monthlyAtRisk = Math.round(preset.weeklyCancels * 4.33 * preset.avgTicketUsd);
  const monthlyRecovered = Math.round(monthlyAtRisk * (preset.recoveryRatePct / 100));

  const relatedVerticals = VERTICAL_PAGES.filter((item) => item.slug !== page.slug);

  const softwareJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `CupoFlow para ${page.shortLabel}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: canonicalUrl,
    inLanguage: 'es',
    description: page.seoDescription,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Inicio', url: SITE_URL },
    { name: page.shortLabel, url: canonicalUrl },
  ]);

  const faqJsonLd = buildFaqPageJsonLd(page.faqs);

  return (
    <MarketingPageShell
      breadcrumbs={[
        { label: 'Inicio', href: '/' },
        { label: page.shortLabel },
      ]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <section className="mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-20">
        <div className="max-w-3xl space-y-5">
          <span className="cf-kicker">{page.eyebrow}</span>
          <h1 className="font-display text-[clamp(2rem,4.5vw,3.65rem)] leading-[1.03] font-semibold tracking-[-0.036em] text-balance text-[var(--cf-ink)]">
            {page.h1}
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty sm:text-lg">
            {page.lead}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>Crear cuenta gratis</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>Probar demo en 1 clic</span>
            </Link>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {page.painPoints.map((point) => (
            <article
              key={point.title}
              className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6"
            >
              <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                {point.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                {point.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            <div className="space-y-4">
              <span className="cf-kicker">Servicios y buffers de ejemplo</span>
              <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
                Así configuras tiempos reales sin mostrarlos al cliente
              </h2>
              <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                Cada servicio separa la duración comercial que aparece en tu enlace público del
                tiempo interno de limpieza, esterilización o montaje.
              </p>

              <div className="cf-plate rounded-[20px] border border-[var(--cf-border)] p-5">
                <div className="flex items-start gap-3">
                  <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-emerald)]" />
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                      Escenario típico · {preset.label}
                    </p>
                    <p className="text-sm text-[var(--cf-ink)]">
                      Con {preset.weeklyCancels} cancelaciones semanales de ${preset.avgTicketUsd}{' '}
                      USD, pones en riesgo <strong>${monthlyAtRisk} USD/mes</strong>. Recuperando el{' '}
                      {preset.recoveryRatePct}% vuelven{' '}
                      <strong className="text-[var(--cf-emerald)]">
                        +${monthlyRecovered} USD/mes
                      </strong>
                      .
                    </p>
                    <Link
                      href={calcHref}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] hover:underline"
                    >
                      <span>Ajustar con los números de mi negocio</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="cf-plate overflow-hidden rounded-[22px] border border-[var(--cf-border)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    <tr>
                      <th className="px-5 py-3.5">Servicio</th>
                      <th className="px-5 py-3.5">Cliente ve</th>
                      <th className="px-5 py-3.5">Buffer interno</th>
                      <th className="px-5 py-3.5 text-right">Tarifa ref.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cf-border)]">
                    {page.sampleServices.map((service) => (
                      <tr key={service.name} className="bg-[var(--cf-surface)]">
                        <td className="px-5 py-4 font-semibold text-[var(--cf-ink)]">
                          {service.name}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                          {service.durationMinutes} min
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[var(--cf-solar)]">
                          +{service.bufferMinutes} min ({service.bufferLabel})
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                          ${service.priceUsd} USD
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-10 max-w-2xl">
            <span className="cf-kicker">Rescate paso a paso</span>
            <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              Un ejemplo real de recuperación en {page.shortLabel.toLowerCase()}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {page.recoveryTimeline.map((step, index) => (
              <article
                key={`${step.time}-${step.stage}`}
                className="cf-card flex flex-col justify-between rounded-[20px] border border-[var(--cf-border)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] text-[var(--cf-ink-3)]">
                    <span className="inline-flex items-center gap-1 tabular-nums text-[var(--cf-solar)]">
                      <Clock className="h-3.5 w-3.5" />
                      {step.time}
                    </span>
                    <span>0{index + 1}/04</span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-[var(--cf-ink)]">
                    {step.stage}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                    {step.detail}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {page.highlights.map((highlight) => (
              <article
                key={highlight.title}
                className="rounded-[18px] border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-5"
              >
                <h3 className="font-display text-base font-semibold text-[var(--cf-ink)]">
                  {highlight.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                  {highlight.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <h2 className="mb-6 font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold tracking-[-0.025em] text-[var(--cf-ink)]">
            Preguntas frecuentes para {page.shortLabel.toLowerCase()}
          </h2>
          <div className="space-y-3">
            {page.faqs.map((item) => (
              <details
                key={item.question}
                className="group cf-card rounded-[18px] border border-[var(--cf-border)] open:border-[var(--cf-border-strong)] open:bg-[var(--cf-surface)]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-base font-semibold text-[var(--cf-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)] transition-transform duration-200 group-open:rotate-180 group-open:text-[var(--cf-accent)]"
                  />
                </summary>
                <div className="border-t border-dashed border-[var(--cf-border)] px-5 pt-4 pb-5 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Otros sectores
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {relatedVerticals.map((item) => (
                <Link
                  key={item.slug}
                  href={`/para/${item.slug}`}
                  className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
                >
                  {item.shortLabel}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Comparativas directas
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {COMPARISON_PAGES.map((item) => (
                <Link
                  key={item.slug}
                  href={`/comparar/${item.slug}`}
                  className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
                >
                  {item.shortLabel}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
