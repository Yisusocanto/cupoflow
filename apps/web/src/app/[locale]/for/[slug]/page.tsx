import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, Calculator, ChevronDown, Clock } from 'lucide-react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { MarketingPageShell } from '@/components/marketing/marketing-page-shell';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  getCalculatorPresetById,
  getComparisonPages,
  getVerticalPageBySlug,
  getVerticalPages,
  translateVerticalSlug,
} from '@/lib/seo-pages';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ locale: AppLocale; slug: string }> {
  return routing.locales.flatMap((locale) =>
    getVerticalPages(locale).map((page) => ({ locale, slug: page.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const page = getVerticalPageBySlug(resolvedLocale, slug);
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'seo.vertical' });

  if (!page) {
    return {
      title: t('notFoundTitle'),
      robots: { index: false, follow: false },
    };
  }

  const enSlug = translateVerticalSlug(page.slug, 'en');
  const esSlug = translateVerticalSlug(page.slug, 'es');
  const enUrl = `${SITE_URL}/for/${enSlug}`;
  const esUrl = `${SITE_URL}/es/para/${esSlug}`;
  const canonicalUrl = resolvedLocale === 'en' ? enUrl : esUrl;

  return {
    title: page.seoTitle,
    description: page.seoDescription,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: enUrl,
        es: esUrl,
        'x-default': enUrl,
      },
    },
    openGraph: {
      title: `${page.seoTitle} | CupoFlow`,
      description: page.seoDescription,
      url: canonicalUrl,
      siteName: 'CupoFlow',
      locale: resolvedLocale === 'en' ? 'en_US' : 'es_ES',
      type: 'website',
    },
  };
}

export default async function VerticalSeoPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const page = getVerticalPageBySlug(resolvedLocale, slug);
  if (!page) {
    notFound();
  }

  const [tVert, tShell] = await Promise.all([
    getTranslations({ locale: resolvedLocale, namespace: 'seo.vertical' }),
    getTranslations({ locale: resolvedLocale, namespace: 'seo.shell' }),
  ]);

  const preset = getCalculatorPresetById(resolvedLocale, page.presetId);
  const canonicalUrl =
    resolvedLocale === 'en'
      ? `${SITE_URL}/for/${page.slug}`
      : `${SITE_URL}/es/para/${page.slug}`;
  const monthlyAtRisk = Math.round(preset.weeklyCancels * 4.33 * preset.avgTicketUsd);
  const monthlyRecovered = Math.round(monthlyAtRisk * (preset.recoveryRatePct / 100));

  const relatedVerticals = getVerticalPages(resolvedLocale).filter(
    (item) => item.slug !== page.slug,
  );
  const comparisonPages = getComparisonPages(resolvedLocale);

  const softwareJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `CupoFlow — ${page.shortLabel}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: canonicalUrl,
    inLanguage: resolvedLocale,
    description: page.seoDescription,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: tShell('home'), url: resolvedLocale === 'en' ? SITE_URL : `${SITE_URL}/es` },
    { name: page.shortLabel, url: canonicalUrl },
  ]);

  const faqJsonLd = buildFaqPageJsonLd(page.faqs);

  return (
    <MarketingPageShell
      breadcrumbs={[
        { label: tShell('home'), href: '/' },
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
              <span>{tShell('createAccount')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>{tVert('tryDemo')}</span>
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
              <span className="cf-kicker">{tVert('servicesKicker')}</span>
              <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
                {tVert('servicesTitle')}
              </h2>

              <div className="cf-plate rounded-[20px] border border-[var(--cf-border)] p-5">
                <div className="flex items-start gap-3">
                  <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-emerald)]" />
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                      {preset.label}
                    </p>
                    <p className="text-sm text-[var(--cf-ink)]">
                      {preset.weeklyCancels} × ${preset.avgTicketUsd} USD · ${monthlyAtRisk}{' '}
                      USD/mo →{' '}
                      <strong className="text-[var(--cf-emerald)]">
                        +${monthlyRecovered} USD/mo
                      </strong>
                    </p>
                    <Link
                      href={{
                        pathname: '/cancellation-calculator',
                        query: {
                          preset: preset.id,
                          ticket: String(preset.avgTicketUsd),
                          cancels: String(preset.weeklyCancels),
                          rate: String(preset.recoveryRatePct),
                        },
                      }}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] hover:underline"
                    >
                      <span>{tVert('openCalculator')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="cf-plate overflow-hidden rounded-[22px] border border-[var(--cf-border)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-[var(--cf-border)]">
                    {page.sampleServices.map((service) => (
                      <tr key={service.name} className="bg-[var(--cf-surface)]">
                        <td className="px-5 py-4 font-semibold text-[var(--cf-ink)]">
                          {service.name}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                          {tVert('servicesDuration', { duration: service.durationMinutes })}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[var(--cf-solar)]">
                          {tVert('servicesBuffer', {
                            buffer: service.bufferMinutes,
                            label: service.bufferLabel,
                          })}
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
            <span className="cf-kicker">{tVert('timelineKicker')}</span>
            <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {tVert('timelineTitle')}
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
          <span className="cf-kicker">{tVert('faqKicker')}</span>
          <h2 className="mt-2 mb-6 font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold tracking-[-0.025em] text-[var(--cf-ink)]">
            {tVert('faqTitle')}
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
              {tVert('otherIndustries')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {relatedVerticals.map((item) => (
                <Link
                  key={item.slug}
                  href={{ pathname: '/for/[slug]', params: { slug: item.slug } }}
                  className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
                >
                  {item.shortLabel}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {tVert('comparisons')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {comparisonPages.map((item) => (
                <Link
                  key={item.slug}
                  href={{ pathname: '/compare/[slug]', params: { slug: item.slug } }}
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
