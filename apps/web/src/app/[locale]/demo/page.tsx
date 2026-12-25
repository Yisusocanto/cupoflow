'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BellRing,
  CalendarRange,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { BrandMark } from '@/components/ui/brand-mark';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import {
  loginRequest,
  logoutRequest,
  refreshSessionRequest,
  type SessionState,
} from '@/lib/staff-api';

const DEMO_CONFIG: Record<
  AppLocale,
  {
    slug: string;
    ownerEmail: string;
    receptionEmail: string;
    password: string;
  }
> = {
  en: {
    slug: 'aura-dental-clinic',
    ownerEmail: 'owner@aura-dental-clinic.test',
    receptionEmail: 'reception@aura-dental-clinic.test',
    password: 'AuraDemo2026!',
  },
  es: {
    slug: 'clinica-aura',
    ownerEmail: 'owner@clinica-aura.test',
    receptionEmail: 'recepcion@clinica-aura.test',
    password: 'AuraDemo2026!',
  },
};

type DemoRoleKey = 'owner' | 'receptionist';

export default function DemoHubPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('demo');
  const router = useRouter();
  const demo = DEMO_CONFIG[locale];

  const [currentSession, setCurrentSession] = useState<SessionState | null>(null);
  const [enteringRole, setEnteringRole] = useState<DemoRoleKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void refreshSessionRequest()
      .then((session) => {
        if (active) {
          setCurrentSession(session);
        }
      })
      .catch(() => {
        if (active) {
          setCurrentSession(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleEnterDashboard = async (roleKey: DemoRoleKey) => {
    const email = roleKey === 'owner' ? demo.ownerEmail : demo.receptionEmail;
    const role = roleKey === 'owner' ? 'OWNER' : 'RECEPTIONIST';
    setError(null);
    setEnteringRole(roleKey);

    try {
      if (
        currentSession &&
        currentSession.tenant.slug === demo.slug &&
        currentSession.user.role === role
      ) {
        router.push('/dashboard');
        return;
      }

      if (currentSession) {
        await logoutRequest().catch(() => undefined);
      }

      await loginRequest({
        email,
        password: demo.password,
        tenantSlug: demo.slug,
      });

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('dashboardCard.errorFallback'));
      setEnteringRole(null);
    }
  };

  const hasOtherWorkspaceSession =
    currentSession !== null && currentSession.tenant.slug !== demo.slug;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-7xl grid-cols-4 px-5 opacity-60 sm:px-8"
      >
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid ml-auto h-full w-px" />
      </div>

      <header className="relative z-10 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="shrink-0">
              <BrandMark compact />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-medium text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t('backHome')}</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-4 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>{t('createAccount')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-2xl space-y-4">
          <span className="cf-kicker">{t('kicker')}</span>
          <h1 className="font-display text-[clamp(2rem,4vw,3.35rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty">
            {t('subtitle')}
          </p>
        </div>

        {hasOtherWorkspaceSession && currentSession ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] px-4 py-3 text-sm">
            <p className="text-[var(--cf-ink)]">
              {t('otherSessionNotice', {
                currentTenant: currentSession.tenant.name,
                demoTenant: t('demoTenantName'),
              })}
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>{t('backToMyDashboard')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="cf-plate relative flex flex-col justify-between rounded-[24px] border-2 border-[var(--cf-accent)]/45 p-6 sm:p-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-accent)]/35 bg-[var(--cf-accent-soft)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--cf-accent)]">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>{t('dashboardCard.badge')}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                  {t('dashboardCard.hint')}
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)] sm:text-[1.75rem]">
                  {t('dashboardCard.title')}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  {t('dashboardCard.body')}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-accent)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">{t('dashboardCard.f1Title')}</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">{t('dashboardCard.f1Body')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">{t('dashboardCard.f2Title')}</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">{t('dashboardCard.f2Body')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">{t('dashboardCard.f3Title')}</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">{t('dashboardCard.f3Body')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-accent)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">{t('dashboardCard.f4Title')}</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">{t('dashboardCard.f4Body')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3 border-t border-[var(--cf-border)] pt-6">
              {error ? (
                <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterDashboard('owner')}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60 sm:flex-initial"
                >
                  {enteringRole === 'owner' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4" />
                  )}
                  <span>
                    {enteringRole === 'owner'
                      ? t('dashboardCard.openingOwner')
                      : t('dashboardCard.enterOwner')}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterDashboard('receptionist')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)] disabled:opacity-60"
                >
                  {enteringRole === 'receptionist' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-[var(--cf-ink-2)]" />
                  )}
                  <span>
                    {enteringRole === 'receptionist'
                      ? t('dashboardCard.openingReception')
                      : t('dashboardCard.enterReception')}
                  </span>
                </button>
              </div>

              <p className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                {t('dashboardCard.disclaimer')}
              </p>
            </div>
          </section>

          <section className="cf-card flex flex-col justify-between rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--cf-ink-2)]">
                <Smartphone className="h-3.5 w-3.5" />
                <span>{t('bookingCard.badge')}</span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                  {t('bookingCard.title')}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  {t('bookingCard.body')}
                </p>
              </div>

              <ul className="space-y-3 text-xs text-[var(--cf-ink-2)]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>{t('bookingCard.b1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>{t('bookingCard.b2')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>{t('bookingCard.b3')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>{t('bookingCard.b4')}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 space-y-3 border-t border-[var(--cf-border)] pt-6">
              <Link
                href={{ pathname: '/book/[slug]', params: { slug: demo.slug } }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-5 text-sm font-medium text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)] transition hover:opacity-90"
              >
                <span>{t('bookingCard.openButton')}</span>
                <ExternalLink className="h-4 w-4" />
              </Link>
              <p className="text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
                /book/{demo.slug}
              </p>
            </div>
          </section>
        </div>

        <section className="mt-10 rounded-[22px] border border-[var(--cf-border)] bg-[var(--cf-surface)] p-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('tour.kicker')}
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-accent)]">
                {t('tour.s1Tag')}
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                {t('tour.s1Title')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                {t('tour.s1Body')}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-emerald)]">
                {t('tour.s2Tag')}
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                {t('tour.s2Title')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                {t('tour.s2Body')}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-solar)]">
                {t('tour.s3Tag')}
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                {t('tour.s3Title')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                {t('tour.s3Body')}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
