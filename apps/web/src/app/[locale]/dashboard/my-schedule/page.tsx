'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarOff, Clock, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { resolveAppLocale } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { SplitPanelSkeleton } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import { formatCurrency, toIntlLocale } from '@/lib/format';
import type { StaffSpecialist, StaffTimeOffBlock, StaffWorkingHour } from '@/lib/staff-api';

const WEEK_DAY_KEYS = [
  { dayOfWeek: 1, key: 'mon' },
  { dayOfWeek: 2, key: 'tue' },
  { dayOfWeek: 3, key: 'wed' },
  { dayOfWeek: 4, key: 'thu' },
  { dayOfWeek: 5, key: 'fri' },
  { dayOfWeek: 6, key: 'sat' },
  { dayOfWeek: 0, key: 'sun' },
] as const;

export default function SpecialistMySchedulePage() {
  const t = useTranslations('dashboard.mySchedule');
  const tDays = useTranslations('dashboard.weekdays');
  const locale = resolveAppLocale(useLocale());
  const intlLocale = toIntlLocale(locale);
  const { user, request } = useAuth();
  const [specialist, setSpecialist] = useState<StaffSpecialist | null>(null);
  const [hours, setHours] = useState<StaffWorkingHour[]>([]);
  const [timeOffBlocks, setTimeOffBlocks] = useState<StaffTimeOffBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedule = useCallback(async () => {
    const specs = await request<StaffSpecialist[]>('/specialists');
    const own = specs[0] ?? null;
    if (!own) {
      return { own: null, workingHoursData: [] as StaffWorkingHour[], timeOffData: [] as StaffTimeOffBlock[] };
    }
    const [workingHoursData, timeOffData] = await Promise.all([
      request<StaffWorkingHour[]>(`/specialists/${own.id}/working-hours`),
      request<StaffTimeOffBlock[]>('/time-off-blocks'),
    ]);
    return { own, workingHoursData, timeOffData };
  }, [request]);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSchedule();
      setSpecialist(result.own);
      setHours(result.workingHoursData);
      setTimeOffBlocks(result.timeOffData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('loadError'));
    } finally {
      setLoading(false);
    }
  }, [fetchSchedule, t]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const result = await fetchSchedule();
        if (!active) return;
        setSpecialist(result.own);
        setHours(result.workingHoursData);
        setTimeOffBlocks(result.timeOffData);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t('loadError'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [fetchSchedule, t]);

  if (loading) {
    return <SplitPanelSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">{t('kicker', { role: user?.role ?? 'SPECIALIST' })}</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">{t('subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] hover:bg-[var(--cf-surface-2)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t('refresh')}</span>
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {error}
        </div>
      ) : null}

      {!specialist ? (
        <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-8 text-sm text-[var(--cf-ink-2)]">
          {t('unlinkedNotice')}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6">
            <div className="flex items-center gap-2.5 border-b border-[var(--cf-border)] pb-4">
              <Clock className="h-4 w-4 text-[var(--cf-accent)]" />
              <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                {t('weeklyHours')}
              </h2>
            </div>

            <div className="mt-4 space-y-2.5">
              {WEEK_DAY_KEYS.map((day) => {
                const blocks = hours.filter((item) => item.dayOfWeek === day.dayOfWeek);
                return (
                  <div
                    key={day.dayOfWeek}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 px-4 py-3 text-xs"
                  >
                    <span className="font-semibold text-[var(--cf-ink)]">{tDays(day.key)}</span>
                    {blocks.length === 0 ? (
                      <span className="font-mono text-[var(--cf-ink-3)]">{t('dayOff')}</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {blocks.map((block) => (
                          <span
                            key={block.id}
                            className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-mono font-medium text-[var(--cf-ink)] tabular-nums"
                          >
                            {block.startLocalTime} – {block.endLocalTime}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="space-y-6">
            <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
              <span className="cf-kicker">{t('servicesKicker')}</span>
              <h2 className="mt-1 font-display text-lg font-semibold text-[var(--cf-ink)]">
                {t('assignedServicesTitle', { count: specialist.specialistServices.length })}
              </h2>
              <div className="mt-4 space-y-2.5">
                {specialist.specialistServices.length === 0 ? (
                  <p className="text-xs text-[var(--cf-ink-3)]">{t('emptyServices')}</p>
                ) : (
                  specialist.specialistServices.map((link) => {
                    const duration = link.customDurationMinutes ?? link.service.durationMinutes;
                    const buffer = link.customBufferMinutes ?? link.service.bufferMinutes;
                    const price = link.customPriceCents ?? link.service.priceCents;
                    return (
                      <div
                        key={link.serviceId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[var(--cf-ink)]">{link.service.name}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums">
                            {duration} min
                            {buffer > 0 ? ` ${t('prepMinutes', { minutes: buffer })}` : ''}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-[var(--cf-ink)] tabular-nums">
                          {formatCurrency(price, link.service.currency, locale)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
              <div className="flex items-center gap-2">
                <CalendarOff className="h-4 w-4 text-[var(--cf-solar)]" />
                <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                  {t('timeOff')}
                </h2>
              </div>
              <div className="mt-4 space-y-2">
                {timeOffBlocks.length === 0 ? (
                  <p className="text-xs text-[var(--cf-ink-3)]">{t('emptyTimeOff')}</p>
                ) : (
                  timeOffBlocks.map((block) => (
                    <div
                      key={block.id}
                      className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-mono font-medium text-[var(--cf-ink)] tabular-nums">
                        {new Date(block.startsAt).toLocaleString(intlLocale)} –{' '}
                        {new Date(block.endsAt).toLocaleString(intlLocale)}
                      </p>
                      <p className="mt-0.5 text-[var(--cf-ink-2)]">
                        {block.specialistId === null ? t('globalBlock') : t('personalBlock')}
                        {block.reason ? ` · ${block.reason}` : ''}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
