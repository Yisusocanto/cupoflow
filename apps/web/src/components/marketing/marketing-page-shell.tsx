import { ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';
import { getComparisonPages, getVerticalPages } from '@/lib/seo-pages';

export interface MarketingBreadcrumb {
  label: string;
  href?: '/' | '/cancellation-calculator' | '/demo';
}

interface MarketingPageShellProps {
  breadcrumbs: readonly MarketingBreadcrumb[];
  children: React.ReactNode;
}

export function MarketingPageShell({ breadcrumbs, children }: MarketingPageShellProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('seo.shell');
  const verticalPages = getVerticalPages(locale);
  const comparisonPages = getComparisonPages(locale);

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            className="min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--cf-accent)]"
          >
            <BrandMark compact />
          </Link>

          <nav
            aria-label={t('navAria')}
            className="hidden items-center gap-6 text-sm font-medium text-[var(--cf-ink-2)] md:flex"
          >
            <Link href="/" className="transition hover:text-[var(--cf-ink)]">
              {t('home')}
            </Link>
            <Link
              href="/cancellation-calculator"
              className="transition hover:text-[var(--cf-ink)]"
            >
              {t('calculator')}
            </Link>
            <Link href="/demo" className="transition hover:text-[var(--cf-ink)]">
              {t('demo')}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--cf-accent)] px-3.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 sm:px-4"
            >
              <span>{t('createAccount')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8">
        <nav
          aria-label={t('breadcrumbAria')}
          className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[var(--cf-ink-3)]"
        >
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                {index > 0 ? (
                  <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                ) : null}
                {crumb.href && !isLast ? (
                  <Link href={crumb.href} className="transition hover:text-[var(--cf-ink)]">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[var(--cf-ink-2)]">{crumb.label}</span>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      <main>{children}</main>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="cf-plate flex flex-col justify-between gap-6 rounded-[24px] border border-[var(--cf-border)] p-7 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="cf-kicker">{t('ctaKicker')}</span>
              <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
                {t('ctaTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                {t('ctaBody')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
              >
                <span>{t('createAccount')}</span>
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
        </div>
      </section>

      <footer className="border-t border-[var(--cf-border)] bg-[var(--cf-well)] py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandMark compact />
            <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">{t('footerTagline')}</p>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('byIndustry')}
            </p>
            <ul className="space-y-2">
              {verticalPages.map((vertical) => (
                <li key={vertical.slug}>
                  <Link
                    href={{ pathname: '/for/[slug]', params: { slug: vertical.slug } }}
                    className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                  >
                    {vertical.shortLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('comparisons')}
            </p>
            <ul className="space-y-2">
              {comparisonPages.map((comparison) => (
                <li key={comparison.slug}>
                  <Link
                    href={{ pathname: '/compare/[slug]', params: { slug: comparison.slug } }}
                    className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                  >
                    {comparison.shortLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              {t('resources')}
            </p>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/cancellation-calculator"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('calculatorFull')}
                </Link>
              </li>
              <li>
                <Link
                  href="/demo"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  {t('demoInteractive')}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                >
                  {t('privacy')}
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                >
                  {t('terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
