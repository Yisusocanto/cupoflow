import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { Link } from '@/i18n/navigation';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { getComparisonPages, getVerticalPages } from '@/lib/seo-pages';

export function CurtainFooter() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('landing.footer');
  const tCommon = useTranslations('common.brand');
  const verticalPages = getVerticalPages(locale);
  const comparisonPages = getComparisonPages(locale);
  const demoSlug = locale === 'en' ? 'aura-dental-clinic' : 'clinica-aura';

  return (
    <footer className="relative overflow-hidden border-t border-[var(--cf-border)] bg-[var(--cf-well)] pt-16 sm:pt-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="cf-plate mb-16 flex flex-col justify-between gap-6 rounded-[24px] border border-[var(--cf-border)] p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="cf-kicker">{t('kicker')}</span>
            <h2 className="mt-3 font-display text-[clamp(1.75rem,3.2vw,2.65rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {t('ctaTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--cf-ink-2)]">{t('ctaBody')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>{t('ctaRegister')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>{t('ctaDemo')}</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-10 pb-14 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <BrandMark subtitle={tCommon('subtitle')} />
            <p className="max-w-sm text-sm leading-relaxed text-[var(--cf-ink-2)]">
              {t('description')}
            </p>
            <div className="inline-block rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-3.5 font-mono text-xs text-[var(--cf-ink-2)] shadow-[var(--cf-shadow-rest)]">
              <p className="text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('demoAccessLabel')}
              </p>
              <p className="mt-1 text-[var(--cf-ink)]">{t('demoEmail')}</p>
              <p className="text-[var(--cf-ink-2)]">AuraDemo2026!</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('productHeading')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="#como-funciona"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('howItWorks')}
                </a>
              </li>
              <li>
                <Link
                  href="/cancellation-calculator"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('calculator')}
                </Link>
              </li>
              <li>
                <a
                  href="#sectores"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('industries')}
                </a>
              </li>
              <li>
                <a
                  href="#preguntas"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('faq')}
                </a>
              </li>
              <li>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('demoHub')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: '/book/[slug]', params: { slug: demoSlug } }}
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('publicBooking')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('systemHeading')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('registerBusiness')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('loginPanel')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('agenda')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/analytics"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('analytics')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('legalHeading')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/terms"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('terms')}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('privacy')}
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>{t('support')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="grid gap-6 border-t border-dashed border-[var(--cf-border)] py-6 text-xs sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('byIndustry')}
            </span>
            {verticalPages.map((vertical) => (
              <Link
                key={vertical.slug}
                href={{ pathname: '/for/[slug]', params: { slug: vertical.slug } }}
                className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-accent)]"
              >
                {vertical.shortLabel}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('comparisons')}
            </span>
            {comparisonPages.map((comparison) => (
              <Link
                key={comparison.slug}
                href={{ pathname: '/compare/[slug]', params: { slug: comparison.slug } }}
                className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-accent)]"
              >
                {comparison.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cf-border)] py-5 font-mono text-[11px] text-[var(--cf-ink-3)]">
          <span>{t('metaLeft')}</span>
          <span>{t('metaRight')}</span>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden pt-2 text-center"
        >
          <p className="translate-y-[24%] font-display text-[clamp(4.4rem,16vw,13.5rem)] leading-[0.8] font-bold tracking-[-0.05em] text-[var(--cf-ink)]/10">
            CupoFlow
          </p>
        </div>
      </div>
    </footer>
  );
}
