'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BrandMark } from '@/components/ui/brand-mark';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { forgotPasswordRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword');
  const tPublic = useTranslations('common.publicHeader');
  const [email, setEmail] = useState('');
  const [showSlug, setShowSlug] = useState(false);
  const [tenantSlug, setTenantSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const slug = tenantSlug.trim().toLowerCase();
      await forgotPasswordRequest({
        email,
        ...(slug ? { tenantSlug: slug } : {}),
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('errorFallback'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--cf-bg)] px-5 py-12 text-[var(--cf-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-6xl grid-cols-4 px-6 opacity-60"
      >
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid ml-auto h-full w-px" />
      </div>

      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>

      <div className="cf-plate relative z-10 w-full max-w-md rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
        <div className="border-b border-[var(--cf-border)] pb-5">
          <BrandMark subtitle={t('kicker')} />
          <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-1 text-xs text-[var(--cf-ink-2)]">{t('subtitle')}</p>
        </div>

        {sent ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-xs leading-relaxed text-[var(--cf-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
              <div>
                <p className="font-semibold">{t('sentTitle')}</p>
                <p className="mt-1">{t('sentBody')}</p>
              </div>
            </div>
            <p className="text-xs text-[var(--cf-ink-2)]">{t('demoNote')}</p>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-5 py-2.5 text-sm font-medium text-[var(--cf-surface)] transition hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t('backToLogin')}</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('emailLabel')}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t('emailPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>

            {showSlug ? (
              <div>
                <label
                  htmlFor="forgot-slug"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('tenantSlugLabel')}
                </label>
                <input
                  id="forgot-slug"
                  type="text"
                  value={tenantSlug}
                  onChange={(event) => setTenantSlug(event.target.value)}
                  placeholder={t('tenantSlugPlaceholder')}
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSlug(true)}
                className="font-mono text-[11px] text-[var(--cf-ink-3)] hover:text-[var(--cf-accent)]"
              >
                {t('tenantSlugLabel')}
              </button>
            )}

            {error ? (
              <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? t('submitting') : t('submit')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-dashed border-[var(--cf-border-strong)] pt-5 font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/login" className="inline-flex items-center gap-1 hover:text-[var(--cf-ink)]">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t('backToLogin')}</span>
          </Link>
          <Link href="/" className="hover:text-[var(--cf-ink)]">
            {tPublic('home')}
          </Link>
        </div>
      </div>
    </main>
  );
}
