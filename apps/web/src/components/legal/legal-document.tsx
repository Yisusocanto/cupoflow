import type { ReactNode } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';
import { getLegalUpdatedDate, SITE_DOMAIN, SUPPORT_EMAIL } from '@/lib/legal';

interface LegalDocumentProps {
  active: 'terms' | 'privacy';
  kicker: string;
  title: string;
  summary: string;
  children: ReactNode;
}

export function LegalDocument({
  active,
  kicker,
  title,
  summary,
  children,
}: LegalDocumentProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('legal.shell');

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-5xl grid-cols-4 px-5 opacity-55 sm:px-8"
      >
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid ml-auto h-full w-px" />
      </div>

      <header className="sticky top-0 z-40 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="shrink-0">
            <BrandMark subtitle={t('brandSubtitle')} compact />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Link
              href="/register"
              className="inline-flex h-9 items-center rounded-full bg-[var(--cf-accent)] px-4 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              {t('createAccount')}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t('backHome')}</span>
          </Link>

          <nav aria-label={t('navAria')} className="flex items-center gap-1.5">
            <Link
              href="/terms"
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition ${
                active === 'terms'
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {t('termsTab')}
            </Link>
            <Link
              href="/privacy"
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition ${
                active === 'privacy'
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {t('privacyTab')}
            </Link>
          </nav>
        </div>

        <article className="cf-plate rounded-[26px] border border-[var(--cf-border)] p-6 sm:p-10">
          <header className="space-y-4 border-b border-[var(--cf-border)] pb-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="cf-kicker">{kicker}</span>
              <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--cf-ink-2)]">
                {t('updatedLabel', { date: getLegalUpdatedDate(locale) })}
              </span>
            </div>
            <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.65rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
              {summary}
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-[var(--cf-ink-2)]">
            {children}
          </div>

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[var(--cf-border-strong)] pt-6 text-xs text-[var(--cf-ink-2)]">
            <p className="font-mono text-[11px]">{t('footerMeta', { domain: SITE_DOMAIN })}</p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--cf-accent)] hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
          </footer>
        </article>
      </main>
    </div>
  );
}

interface LegalSectionProps {
  number: string;
  title: string;
  children: ReactNode;
}

export function LegalSection({ number, title, children }: LegalSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-baseline gap-2.5 font-display text-lg font-semibold tracking-tight text-[var(--cf-ink)]">
        <span className="font-mono text-xs font-medium text-[var(--cf-accent)]">{number}</span>
        <span>{title}</span>
      </h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}
