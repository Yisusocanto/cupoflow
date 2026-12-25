'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  analyticsOverviewResponseSchema,
  getRolePermissions,
  resolveAppLocale,
  type AnalyticsOverviewResponse,
  type AppLocale,
  type DailyAnalyticsPoint,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { AnalyticsSkeleton } from '@/components/ui/skeletons';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { formatCurrency, toIntlLocale } from '@/lib/format';

const RANGE_OPTIONS = [
  { days: 7, key: 'last7' },
  { days: 30, key: 'last30' },
  { days: 90, key: 'last90' },
] as const;

function formatShortDate(isoDate: string, locale: AppLocale): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1, 12));
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(utc);
}

export function AnalyticsView() {
  const t = useTranslations('dashboard.analytics');
  const locale = resolveAppLocale(useLocale());
  const { user, request } = useAuth();
  const { isSpecialistOnly: isSpecialist, canViewAllAnalytics } = getRolePermissions(user?.role);
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const fetchAnalytics = useCallback(
    async (targetDays: number) => {
      const raw = await request<unknown>(`/analytics/overview?days=${targetDays}`);
      const parsed = analyticsOverviewResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new ApiError(502, t('formatError'));
      }
      const lastWithActivity = [...parsed.data.dailySeries]
        .reverse()
        .find(
          (point) =>
            point.completedRevenueCents > 0 ||
            point.recoveredRevenueCents > 0 ||
            point.lostRevenueCents > 0,
        );
      return {
        overview: parsed.data,
        initialHover:
          lastWithActivity?.date ??
          parsed.data.dailySeries[parsed.data.dailySeries.length - 1]?.date ??
          null,
      };
    },
    [request, t],
  );

  const handleLoadAnalytics = useCallback(
    async (targetDays: number) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchAnalytics(targetDays);
        setData(result.overview);
        setHoveredDate(result.initialHover);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t('loadError'));
      } finally {
        setLoading(false);
      }
    },
    [fetchAnalytics, t],
  );

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const result = await fetchAnalytics(days);
        if (!active) return;
        setData(result.overview);
        setHoveredDate(result.initialHover);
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
  }, [days, fetchAnalytics, t]);

  const activePoint: DailyAnalyticsPoint | null = useMemo(() => {
    if (!data || data.dailySeries.length === 0) {
      return null;
    }
    return (
      data.dailySeries.find((point) => point.date === hoveredDate) ??
      data.dailySeries[data.dailySeries.length - 1] ??
      null
    );
  }, [data, hoveredDate]);

  const maxDailyCents = useMemo(() => {
    if (!data) {
      return 10000;
    }
    let peak = 10000;
    for (const point of data.dailySeries) {
      const total = point.completedRevenueCents + point.lostRevenueCents;
      if (total > peak) {
        peak = total;
      }
    }
    return peak;
  }, [data]);

  const svgWidth = 860;
  const svgHeight = 250;
  const padLeft = 58;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 28;
  const plotHeight = svgHeight - padTop - padBottom;
  const plotWidth = svgWidth - padLeft - padRight;

  const formatAxisUsd = (cents: number): string => {
    const dollars = Math.round(cents / 100);
    return `$${dollars.toLocaleString(toIntlLocale(locale))}`;
  };

  const xAxisTickIndices = useMemo(() => {
    const total = data?.dailySeries.length ?? 0;
    if (total === 0) return new Set<number>();
    if (total <= 7) {
      return new Set(Array.from({ length: total }, (_, idx) => idx));
    }
    const desired = 6;
    const indices = new Set<number>([0, total - 1]);
    for (let stepIdx = 1; stepIdx < desired - 1; stepIdx++) {
      indices.add(Math.round((stepIdx * (total - 1)) / (desired - 1)));
    }
    return indices;
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">
            {isSpecialist ? t('kickerSpecialist') : t('kicker')}
          </span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {isSpecialist ? t('titleSpecialist') : t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            {isSpecialist ? t('subtitleSpecialist') : t('subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t('rangeAria')}
            className="inline-flex rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] p-1 shadow-[var(--cf-shadow-rest)]"
          >
            {RANGE_OPTIONS.map((option) => {
              const selected = days === option.days;
              return (
                <button
                  key={option.days}
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    setDays(option.days);
                  }}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition ${
                    selected
                      ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                      : 'text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                  }`}
                >
                  {t(option.key)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void handleLoadAnalytics(days)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] hover:bg-[var(--cf-surface-2)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t('refresh')}</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void handleLoadAnalytics(days)}
            className="rounded-full border border-current px-3 py-1 font-mono text-xs"
          >
            {t('retry')}
          </button>
        </div>
      ) : null}

      {loading && !data ? (
        <AnalyticsSkeleton />
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/55 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
                {t('recoveredRevenue')}
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {formatCurrency(data.summary.recoveredRevenueCents, data.range.currency, locale)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                {t('recoveredCount', { count: data.summary.recoveredCount })}
              </p>
            </div>

            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('completedRevenue')}
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {formatCurrency(data.summary.completedRevenueCents, data.range.currency, locale)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                {t('completedCount', { count: data.summary.completedCount })}
              </p>
            </div>

            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('occupancyRate')}
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {data.summary.occupancyRate}%
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                {t('pipelineLabel', {
                  amount: formatCurrency(
                    data.summary.confirmedPipelineCents,
                    data.range.currency,
                    locale,
                  ),
                })}
              </p>
            </div>

            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-solar)]">
                {t('lostRevenue')}
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-solar)] tabular-nums">
                {formatCurrency(data.summary.lostRevenueCents, data.range.currency, locale)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                {t('lostMeta', {
                  hours: data.summary.lostHours,
                  noShows: data.summary.noShowCount,
                })}
              </p>
            </div>

            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('waitlistConversion')}
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {data.summary.waitlistConversionRate}%
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                {data.summary.avgRecoveryMinutes !== null
                  ? t('avgRecovery', { minutes: data.summary.avgRecoveryMinutes })
                  : t('noClaims')}
              </p>
            </div>
          </div>

          <section className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-4">
              <div>
                <span className="cf-kicker">
                  {t('dailyKicker', { from: data.range.fromDate, to: data.range.toDate })}
                </span>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-[var(--cf-ink)]">
                  {t('dailyTrend')}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[var(--cf-ink-2)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--cf-accent)]" />
                  {t('legendCompleted')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--cf-emerald)]" />
                  {t('legendRecovered')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--cf-solar)]" />
                  {t('legendLost')}
                </span>
              </div>
            </div>

            {activePoint ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-4 py-2.5 font-mono text-xs tabular-nums">
                <span className="font-semibold text-[var(--cf-ink)]">
                  {formatShortDate(activePoint.date, locale)} ({activePoint.date})
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-[var(--cf-accent)]">
                    {t('tooltipCompleted', {
                      amount: formatCurrency(
                        activePoint.completedRevenueCents,
                        data.range.currency,
                        locale,
                      ),
                      count: activePoint.completedCount,
                    })}
                  </span>
                  <span className="text-[var(--cf-emerald)]">
                    {t('tooltipRecovered', {
                      amount: formatCurrency(
                        activePoint.recoveredRevenueCents,
                        data.range.currency,
                        locale,
                      ),
                      count: activePoint.recoveredCount,
                    })}
                  </span>
                  <span className="text-[var(--cf-solar)]">
                    {t('tooltipLost', {
                      amount: formatCurrency(
                        activePoint.lostRevenueCents,
                        data.range.currency,
                        locale,
                      ),
                      count: activePoint.cancelledOrNoShowCount,
                    })}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                role="img"
                aria-label={t('chartAria')}
                className="h-64 w-full min-w-[620px]"
              >
                {[0.25, 0.5, 0.75, 1].map((tick) => {
                  const y = padTop + plotHeight * (1 - tick);
                  const showLabel = tick === 0.5 || tick === 1;
                  return (
                    <g key={tick}>
                      <line
                        x1={padLeft}
                        x2={svgWidth - padRight}
                        y1={y}
                        y2={y}
                        stroke="var(--cf-border)"
                        strokeDasharray="3 4"
                      />
                      {showLabel ? (
                        <text
                          x={padLeft - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="var(--cf-ink-2)"
                          fontSize="10.5"
                          fontFamily="var(--font-geist-mono), monospace"
                        >
                          {formatAxisUsd(maxDailyCents * tick)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
                <text
                  x={padLeft - 8}
                  y={padTop + plotHeight + 3.5}
                  textAnchor="end"
                  fill="var(--cf-ink-2)"
                  fontSize="10.5"
                  fontFamily="var(--font-geist-mono), monospace"
                >
                  $0
                </text>
                <line
                  x1={padLeft}
                  x2={svgWidth - padRight}
                  y1={padTop + plotHeight}
                  y2={padTop + plotHeight}
                  stroke="var(--cf-border-strong)"
                />

                {data.dailySeries.map((point, index) => {
                  const step = plotWidth / Math.max(1, data.dailySeries.length);
                  const barWidth = Math.max(4, Math.min(22, step * 0.68));
                  const x = padLeft + index * step + (step - barWidth) / 2;
                  const centerX = padLeft + index * step + step / 2;

                  const regularCompletedCents = Math.max(
                    0,
                    point.completedRevenueCents - point.recoveredRevenueCents,
                  );

                  const regularH = (regularCompletedCents / maxDailyCents) * plotHeight;
                  const recoveredH = (point.recoveredRevenueCents / maxDailyCents) * plotHeight;
                  const lostH = (point.lostRevenueCents / maxDailyCents) * plotHeight;

                  const baseBottom = padTop + plotHeight;
                  const regularY = baseBottom - regularH;
                  const recoveredY = regularY - recoveredH;
                  const lostY = recoveredY - lostH;
                  const isFocused = activePoint?.date === point.date;
                  const showXLabel = xAxisTickIndices.has(index);

                  return (
                    <g
                      key={point.date}
                      tabIndex={0}
                      role="button"
                      aria-label={t('barAria', {
                        date: point.date,
                        completed: formatCurrency(
                          point.completedRevenueCents,
                          data.range.currency,
                          locale,
                        ),
                        recovered: formatCurrency(
                          point.recoveredRevenueCents,
                          data.range.currency,
                          locale,
                        ),
                      })}
                      onMouseEnter={() => setHoveredDate(point.date)}
                      onFocus={() => setHoveredDate(point.date)}
                      className="cursor-pointer outline-none"
                    >
                      <rect
                        x={padLeft + index * step}
                        y={padTop}
                        width={step}
                        height={plotHeight}
                        fill={isFocused ? 'var(--cf-surface-2)' : 'transparent'}
                        opacity={isFocused ? 0.65 : 0}
                        rx={4}
                      />
                      {regularH > 0 ? (
                        <rect
                          x={x}
                          y={regularY}
                          width={barWidth}
                          height={Math.max(2, regularH)}
                          fill="var(--cf-accent)"
                          opacity={isFocused ? 1 : 0.82}
                          rx={2}
                        />
                      ) : null}
                      {recoveredH > 0 ? (
                        <rect
                          x={x}
                          y={recoveredY}
                          width={barWidth}
                          height={Math.max(2, recoveredH)}
                          fill="var(--cf-emerald)"
                          opacity={isFocused ? 1 : 0.88}
                          rx={2}
                        />
                      ) : null}
                      {lostH > 0 ? (
                        <rect
                          x={x}
                          y={lostY}
                          width={barWidth}
                          height={Math.max(2, lostH)}
                          fill="var(--cf-solar)"
                          opacity={isFocused ? 1 : 0.85}
                          rx={2}
                        />
                      ) : null}
                      {showXLabel ? (
                        <text
                          x={centerX}
                          y={baseBottom + 17}
                          textAnchor={
                            index === 0
                              ? 'start'
                              : index === data.dailySeries.length - 1
                                ? 'end'
                                : 'middle'
                          }
                          fill={isFocused ? 'var(--cf-ink)' : 'var(--cf-ink-2)'}
                          fontSize="10.5"
                          fontFamily="var(--font-geist-mono), monospace"
                        >
                          {formatShortDate(point.date, locale)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
              <span className="cf-kicker">
                {isSpecialist ? t('bySpecialistKickerSelf') : t('bySpecialistKicker')}
              </span>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-[var(--cf-ink)]">
                {isSpecialist ? t('bySpecialistSelf') : t('bySpecialist')}
              </h2>

              <div className="mt-5 space-y-4">
                {data.bySpecialist.map((spec) => (
                  <div
                    key={spec.specialistId}
                    className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: spec.colorHex }}
                        />
                        <div>
                          <p className="text-sm font-semibold text-[var(--cf-ink)]">{spec.name}</p>
                          {spec.title ? (
                            <p className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                              {spec.title}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[var(--cf-ink)] tabular-nums">
                        {spec.occupancyRate}%
                      </span>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--cf-well)]">
                      <div
                        style={{
                          width: `${spec.occupancyRate}%`,
                          backgroundColor: spec.colorHex,
                        }}
                        className="h-full rounded-full transition-all duration-300"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                      <span>
                        {t('hoursRatio', {
                          booked: Math.round(spec.bookedMinutes / 60),
                          available: Math.round(spec.availableMinutes / 60),
                        })}
                      </span>
                      <span>
                        {t('specialistMeta', {
                          completed: spec.completedCount,
                          recovered: spec.recoveredCount,
                          revenue: formatCurrency(
                            spec.completedRevenueCents,
                            data.range.currency,
                            locale,
                          ),
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-6">
              <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
                <span className="cf-kicker">{t('funnelKicker')}</span>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-[var(--cf-ink)]">
                  {t('funnelTitle')}
                </h2>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                      {t('offersSent')}
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      {data.summary.offersSentCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-emerald)]">
                      {t('offersAccepted')}
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      {data.summary.offersAcceptedCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                      {t('offersExpired')}
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      {data.summary.offersExpiredCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                      {t('offersDeclined')}
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      {data.summary.offersDeclinedCount}
                    </p>
                  </div>
                </div>

                {canViewAllAnalytics && data.summary.atRiskCustomersCount > 0 ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-3.5 text-xs">
                    <div className="flex items-center gap-2 text-[var(--cf-ink)]">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
                      <span>{t('atRiskAlert', { count: data.summary.atRiskCustomersCount })}</span>
                    </div>
                    <Link
                      href="/dashboard/customers"
                      className="inline-flex items-center gap-1 font-mono font-medium text-[var(--cf-ink)] underline underline-offset-4"
                    >
                      <span>{t('reviewClients')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : null}
              </section>

              <section className="cf-card overflow-hidden rounded-[20px] border border-[var(--cf-border)]">
                <div className="border-b border-[var(--cf-border)] px-6 py-4">
                  <span className="cf-kicker">{t('byServiceKicker')}</span>
                </div>
                {data.byService.length === 0 ? (
                  <div className="p-6 text-sm text-[var(--cf-ink-2)]">{t('noServices')}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
                        <tr>
                          <th className="px-5 py-3 font-medium">{t('colService')}</th>
                          <th className="px-4 py-3 font-medium">{t('colAppointments')}</th>
                          <th className="px-4 py-3 font-medium">{t('colRecovered')}</th>
                          <th className="px-5 py-3 text-right font-medium">{t('colRevenue')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--cf-border)]">
                        {data.byService.map((service) => (
                          <tr key={service.serviceId} className="hover:bg-[var(--cf-surface-2)]/50">
                            <td className="px-5 py-3 font-medium text-[var(--cf-ink)]">
                              {service.name}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                              {service.completedCount}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--cf-emerald)]">
                              {service.recoveredCount}
                            </td>
                            <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                              {formatCurrency(service.revenueCents, data.range.currency, locale)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
