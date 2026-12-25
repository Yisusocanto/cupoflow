'use client';

import { useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BrandMark } from '@/components/ui/brand-mark';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { resetPasswordRequest } from '@/lib/staff-api';

export default function ResetPasswordPage() {
  const t = useTranslations('auth.resetPassword');
  const params = useParams<{ token: string }>();
  const token = typeof params.token === 'string' ? params.token : '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t('subtitle'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('mismatchError'));
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordRequest({ token, password });
      setSucceeded(true);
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

        {succeeded ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-xs leading-relaxed text-[var(--cf-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
              <div>
                <p className="font-semibold">{t('successTitle')}</p>
                <p className="mt-1">{t('successBody')}</p>
              </div>
            </div>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>{t('goToLogin')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('passwordLabel')}
              </label>
              <CfPasswordInput
                id="reset-password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>

            <div>
              <label
                htmlFor="reset-password-confirm"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('confirmLabel')}
              </label>
              <CfPasswordInput
                id="reset-password-confirm"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !token}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? t('submitting') : t('submit')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-dashed border-[var(--cf-border-strong)] pt-5 font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/login" className="hover:text-[var(--cf-ink)]">
            {t('goToLogin')}
          </Link>
          <Link href="/forgot-password" className="text-[var(--cf-accent)] hover:underline">
            {t('requestNewLink')}
          </Link>
        </div>
      </div>
    </main>
  );
}
