'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Building2, KeyRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale, WorkspaceChoice } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { AuthCardSkeleton } from '@/components/ui/skeletons';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { loginRequest, refreshSessionRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function LoginPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('auth.login');
  const tRoles = useTranslations('common.roles');
  const tActions = useTranslations('common.publicHeader');
  const router = useRouter();

  const demoEmail =
    locale === 'en' ? 'owner@aura-dental-clinic.test' : 'owner@clinica-aura.test';

  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [needsSlug, setNeedsSlug] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceChoice[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void refreshSessionRequest()
      .then((session) => {
        if (!active) return;
        if (session) {
          router.replace('/dashboard');
        } else {
          setCheckingSession(false);
        }
      })
      .catch(() => {
        if (active) {
          setCheckingSession(false);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  const fillDemoCredentials = () => {
    setEmail(demoEmail);
    setPassword('AuraDemo2026!');
    setTenantSlug('');
    setNeedsSlug(false);
    setWorkspaces([]);
    setError(null);
  };

  const performLogin = async (slugOverride?: string) => {
    setSubmitting(true);
    setError(null);

    const targetSlug =
      slugOverride ?? (tenantSlug.trim() ? tenantSlug.trim().toLowerCase() : undefined);

    try {
      await loginRequest({
        email,
        password,
        tenantSlug: targetSlug,
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (err.workspaces && err.workspaces.length > 0) {
          setWorkspaces(err.workspaces);
          setNeedsSlug(false);
          setError(t('workspacePrompt'));
        } else {
          setNeedsSlug(true);
          setError(t('workspacePrompt'));
        }
      } else {
        setError(err instanceof ApiError ? err.message : t('errorFallback'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await performLogin();
  };

  if (checkingSession) {
    return <AuthCardSkeleton />;
  }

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
        <div className="flex items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-5">
          <div>
            <BrandMark subtitle={t('kicker')} />
            <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--cf-ink)]">
              {t('title')}
            </h1>
            <p className="mt-1 text-xs text-[var(--cf-ink-2)]">{t('subtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('emailLabel')}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t('emailPlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('passwordLabel')}
              </label>
              <Link
                href="/forgot-password"
                className="font-mono text-[11px] text-[var(--cf-accent)] hover:underline"
              >
                {t('forgotPassword')}
              </Link>
            </div>
            <CfPasswordInput
              id="login-password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </div>

          {workspaces.length > 0 ? (
            <div className="space-y-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                {t('workspacePrompt')}
              </p>
              <div className="space-y-2">
                {workspaces.map((ws) => (
                  <button
                    key={ws.slug}
                    type="button"
                    disabled={submitting}
                    onClick={() => void performLogin(ws.slug)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-left transition hover:border-[var(--cf-accent)] disabled:opacity-60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Building2 className="h-4 w-4 shrink-0 text-[var(--cf-accent)]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--cf-ink)]">
                          {ws.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[var(--cf-ink-3)]">
                          /{ws.slug}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--cf-ink-2)]">
                      {tRoles(ws.role)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {needsSlug ? (
            <div>
              <label
                htmlFor="login-slug"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                Slug
              </label>
              <input
                id="login-slug"
                type="text"
                required
                value={tenantSlug}
                onChange={(event) => setTenantSlug(event.target.value)}
                placeholder={locale === 'en' ? 'aura-dental-clinic' : 'clinica-aura'}
                className={INPUT_CLASS}
              />
            </div>
          ) : null}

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

        <div className="mt-6 space-y-3 border-t border-dashed border-[var(--cf-border-strong)] pt-5">
          <p className="text-center text-xs text-[var(--cf-ink-2)]">
            {t('noAccount')}{' '}
            <Link href="/register" className="font-semibold text-[var(--cf-accent)] hover:underline">
              {t('registerLink')}
            </Link>
          </p>
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface)]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[var(--cf-accent)]" />
            {t('demoButton')}
          </button>
          <p className="text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
            {demoEmail} · AuraDemo2026!
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/" className="hover:text-[var(--cf-ink)]">
            {tActions('home')}
          </Link>
          <Link href="/register" className="text-[var(--cf-accent)] hover:underline">
            {t('registerLink')}
          </Link>
        </div>
      </div>
    </main>
  );
}
