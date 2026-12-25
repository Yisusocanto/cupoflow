'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  getRolePermissions,
  tenantSettingsResponseSchema,
  type AppLocale,
  type TenantSettingsResponse,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { CfSelect } from '@/components/ui/cf-select';
import { SplitPanelSkeleton } from '@/components/ui/skeletons';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { markBookingLinkShared } from '@/lib/onboarding';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none disabled:opacity-60';

const INDUSTRY_KEYS = ['clinic', 'barbershop', 'physio', 'wellness'] as const;

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Madrid',
  'America/Caracas',
  'America/Bogota',
  'America/Mexico_City',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
] as const;

export default function DashboardSettingsPage() {
  const t = useTranslations('dashboard.settings');
  const tReadOnly = useTranslations('dashboard.readOnly');
  const tRoles = useTranslations('common.roles');
  const tIndustries = useTranslations('auth.register.industries');
  const { user, tenant, request, refreshSession } = useAuth();
  const { canManageSettings: canEdit } = getRolePermissions(user?.role);

  const [settings, setSettings] = useState<TenantSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('clinic');
  const [timezone, setTimezone] = useState('America/New_York');
  const [currency, setCurrency] = useState('USD');
  const [businessLocale, setBusinessLocale] = useState<AppLocale>('en');
  const [slotGranularityMinutes, setSlotGranularityMinutes] = useState(15);
  const [waitlistOfferTtlMinutes, setWaitlistOfferTtlMinutes] = useState(15);
  const [lateCancelHours, setLateCancelHours] = useState(6);
  const [minReliabilityScore, setMinReliabilityScore] = useState(60);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const raw = await request<unknown>('/tenant/settings');
        const parsed = tenantSettingsResponseSchema.safeParse(raw);
        if (!parsed.success) {
          throw new ApiError(502, t('loadError'));
        }
        if (!active) return;
        const data = parsed.data;
        setSettings(data);
        setName(data.name);
        setIndustry(data.industry);
        setTimezone(data.timezone);
        setCurrency(data.currency);
        setBusinessLocale(data.locale);
        setSlotGranularityMinutes(data.slotGranularityMinutes);
        setWaitlistOfferTtlMinutes(data.waitlistOfferTtlMinutes);
        setLateCancelHours(data.lateCancelHours);
        setMinReliabilityScore(data.minReliabilityScore);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t('loadError'));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void run();

    return () => {
      active = false;
    };
  }, [request, t]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const raw = await request<unknown>('/tenant/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          industry,
          timezone,
          currency,
          locale: businessLocale,
          slotGranularityMinutes,
          waitlistOfferTtlMinutes,
          lateCancelHours,
          minReliabilityScore,
        }),
      });
      const parsed = tenantSettingsResponseSchema.safeParse(raw);
      if (parsed.success) {
        setSettings(parsed.data);
      }
      await refreshSession();
      setFeedback(t('savedNotice'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('saveError'));
    } finally {
      setSaving(false);
    }
  };

  const publicBookingUrl = settings
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/book/${settings.slug}`
      : `/book/${settings.slug}`
    : '';

  const copyBookingUrl = async () => {
    if (!publicBookingUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(publicBookingUrl);
      if (tenant) {
        markBookingLinkShared(tenant.id);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setError(t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
          {t('title')}
        </h1>
        <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">{t('subtitle')}</p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-sm text-[var(--cf-emerald)]">
          {feedback}
        </div>
      ) : null}

      {loading ? (
        <SplitPanelSkeleton />
      ) : settings ? (
        <div className="space-y-6">
          <section className="cf-card flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[var(--cf-border)] p-6">
            <div>
              <span className="cf-kicker">{t('slugLabel')}</span>
              <p className="mt-1.5 font-mono text-sm font-medium text-[var(--cf-ink)]">
                {publicBookingUrl}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyBookingUrl()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                    <span>OK</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <Link
                href={{ pathname: '/book/[slug]', params: { slug: settings.slug } }}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  if (tenant) {
                    markBookingLinkShared(tenant.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-ink)] px-4 py-2 text-xs font-medium text-[var(--cf-surface)] hover:opacity-90"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {!canEdit && user ? (
            <ReadOnlyRoleBanner message={tReadOnly('body', { role: tRoles(user.role) })} />
          ) : null}

          <form
            onSubmit={handleSave}
            className="cf-plate space-y-8 rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="set-name"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('businessNameLabel')}
                </label>
                <input
                  id="set-name"
                  type="text"
                  required
                  minLength={2}
                  disabled={!canEdit}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="set-industry"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('industryLabel')}
                </label>
                <CfSelect
                  id="set-industry"
                  ariaLabel={t('industryLabel')}
                  disabled={!canEdit}
                  value={industry}
                  onChange={setIndustry}
                  options={INDUSTRY_KEYS.map((key) => ({
                    value: key,
                    label: tIndustries(key),
                  }))}
                />
              </div>

              <div>
                <label
                  htmlFor="set-locale"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('localeLabel')}
                </label>
                <CfSelect
                  id="set-locale"
                  ariaLabel={t('localeLabel')}
                  disabled={!canEdit}
                  value={businessLocale}
                  onChange={(nextValue) =>
                    setBusinessLocale(nextValue === 'es' ? 'es' : 'en')
                  }
                  options={[
                    { value: 'en', label: t('localeEn') },
                    { value: 'es', label: t('localeEs') },
                  ]}
                />
                <p className="mt-1.5 text-xs text-[var(--cf-ink-3)]">{t('localeHint')}</p>
              </div>

              <div>
                <label
                  htmlFor="set-tz"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('timezoneLabel')}
                </label>
                <CfSelect
                  id="set-tz"
                  ariaLabel={t('timezoneLabel')}
                  searchable
                  monospace
                  disabled={!canEdit}
                  value={timezone}
                  onChange={setTimezone}
                  options={TIMEZONES.map((tz) => ({
                    value: tz,
                    label: tz,
                  }))}
                />
              </div>

              <div>
                <label
                  htmlFor="set-currency"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('currencyLabel')}
                </label>
                <input
                  id="set-currency"
                  type="text"
                  required
                  minLength={3}
                  maxLength={3}
                  disabled={!canEdit}
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value.toUpperCase())}
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>
            </div>

            <div className="border-t border-dashed border-[var(--cf-border-strong)] pt-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="set-granularity"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('granularityLabel')}
                  </label>
                  <CfSelect
                    id="set-granularity"
                    ariaLabel={t('granularityLabel')}
                    monospace
                    disabled={!canEdit}
                    value={String(slotGranularityMinutes)}
                    onChange={(nextValue) => setSlotGranularityMinutes(Number(nextValue))}
                    options={[
                      { value: '10', label: '10 min' },
                      { value: '15', label: '15 min' },
                      { value: '30', label: '30 min' },
                    ]}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-ttl"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('ttlLabel')}
                  </label>
                  <input
                    id="set-ttl"
                    type="number"
                    min={5}
                    max={60}
                    disabled={!canEdit}
                    value={waitlistOfferTtlMinutes}
                    onChange={(event) => setWaitlistOfferTtlMinutes(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-late"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('lateCancelLabel')}
                  </label>
                  <input
                    id="set-late"
                    type="number"
                    min={1}
                    max={72}
                    disabled={!canEdit}
                    value={lateCancelHours}
                    onChange={(event) => setLateCancelHours(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-score"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('minScoreLabel')}
                  </label>
                  <input
                    id="set-score"
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canEdit}
                    value={minReliabilityScore}
                    onChange={(event) => setMinReliabilityScore(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>

            {canEdit ? (
              <div className="flex justify-end border-t border-[var(--cf-border)] pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[var(--cf-accent)] px-6 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? '...' : t('saveButton')}
                </button>
              </div>
            ) : null}
          </form>
        </div>
      ) : null}
    </div>
  );
}
