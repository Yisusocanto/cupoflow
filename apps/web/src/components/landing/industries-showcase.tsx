'use client';

import { useState } from 'react';
import { ArrowRight, BellRing, CalendarRange, Clock, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { Link } from '@/i18n/navigation';
import { translateVerticalSlug } from '@/lib/seo-pages';

type IndustryKey = 'clinic' | 'barber' | 'physio' | 'studio';

const INDUSTRY_CONFIG: ReadonlyArray<{
  id: IndustryKey;
  guideSlugEn: string;
  secondaryGuideSlugEn?: string;
}> = [
  { id: 'clinic', guideSlugEn: 'dental-clinics', secondaryGuideSlugEn: 'aesthetic-clinics' },
  { id: 'barber', guideSlugEn: 'barbershops' },
  { id: 'physio', guideSlugEn: 'physiotherapy' },
  { id: 'studio', guideSlugEn: 'aesthetic-clinics' },
];

const SERVICE_KEYS = ['0', '1', '2'] as const;

export function IndustriesShowcase() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('landing.industries');
  const [selectedId, setSelectedId] = useState<IndustryKey>('clinic');
  const current = INDUSTRY_CONFIG.find((item) => item.id === selectedId) ?? INDUSTRY_CONFIG[0]!;
  const guideSlug = translateVerticalSlug(current.guideSlugEn, locale);
  const secondarySlug = current.secondaryGuideSlugEn
    ? translateVerticalSlug(current.secondaryGuideSlugEn, locale)
    : undefined;

  return (
    <section
      id="sectores"
      className="relative border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl space-y-12 px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="cf-kicker">{t('kicker')}</span>
            <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
              {t('title')}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('tablistAria')}>
            {INDUSTRY_CONFIG.map((industry) => {
              const active = industry.id === selectedId;
              return (
                <button
                  key={industry.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(industry.id)}
                  className={`rounded-full px-4 py-2 font-mono text-xs ${
                    active
                      ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                      : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                  }`}
                >
                  {t(`items.${industry.id}.label`)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.15fr] lg:items-center">
            <div className="space-y-4">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--cf-accent)]">
                {t(`items.${current.id}.label`)}
              </span>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                {t(`items.${current.id}.headline`)}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                {t(`items.${current.id}.summary`)}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={{ pathname: '/for/[slug]', params: { slug: guideSlug } }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] transition hover:underline"
                >
                  <span>{t(`items.${current.id}.guideLabel`)}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {secondarySlug && current.id === 'clinic' ? (
                  <Link
                    href={{ pathname: '/for/[slug]', params: { slug: secondarySlug } }}
                    className="font-mono text-xs text-[var(--cf-ink-2)] underline decoration-[var(--cf-border-strong)] underline-offset-4 transition hover:text-[var(--cf-ink)]"
                  >
                    {t('items.clinic.secondaryGuideLabel')}
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="space-y-2.5">
              {SERVICE_KEYS.map((key) => (
                <div
                  key={key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/75 px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--cf-ink)]">
                      {t(`items.${current.id}.services.${key}.name`)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[var(--cf-ink-3)]">
                      <Clock className="h-3 w-3" />
                      <span>
                        {t('serviceMeta', {
                          duration: t(`items.${current.id}.services.${key}.duration`),
                          prep: t(`items.${current.id}.services.${key}.prep`),
                        })}
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--cf-ink)] tabular-nums">
                    {t(`items.${current.id}.services.${key}.price`)} USD
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <article className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cf-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]">
              <CalendarRange className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[var(--cf-ink)]">
              {t('pillars.booking.title')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              {t('pillars.booking.body')}
            </p>
          </article>

          <article className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cf-border)] bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[var(--cf-ink)]">
              {t('pillars.reminders.title')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              {t('pillars.reminders.body')}
            </p>
          </article>

          <article className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cf-border)] bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[var(--cf-ink)]">
              {t('pillars.metrics.title')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              {t('pillars.metrics.body')}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
