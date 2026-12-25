'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  Clock,
  MoveHorizontal,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { HeroLogoReveal } from '@/components/ui/brand-mark';
import { HalftoneCanvas } from '@/components/ui/halftone-canvas';
import { Link } from '@/i18n/navigation';

interface SimBlock {
  id: string;
  specialist: string;
  specialty: string;
  color: string;
  patient: string;
  service: string;
  startMin: number;
  endMin: number;
  blockedEndMin: number;
  priceUsd: number;
  kind: 'normal' | 'target' | 'hold' | 'recovered';
}

const START_HOUR = 9;
const END_HOUR = 18;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;
const HOUR_MARKS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

const HERO_ACTS = [
  { id: 0, code: '01' },
  { id: 1, code: '02' },
  { id: 2, code: '03' },
  { id: 3, code: '04' },
] as const;

function formatMinutesLabel(totalMinutes: number): string {
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function HeroStage() {
  const locale = useLocale();
  const t = useTranslations('landing.hero');
  const [activeAct, setActiveAct] = useState<number>(2);
  const [cursorMinute, setCursorMinute] = useState<number>(15 * 60 + 30);
  const [playingDay, setPlayingDay] = useState(false);
  const [canvasPaused, setCanvasPaused] = useState(false);
  const [logoReplayKey, setLogoReplayKey] = useState(0);

  useEffect(() => {
    if (!playingDay) {
      return;
    }
    const interval = window.setInterval(() => {
      setCursorMinute((prev) => (prev >= 17 * 60 + 45 ? 9 * 60 : prev + 15));
    }, 280);
    return () => window.clearInterval(interval);
  }, [playingDay]);

  const cleaningPrice = locale === 'en' ? 110 : 65;

  const blocks = useMemo<SimBlock[]>(() => {
    const sp1Name = t('demoClinic.sp1Name');
    const sp1Spec = t('demoClinic.sp1Spec');
    const sp2Name = t('demoClinic.sp2Name');
    const sp2Spec = t('demoClinic.sp2Spec');
    const sp3Name = t('demoClinic.sp3Name');
    const sp3Spec = t('demoClinic.sp3Spec');

    const sp1AfternoonKind: SimBlock['kind'] =
      activeAct === 0
        ? 'normal'
        : activeAct === 1
          ? 'target'
          : activeAct === 2
            ? 'hold'
            : 'recovered';

    const sp1AfternoonPatient =
      activeAct === 0
        ? locale === 'en'
          ? 'Lucas P.'
          : 'Luis H.'
        : activeAct === 1
          ? t('patientFree')
          : activeAct === 2
            ? t('patientHold')
            : locale === 'en'
              ? 'Emma H.'
              : 'Mariana M.';

    return [
      {
        id: 'sp1-am',
        specialist: sp1Name,
        specialty: sp1Spec,
        color: '#1D5BF5',
        patient: locale === 'en' ? 'Liam A.' : 'Carlos B.',
        service: t('demoClinic.svcWhitening'),
        startMin: 9 * 60 + 15,
        endMin: 10 * 60 + 15,
        blockedEndMin: 10 * 60 + 30,
        priceUsd: locale === 'en' ? 240 : 180,
        kind: 'normal',
      },
      {
        id: 'sp1-pm',
        specialist: sp1Name,
        specialty: sp1Spec,
        color: '#1D5BF5',
        patient: sp1AfternoonPatient,
        service: t('demoClinic.svcCleaning'),
        startMin: 16 * 60,
        endMin: 16 * 60 + 45,
        blockedEndMin: 17 * 60,
        priceUsd: cleaningPrice,
        kind: sp1AfternoonKind,
      },
      {
        id: 'sp2-am',
        specialist: sp2Name,
        specialty: sp2Spec,
        color: '#0D8A62',
        patient: locale === 'en' ? 'Olivia C.' : 'Valeria Q.',
        service: t('demoClinic.svcOrtho'),
        startMin: 10 * 60,
        endMin: 10 * 60 + 45,
        blockedEndMin: 11 * 60,
        priceUsd: locale === 'en' ? 75 : 50,
        kind: 'normal',
      },
      {
        id: 'sp2-pm',
        specialist: sp2Name,
        specialty: sp2Spec,
        color: '#0D8A62',
        patient: locale === 'en' ? 'Sophia T.' : 'Daniela L.',
        service: t('demoClinic.svcCleaning'),
        startMin: 14 * 60 + 30,
        endMin: 15 * 60 + 15,
        blockedEndMin: 15 * 60 + 30,
        priceUsd: cleaningPrice,
        kind: 'normal',
      },
      {
        id: 'sp3-am',
        specialist: sp3Name,
        specialty: sp3Spec,
        color: '#E85D1F',
        patient: locale === 'en' ? 'Chloe M.' : 'Isabella S.',
        service: t('demoClinic.svcSmile'),
        startMin: 11 * 60 + 15,
        endMin: 12 * 60,
        blockedEndMin: 12 * 60 + 15,
        priceUsd: locale === 'en' ? 120 : 90,
        kind: 'normal',
      },
      {
        id: 'sp3-pm',
        specialist: sp3Name,
        specialty: sp3Spec,
        color: '#E85D1F',
        patient: locale === 'en' ? 'Ava R.' : 'Camila P.',
        service: t('demoClinic.svcFacial'),
        startMin: 14 * 60 + 45,
        endMin: 15 * 60 + 35,
        blockedEndMin: 15 * 60 + 50,
        priceUsd: locale === 'en' ? 160 : 120,
        kind: 'normal',
      },
    ];
  }, [activeAct, cleaningPrice, locale, t]);

  const rows = useMemo(() => {
    const sp1Name = t('demoClinic.sp1Name');
    const sp2Name = t('demoClinic.sp2Name');
    const sp3Name = t('demoClinic.sp3Name');
    return [
      {
        name: sp1Name,
        specialty: t('demoClinic.sp1Spec'),
        color: '#1D5BF5',
        items: blocks.filter((b) => b.specialist === sp1Name),
      },
      {
        name: sp2Name,
        specialty: t('demoClinic.sp2Spec'),
        color: '#0D8A62',
        items: blocks.filter((b) => b.specialist === sp2Name),
      },
      {
        name: sp3Name,
        specialty: t('demoClinic.sp3Spec'),
        color: '#E85D1F',
        items: blocks.filter((b) => b.specialist === sp3Name),
      },
    ];
  }, [blocks, t]);

  const cursorPercent = ((cursorMinute - START_HOUR * 60) / TOTAL_MINUTES) * 100;

  const activeAtCursor = blocks.filter(
    (block) =>
      block.kind !== 'target' &&
      cursorMinute >= block.startMin &&
      cursorMinute < block.blockedEndMin,
  );

  const isInBufferAtCursor = activeAtCursor.some(
    (block) => cursorMinute >= block.endMin && cursorMinute < block.blockedEndMin,
  );

  const totalRevenueUsd = blocks.reduce((acc, block) => {
    if (block.kind === 'target') {
      return acc;
    }
    return acc + block.priceUsd;
  }, 0);

  const recoveredUsd = activeAct === 3 ? cleaningPrice : 0;

  return (
    <section className="relative overflow-x-clip pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[780px] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 68%, transparent 100%)',
        }}
      >
        <div className="mx-auto grid h-full max-w-7xl grid-cols-4 px-5 sm:px-8">
          <div className="cf-guide-grid h-full w-px" />
          <div className="cf-guide-grid h-full w-px" />
          <div className="cf-guide-grid h-full w-px" />
          <div className="cf-guide-grid ml-auto h-full w-px" />
        </div>
        <div className="absolute inset-0 opacity-85">
          <HalftoneCanvas paused={canvasPaused} />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--cf-emerald)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--cf-emerald)]" />
                {t('betaBadge')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLogoReplayKey((prev) => prev + 1)}
              aria-label={t('logoAria')}
              className="group inline-flex rounded-2xl p-1 -m-1 transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cf-accent)]"
            >
              <HeroLogoReveal key={logoReplayKey} />
            </button>
            <h1 className="break-words font-display text-[clamp(2rem,7vw,4.65rem)] leading-[0.98] font-semibold tracking-[-0.042em] text-balance text-[var(--cf-ink)]">
              {t('headline')}
            </h1>
          </div>

          <div className="min-w-0 space-y-5">
            <p className="max-w-md text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty">
              {t('subheadline')}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cf-ink-2)]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 shadow-[var(--cf-shadow-rest)]">
                <CalendarCheck2 className="h-3.5 w-3.5 text-[var(--cf-accent)]" />
                {t('pillBooking')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 shadow-[var(--cf-shadow-rest)]">
                <Clock className="h-3.5 w-3.5 text-[var(--cf-solar)]" />
                {t('pillRecovery')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 shadow-[var(--cf-shadow-rest)]">
                <BellRing className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                {t('pillAntiNoShow')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/register"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 active:scale-[0.98]"
              >
                <span>{t('ctaRegister')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)] active:scale-[0.98]"
              >
                <span>{t('ctaDemo')}</span>
              </Link>
              <button
                type="button"
                onClick={() => setCanvasPaused((prev) => !prev)}
                className="inline-flex h-9 items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)]/80 px-3 font-mono text-[11px] text-[var(--cf-ink-3)] transition hover:text-[var(--cf-ink)]"
              >
                {canvasPaused ? t('resumeCanvas') : t('pauseCanvas')}
              </button>
            </div>
          </div>
        </div>

        <div className="cf-plate relative mt-12 min-w-0 max-w-full overflow-hidden rounded-[22px] border border-[var(--cf-border)] p-4 sm:mt-16 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--cf-accent)]" />
              <span className="font-mono text-xs font-medium tracking-[0.04em] text-[var(--cf-ink)]">
                {t('boardTitle')}
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label={t('actsAria')}
            >
              {HERO_ACTS.map((act) => {
                const isSelected = activeAct === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveAct(act.id);
                      setCursorMinute(16 * 60 + 15);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] ${
                      isSelected
                        ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                        : 'border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                    }`}
                  >
                    <span className="opacity-65">{act.code}</span>
                    <span>{t(`acts.${act.id}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-5 overflow-x-auto pb-2">
            <div className="min-w-[680px]">
              <div className="relative mb-2 grid grid-cols-[185px_minmax(0,1fr)] items-center">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('specialistHeader')}
                </span>
                <div className="relative h-5">
                  {HOUR_MARKS.map((hour, idx) => {
                    const leftPercent = ((hour - START_HOUR) / (END_HOUR - START_HOUR)) * 100;
                    const alignClass =
                      idx === 0
                        ? 'translate-x-0'
                        : idx === HOUR_MARKS.length - 1
                          ? '-translate-x-full'
                          : '-translate-x-1/2';
                    return (
                      <span
                        key={hour}
                        style={{ left: `${leftPercent}%` }}
                        className={`absolute ${alignClass} font-mono text-[11px] tabular-nums text-[var(--cf-ink-3)]`}
                      >
                        {String(hour).padStart(2, '0')}:00
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="relative space-y-2.5">
                {rows.map((row) => (
                  <div
                    key={row.name}
                    className="grid grid-cols-[185px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-2.5"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        <p className="truncate text-xs font-semibold text-[var(--cf-ink)]">
                          {row.name}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate pl-4.5 font-mono text-[10px] text-[var(--cf-ink-3)]">
                        {row.specialty}
                      </p>
                    </div>

                    <div className="relative h-14 rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
                      {HOUR_MARKS.slice(1, -1).map((hour) => {
                        const leftPercent = ((hour - START_HOUR) / (END_HOUR - START_HOUR)) * 100;
                        return (
                          <span
                            key={hour}
                            aria-hidden="true"
                            style={{ left: `${leftPercent}%` }}
                            className="pointer-events-none absolute inset-y-0 w-px bg-[var(--cf-border)]"
                          />
                        );
                      })}

                      {row.items.map((block) => {
                        const leftPct =
                          ((block.startMin - START_HOUR * 60) / TOTAL_MINUTES) * 100;
                        const totalWidthPct =
                          ((block.blockedEndMin - block.startMin) / TOTAL_MINUTES) * 100;
                        const servicePctOfBlock =
                          ((block.endMin - block.startMin) /
                            (block.blockedEndMin - block.startMin)) *
                          100;

                        const isUnderCursor =
                          cursorMinute >= block.startMin && cursorMinute < block.blockedEndMin;

                        const surfaceStyle =
                          block.kind === 'target'
                            ? 'border-dashed border-[var(--cf-solar)] bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]'
                            : block.kind === 'hold'
                              ? 'border-[var(--cf-solar)] bg-[var(--cf-solar-soft)] text-[var(--cf-ink)]'
                              : block.kind === 'recovered'
                                ? 'border-[var(--cf-emerald)] bg-[var(--cf-emerald-soft)] text-[var(--cf-ink)]'
                                : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface)] text-[var(--cf-ink)]';

                        return (
                          <div
                            key={block.id}
                            title={`${block.patient} · ${block.service} (${formatMinutesLabel(block.startMin)})`}
                            style={{ left: `${leftPct}%`, width: `${totalWidthPct}%` }}
                            className={`absolute inset-y-1.5 flex overflow-hidden rounded-md border ${surfaceStyle} ${
                              isUnderCursor
                                ? 'ring-2 ring-[var(--cf-accent)] ring-offset-1 ring-offset-[var(--cf-surface)]'
                                : ''
                            }`}
                          >
                            <div
                              style={{ width: `${servicePctOfBlock}%` }}
                              className="flex min-w-0 flex-col justify-center px-2"
                            >
                              <p className="truncate text-[11px] font-semibold leading-tight">
                                {block.patient}
                              </p>
                              <p className="truncate font-mono text-[10px] opacity-80">
                                {formatMinutesLabel(block.startMin)}
                              </p>
                            </div>
                            <div
                              style={{ width: `${100 - servicePctOfBlock}%` }}
                              className="cf-buffer-hatch h-full border-l border-dashed border-[var(--cf-border-strong)]"
                              title={t('bufferTitle')}
                            />
                          </div>
                        );
                      })}

                      <div
                        aria-hidden="true"
                        style={{ left: `${cursorPercent}%` }}
                        className="pointer-events-none absolute -inset-y-1 z-20 w-0.5 bg-[var(--cf-solar)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/85 p-4">
            <div className="relative pt-7">
              <div
                style={{ left: `clamp(96px, ${cursorPercent}%, calc(100% - 96px))` }}
                className="pointer-events-none absolute top-0 -translate-x-1/2"
              >
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--cf-ink)] px-3 py-1 font-mono text-[10px] font-medium tracking-[0.06em] uppercase text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]">
                  <MoveHorizontal className="h-3 w-3 shrink-0" />
                  {t('dragTimeLabel', { time: formatMinutesLabel(cursorMinute) })}
                </span>
              </div>

              <div className="relative flex h-8 items-center">
                <div className="pointer-events-none absolute inset-x-0 flex justify-between px-0.5">
                  {Array.from({ length: 37 }, (_, idx) => {
                    const isMajor = idx % 4 === 0;
                    const minuteVal = START_HOUR * 60 + idx * 15;
                    const highlighted = Math.abs(minuteVal - cursorMinute) <= 30;
                    return (
                      <span
                        key={idx}
                        className={`w-px transition-colors ${isMajor ? 'h-5' : 'h-2.5'} ${
                          highlighted ? 'bg-[var(--cf-solar)]' : 'bg-[var(--cf-border-strong)]'
                        }`}
                      />
                    );
                  })}
                </div>

                <input
                  type="range"
                  aria-label={t('sliderAria')}
                  min={START_HOUR * 60}
                  max={END_HOUR * 60}
                  step={15}
                  value={cursorMinute}
                  onChange={(event) => {
                    setPlayingDay(false);
                    setCursorMinute(Number(event.target.value));
                  }}
                  className="relative z-10 h-8 w-full cursor-ew-resize opacity-0"
                />

                <div
                  aria-hidden="true"
                  style={{ left: `${cursorPercent}%` }}
                  className="pointer-events-none absolute top-1/2 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--cf-solar)] shadow-[0_0_0_4px_var(--cf-solar-soft)]"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-3 border-t border-[var(--cf-border)] pt-4 sm:grid-cols-4">
              <div className="flex items-center justify-between sm:block">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('selectedTime')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-display text-lg font-semibold tabular-nums text-[var(--cf-ink)]">
                    {formatMinutesLabel(cursorMinute)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlayingDay((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                  >
                    {playingDay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span>{playingDay ? t('pauseDay') : t('playDay')}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between sm:block">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('specialistsBusy')}
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums text-[var(--cf-ink)]">
                  {activeAtCursor.length}/3{' '}
                  <span className="font-mono text-[11px] font-normal text-[var(--cf-ink-2)]">
                    {isInBufferAtCursor ? t('inPrepSuffix') : ''}
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between sm:block">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('dayRevenue')}
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums text-[var(--cf-ink)]">
                  ${totalRevenueUsd} USD
                </p>
              </div>

              <div className="flex items-center justify-between sm:block">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('recoveredRevenue')}
                </p>
                <p
                  className={`mt-1 font-display text-lg font-semibold tabular-nums ${
                    recoveredUsd > 0 ? 'text-[var(--cf-emerald)]' : 'text-[var(--cf-solar)]'
                  }`}
                >
                  {recoveredUsd > 0
                    ? `+$${recoveredUsd} USD`
                    : activeAct === 1
                      ? t('openGap')
                      : activeAct === 2
                        ? t('inviteActive')
                        : t('scheduleCovered')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
