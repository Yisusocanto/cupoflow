'use client';

import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BrandMark } from '@/components/ui/brand-mark';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';

export function ProgressiveNavbar() {
  const t = useTranslations('landing.nav');

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 h-24">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-x-0 top-0 h-20"
          style={{
            background:
              'linear-gradient(to bottom, var(--cf-scrim-top) 0%, transparent 100%)',
          }}
        />
        <div className="cf-progressive-blur-layer-1 absolute inset-0" />
        <div className="cf-progressive-blur-layer-2 absolute inset-0" />
        <div className="cf-progressive-blur-layer-3 absolute inset-0" />
        <div className="cf-progressive-blur-layer-4 absolute inset-0" />
      </div>

      <div className="pointer-events-auto relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
        <Link
          href="/"
          className="min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--cf-accent)]"
        >
          <BrandMark compact />
        </Link>

        <nav
          aria-label={t('ariaLabel')}
          className="hidden items-center gap-7 text-sm font-medium text-[var(--cf-ink-2)] lg:flex"
        >
          <a href="#como-funciona" className="transition hover:text-[var(--cf-ink)]">
            {t('howItWorks')}
          </a>
          <a href="#calculadora" className="transition hover:text-[var(--cf-ink)]">
            {t('calculator')}
          </a>
          <a href="#sectores" className="transition hover:text-[var(--cf-ink)]">
            {t('industries')}
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden h-9 items-center justify-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:border-[var(--cf-border-strong)] sm:inline-flex"
          >
            {t('login')}
          </Link>
          <Link
            href="/demo"
            className="hidden h-9 items-center justify-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs font-medium text-[var(--cf-ink-2)] shadow-[var(--cf-shadow-rest)] transition hover:text-[var(--cf-ink)] md:inline-flex"
          >
            {t('demo')}
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--cf-accent)] px-3 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 active:scale-[0.98] sm:px-4"
          >
            <span>{t('register')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
