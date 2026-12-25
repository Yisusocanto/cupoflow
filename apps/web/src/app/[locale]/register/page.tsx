'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { CfPasswordInput } from '@/components/ui/cf-password-input';
import { CfSelect } from '@/components/ui/cf-select';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { AuthCardSkeleton } from '@/components/ui/skeletons';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { markJustRegistered } from '@/lib/onboarding';
import { refreshSessionRequest, registerTenantRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

const TIMEZONES = [
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Chicago', label: 'America/Chicago (CST/CDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Madrid', label: 'Europe/Madrid (CET/CEST)' },
  { value: 'America/Caracas', label: 'America/Caracas (VET)' },
  { value: 'America/Bogota', label: 'America/Bogota (COT)' },
  { value: 'America/Mexico_City', label: 'America/Mexico_City (CST)' },
  { value: 'America/Lima', label: 'America/Lima (PET)' },
  { value: 'America/Santiago', label: 'America/Santiago (CLT)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'America/Argentina/Buenos_Aires (ART)' },
] as const;

const INDUSTRY_KEYS = ['clinic', 'barbershop', 'physio', 'wellness'] as const;

function slugifyName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function getDefaultTimezone(locale: AppLocale): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && TIMEZONES.some((tz) => tz.value === detected)) {
      return detected;
    }
  } catch {
    // Fallback below
  }
  return locale === 'en' ? 'America/New_York' : 'America/Caracas';
}

export default function RegisterPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('auth.register');
  const tPublic = useTranslations('common.publicHeader');
  const router = useRouter();

  const [checkingSession, setCheckingSession] = useState(true);
  const [tenantName, setTenantName] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [industry, setIndustry] = useState('clinic');
  const [timezone, setTimezone] = useState(() => getDefaultTimezone(locale));
  const [ownerFullName, setOwnerFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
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

  if (checkingSession) {
    return <AuthCardSkeleton />;
  }

  const handleNameChange = (value: string) => {
    setTenantName(value);
    if (!slugEdited) {
      setTenantSlug(slugifyName(value));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!acceptedLegal) {
      setError(t('errorFallback'));
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      await registerTenantRequest({
        tenantName,
        tenantSlug,
        industry,
        timezone,
        locale,
        ownerFullName,
        email,
        password,
      });
      markJustRegistered();
      router.push('/dashboard');
      router.refresh();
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

      <div className="cf-plate relative z-10 w-full max-w-lg rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
        <div className="border-b border-[var(--cf-border)] pb-5">
          <BrandMark subtitle={t('kicker')} />
          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-1 text-xs text-[var(--cf-ink-2)]">{t('subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-name"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('businessNameLabel')}
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={tenantName}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder={t('businessNamePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="reg-slug"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('slugLabel')}
              </label>
              <input
                id="reg-slug"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={tenantSlug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setTenantSlug(slugifyName(event.target.value));
                }}
                placeholder={t('slugPlaceholder')}
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
              <p className="mt-1 truncate font-mono text-[10px] text-[var(--cf-ink-3)]">
                {t('slugPrefix')}
                {tenantSlug || t('slugPlaceholder')}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-industry"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('industryLabel')}
              </label>
              <CfSelect
                id="reg-industry"
                ariaLabel={t('industryLabel')}
                value={industry}
                onChange={setIndustry}
                options={INDUSTRY_KEYS.map((key) => ({
                  value: key,
                  label: t(`industries.${key}`),
                }))}
              />
            </div>

            <div>
              <label
                htmlFor="reg-tz"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('timezoneLabel')}
              </label>
              <CfSelect
                id="reg-tz"
                ariaLabel={t('timezoneLabel')}
                searchable
                monospace
                value={timezone}
                onChange={setTimezone}
                options={TIMEZONES.map((tz) => ({
                  value: tz.value,
                  label: tz.label,
                }))}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-owner"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('ownerNameLabel')}
            </label>
            <input
              id="reg-owner"
              type="text"
              required
              minLength={2}
              value={ownerFullName}
              onChange={(event) => setOwnerFullName(event.target.value)}
              placeholder={t('ownerNamePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-email"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('emailLabel')}
              </label>
              <input
                id="reg-email"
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
              <label
                htmlFor="reg-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('passwordLabel')}
              </label>
              <CfPasswordInput
                id="reg-password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-3 text-xs leading-relaxed text-[var(--cf-ink-2)]">
            <input
              type="checkbox"
              required
              checked={acceptedLegal}
              onChange={(event) => setAcceptedLegal(event.target.checked)}
              className="mt-0.5 shrink-0"
            />
            <span>
              {t('legalNoticePrefix')}{' '}
              <Link
                href="/terms"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--cf-accent)] hover:underline"
              >
                {t('termsLink')}
              </Link>{' '}
              {t('legalNoticeMiddle')}{' '}
              <Link
                href="/privacy"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--cf-accent)] hover:underline"
              >
                {t('privacyLink')}
              </Link>
              .
            </span>
          </label>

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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[var(--cf-border-strong)] pt-5 font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/" className="hover:text-[var(--cf-ink)]">
            {tPublic('home')}
          </Link>
          <Link href="/login" className="text-[var(--cf-accent)] hover:underline">
            {t('hasAccount')} {t('loginLink')}
          </Link>
        </div>
      </div>
    </main>
  );
}
