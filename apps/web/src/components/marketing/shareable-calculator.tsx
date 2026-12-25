'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Check, Link2, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { Link } from '@/i18n/navigation';
import {
  getCalculatorPresetById,
  getCalculatorPresets,
  type CalculatorPreset,
} from '@/lib/seo-pages';

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function clampParam(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(parsed)));
}

export function ShareableCalculator() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('seo.calculator');
  const searchParams = useSearchParams();
  const presets = getCalculatorPresets(locale);
  const initialPreset = getCalculatorPresetById(
    locale,
    searchParams.get('preset') ?? searchParams.get('rubro'),
  );

  const [activePresetId, setActivePresetId] = useState<CalculatorPreset['id']>(initialPreset.id);
  const [avgTicketUsd, setAvgTicketUsd] = useState(() =>
    clampParam(searchParams.get('ticket'), 20, 250, initialPreset.avgTicketUsd),
  );
  const [weeklyCancels, setWeeklyCancels] = useState(() =>
    clampParam(
      searchParams.get('cancels') ?? searchParams.get('cancelaciones'),
      1,
      25,
      initialPreset.weeklyCancels,
    ),
  );
  const [recoveryRatePct, setRecoveryRatePct] = useState(() =>
    clampParam(
      searchParams.get('rate') ?? searchParams.get('recuperacion'),
      50,
      85,
      initialPreset.recoveryRatePct,
    ),
  );
  const [copied, setCopied] = useState(false);

  const monthlyAtRisk = weeklyCancels * 4.33 * avgTicketUsd;
  const monthlyRecovered = monthlyAtRisk * (recoveryRatePct / 100);
  const yearlyRecovered = monthlyRecovered * 12;
  const yearlyAtRisk = monthlyAtRisk * 12;
  const recoveredHoursMonth = Math.round(weeklyCancels * 4.33 * (recoveryRatePct / 100));

  const applyPreset = (preset: CalculatorPreset) => {
    setActivePresetId(preset.id);
    setAvgTicketUsd(preset.avgTicketUsd);
    setWeeklyCancels(preset.weeklyCancels);
    setRecoveryRatePct(preset.recoveryRatePct);
    setCopied(false);
  };

  const handleCopyShareLink = async () => {
    const params = new URLSearchParams({
      preset: activePresetId,
      ticket: String(avgTicketUsd),
      cancels: String(weeklyCancels),
      rate: String(recoveryRatePct),
    });
    const basePath =
      locale === 'es' ? '/es/calculadora-cancelaciones' : '/cancellation-calculator';
    const shareUrl = `${window.location.origin}${basePath}?${params.toString()}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      window.history.replaceState(null, '', `?${params.toString()}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('presetsAria')}>
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-full px-4 py-2 font-mono text-xs transition ${
                isActive
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                  : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="cf-plate overflow-hidden rounded-[22px] border border-[var(--cf-border)]">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="share-calc-ticket" className="font-medium text-[var(--cf-ink)]">
                  {t('ticketLabel')}
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-ink)]">
                  ${avgTicketUsd} USD
                </span>
              </div>
              <input
                id="share-calc-ticket"
                type="range"
                min={20}
                max={250}
                step={5}
                value={avgTicketUsd}
                onChange={(event) => {
                  setAvgTicketUsd(Number(event.target.value));
                  setCopied(false);
                }}
                className="mt-2.5 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                <span>$20 USD</span>
                <span>$250 USD</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="share-calc-cancels" className="font-medium text-[var(--cf-ink)]">
                  {t('cancelsLabel')}
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-ink)]">
                  {t('cancelsValue', { count: weeklyCancels })}
                </span>
              </div>
              <input
                id="share-calc-cancels"
                type="range"
                min={1}
                max={25}
                step={1}
                value={weeklyCancels}
                onChange={(event) => {
                  setWeeklyCancels(Number(event.target.value));
                  setCopied(false);
                }}
                className="mt-2.5 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                <span>{t('cancelsMin')}</span>
                <span>{t('cancelsMax')}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="share-calc-rate" className="font-medium text-[var(--cf-ink)]">
                  {t('rateLabel')}
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-emerald)]">
                  {recoveryRatePct}%
                </span>
              </div>
              <input
                id="share-calc-rate"
                type="range"
                min={50}
                max={85}
                step={5}
                value={recoveryRatePct}
                onChange={(event) => {
                  setRecoveryRatePct(Number(event.target.value));
                  setCopied(false);
                }}
                className="mt-2.5 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                <span>{t('rateMin')}</span>
                <span>{t('rateMax')}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/80 p-4">
              <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">{t('shareHint')}</p>
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                <span>{copied ? t('linkCopied') : t('copyLink')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between border-t border-[var(--cf-border)] bg-[var(--cf-surface-2)]/65 p-6 sm:p-8 lg:border-t-0 lg:border-l">
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    {t('atRiskMonth')}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[var(--cf-solar)] tabular-nums">
                    {formatUsd(monthlyAtRisk)}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    {t('atRiskYear')}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[var(--cf-ink-2)] tabular-nums">
                    {formatUsd(yearlyAtRisk)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-emerald)]">
                    {t('recoveredMonth')}
                  </span>
                  <TrendingUp className="h-4 w-4 text-[var(--cf-emerald)]" />
                </div>
                <p className="mt-2 font-display text-[clamp(2.2rem,4vw,3.3rem)] leading-none font-bold tracking-tight text-[var(--cf-ink)] tabular-nums">
                  +{formatUsd(monthlyRecovered)}
                  <span className="ml-1.5 font-mono text-sm font-medium text-[var(--cf-ink-2)]">
                    {t('perMonth')}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4">
                  <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                    {t('yearlyProjection')}
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                    +{formatUsd(yearlyRecovered)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4">
                  <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                    {t('rescuedMonth')}
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                    {t('rescuedValue', { count: recoveredHoursMonth })}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5 pt-2">
              <Link
                href="/register"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-3 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
              >
                <span>{t('startFree')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-3 text-sm font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
              >
                {t('viewDemo')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
