import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { MarketingPageShell } from '@/components/marketing/marketing-page-shell';
import { ShareableCalculator } from '@/components/marketing/shareable-calculator';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';
import { buildBreadcrumbJsonLd, getVerticalPages } from '@/lib/seo-pages';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'seo.calculator' });
  const enUrl = `${SITE_URL}/cancellation-calculator`;
  const esUrl = `${SITE_URL}/es/calculadora-cancelaciones`;
  const canonical = resolvedLocale === 'en' ? enUrl : esUrl;

  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical,
      languages: {
        en: enUrl,
        es: esUrl,
        'x-default': enUrl,
      },
    },
    openGraph: {
      title: `${t('metaTitle')} | CupoFlow`,
      description: t('metaDescription'),
      url: canonical,
      siteName: 'CupoFlow',
      locale: resolvedLocale === 'en' ? 'en_US' : 'es_ES',
      type: 'website',
    },
  };
}

export default async function CancellationCalculatorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const [tCalc, tShell] = await Promise.all([
    getTranslations({ locale: resolvedLocale, namespace: 'seo.calculator' }),
    getTranslations({ locale: resolvedLocale, namespace: 'seo.shell' }),
  ]);

  const verticalPages = getVerticalPages(resolvedLocale);
  const pageUrl =
    resolvedLocale === 'en'
      ? `${SITE_URL}/cancellation-calculator`
      : `${SITE_URL}/es/calculadora-cancelaciones`;

  const webAppJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tCalc('metaTitle'),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: pageUrl,
    inLanguage: resolvedLocale,
    description: tCalc('metaDescription'),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: tShell('home'), url: resolvedLocale === 'en' ? SITE_URL : `${SITE_URL}/es` },
    { name: tCalc('breadcrumb'), url: pageUrl },
  ]);

  return (
    <MarketingPageShell
      breadcrumbs={[
        { label: tShell('home'), href: '/' },
        { label: tCalc('breadcrumb') },
      ]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <section className="mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-20">
        <div className="mb-10 max-w-3xl space-y-4">
          <span className="cf-kicker">{tCalc('eyebrow')}</span>
          <h1 className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.036em] text-balance text-[var(--cf-ink)]">
            {tCalc('title')}
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty">
            {tCalc('lead')}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-[420px] animate-pulse rounded-[22px] border border-[var(--cf-border)] bg-[var(--cf-surface)]" />
          }
        >
          <ShareableCalculator />
        </Suspense>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {tCalc('howTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
              {tCalc('howBody')}
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {tCalc('exploreTitle')}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {verticalPages.map((vertical) => (
              <Link
                key={vertical.slug}
                href={{ pathname: '/for/[slug]', params: { slug: vertical.slug } }}
                className="group cf-card flex flex-col justify-between rounded-[18px] border border-[var(--cf-border)] p-5 transition hover:border-[var(--cf-accent)]"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-accent)]">
                    {vertical.shortLabel}
                  </p>
                  <p className="mt-2 font-display text-base font-semibold text-[var(--cf-ink)]">
                    {vertical.seoTitle}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-medium text-[var(--cf-ink-2)] transition group-hover:text-[var(--cf-accent)]">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
