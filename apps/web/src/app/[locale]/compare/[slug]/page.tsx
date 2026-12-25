import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ChevronDown, Info } from 'lucide-react';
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
  getComparisonPageBySlug,
  getComparisonPages,
  getVerticalPages,
  translateComparisonSlug,
} from '@/lib/seo-pages';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ locale: AppLocale; slug: string }> {
  return routing.locales.flatMap((locale) =>
    getComparisonPages(locale).map((page) => ({ locale, slug: page.slug })),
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
  const page = getComparisonPageBySlug(resolvedLocale, slug);
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'seo.comparison' });

  if (!page) {
    return {
      title: t('notFoundTitle'),
      robots: { index: false, follow: false },
    };
  }

  const enSlug = translateComparisonSlug(page.slug, 'en');
  const esSlug = translateComparisonSlug(page.slug, 'es');
  const enUrl = `${SITE_URL}/compare/${enSlug}`;
  const esUrl = `${SITE_URL}/es/comparar/${esSlug}`;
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

export default async function ComparisonSeoPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const page = getComparisonPageBySlug(resolvedLocale, slug);
  if (!page) {
    notFound();
  }

  const [tComp, tShell] = await Promise.all([
    getTranslations({ locale: resolvedLocale, namespace: 'seo.comparison' }),
    getTranslations({ locale: resolvedLocale, namespace: 'seo.shell' }),
  ]);

  const canonicalUrl =
    resolvedLocale === 'en'
      ? `${SITE_URL}/compare/${page.slug}`
      : `${SITE_URL}/es/comparar/${page.slug}`;
  const otherComparisons = getComparisonPages(resolvedLocale).filter(
    (item) => item.slug !== page.slug,
  );
  const verticalPages = getVerticalPages(resolvedLocale);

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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <section className="mx-auto max-w-7xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-16">
        <div className="max-w-3xl space-y-5">
          <span className="cf-kicker">{page.eyebrow}</span>
          <h1 className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.036em] text-balance text-[var(--cf-ink)]">
            {page.h1}
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty sm:text-lg">
            {page.lead}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <article className="cf-card rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-7">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--cf-ink-2)]">
              <Info className="h-4 w-4 text-[var(--cf-ink-3)]" />
              <span>{tComp('chooseAltTitle', { name: page.competitorName })}</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              {page.verdict.chooseCompetitorIf.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cf-ink-3)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="cf-plate rounded-[22px] border-2 border-[var(--cf-emerald)]/40 p-6 sm:p-7">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--cf-emerald)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{tComp('chooseCfTitle')}</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--cf-ink)]">
              {page.verdict.chooseCupoFlowIf.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 max-w-2xl">
            <span className="cf-kicker">{tComp('tableKicker')}</span>
            <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {tComp('tableTitle')}
            </h2>
          </div>

          <div className="cf-plate overflow-hidden rounded-[22px] border border-[var(--cf-border)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  <tr>
                    <th className="w-[30%] px-5 py-4">{tComp('criterionHeader')}</th>
                    <th className="w-[35%] px-5 py-4 text-[var(--cf-accent)]">
                      {tComp('cupoflowHeader')}
                    </th>
                    <th className="w-[35%] px-5 py-4">{page.competitorName}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border)]">
                  {page.comparisonRows.map((row) => (
                    <tr key={row.criterion} className="bg-[var(--cf-surface)]">
                      <td className="px-5 py-4 font-semibold text-[var(--cf-ink)]">
                        {row.criterion}
                      </td>
                      <td className="px-5 py-4 text-[var(--cf-ink)]">{row.cupoflow}</td>
                      <td className="px-5 py-4 text-[var(--cf-ink-2)]">{row.alternative}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {page.deepDives.map((dive) => (
              <article
                key={dive.title}
                className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6"
              >
                <h3 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                  {dive.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--cf-ink-2)]">{dive.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <span className="cf-kicker">{tComp('faqKicker')}</span>
          <h2 className="mt-2 mb-6 font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold tracking-[-0.025em] text-[var(--cf-ink)]">
            {tComp('faqTitle')}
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
              {tComp('otherComparisons')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {otherComparisons.map((item) => (
                <Link
                  key={item.slug}
                  href={{ pathname: '/compare/[slug]', params: { slug: item.slug } }}
                  className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
                >
                  {item.shortLabel}
                </Link>
              ))}
              <Link
                href="/cancellation-calculator"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
              >
                <span>{tShell('calculatorFull')}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {tComp('byIndustry')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {verticalPages.map((item) => (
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
        </div>
      </section>
    </MarketingPageShell>
  );
}
