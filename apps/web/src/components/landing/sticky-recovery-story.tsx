'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

type StepIndex = 0 | 1 | 2 | 3;
type StepTone = 'accent' | 'solar' | 'emerald';

interface StoryChapterMeta {
  index: StepIndex;
  code: string;
  timeLabel: string;
  tone: StepTone;
}

type CssVarStyle = CSSProperties & Record<string, string | number>;

const CHAPTER_META: readonly StoryChapterMeta[] = [
  { index: 0, code: '01', timeLabel: '13:40', tone: 'accent' },
  { index: 1, code: '02', timeLabel: '13:42', tone: 'solar' },
  { index: 2, code: '03', timeLabel: '13:43', tone: 'solar' },
  { index: 3, code: '04', timeLabel: '13:46', tone: 'emerald' },
];

const CANDIDATE_KEYS = ['0', '1', '2'] as const;

const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_TARGET_OFFSET = RING_CIRCUMFERENCE * (1 - 0.82);

const TONE_STYLES: Record<
  StepTone,
  {
    badgeActive: string;
    cardActive: string;
    chip: string;
    bar: string;
    pillActive: string;
  }
> = {
  accent: {
    badgeActive: 'border-[var(--cf-accent)] bg-[var(--cf-accent)] text-[var(--cf-accent-ink)]',
    cardActive: 'border-[var(--cf-accent)]/55 bg-[var(--cf-surface)] shadow-[var(--cf-shadow-float)]',
    chip: 'border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]',
    bar: 'bg-[var(--cf-accent)]',
    pillActive: 'border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]',
  },
  solar: {
    badgeActive: 'border-[var(--cf-solar)] bg-[var(--cf-solar)] text-white',
    cardActive: 'border-[var(--cf-solar)]/55 bg-[var(--cf-surface)] shadow-[var(--cf-shadow-float)]',
    chip: 'border-[var(--cf-solar)]/30 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]',
    bar: 'bg-[var(--cf-solar)]',
    pillActive: 'border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]',
  },
  emerald: {
    badgeActive: 'border-[var(--cf-emerald)] bg-[var(--cf-emerald)] text-white',
    cardActive:
      'border-[var(--cf-emerald)]/55 bg-[var(--cf-surface)] shadow-[var(--cf-shadow-float)]',
    chip: 'border-[var(--cf-emerald)]/30 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]',
    bar: 'bg-[var(--cf-emerald)]',
    pillActive:
      'border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]',
  },
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function getHeroSlotClasses(index: StepIndex): string {
  switch (index) {
    case 0:
      return 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)]';
    case 1:
      return 'border-dashed border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]';
    case 2:
      return 'border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]';
    case 3:
      return 'border-[var(--cf-emerald)] bg-[var(--cf-emerald-soft)]';
  }
}

function getLayerClasses(layerIndex: StepIndex, activeIndex: StepIndex): string {
  if (layerIndex === activeIndex) {
    return 'opacity-100 translate-y-0 scale-100 pointer-events-auto';
  }
  if (layerIndex < activeIndex) {
    return 'opacity-0 -translate-y-2.5 scale-[0.985] pointer-events-none';
  }
  return 'opacity-0 translate-y-2.5 scale-[0.985] pointer-events-none';
}

function ChapterDetailContent({
  index,
  isActive,
  focusable,
}: {
  index: StepIndex;
  isActive: boolean;
  focusable: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('landing.story');
  const demoSlug = locale === 'en' ? 'aura-dental-clinic' : 'clinica-aura';

  if (index === 0) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
            <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
              {t('occupancyToday')}
            </p>
            <p className="mt-1 font-display text-lg font-semibold tabular-nums text-[var(--cf-ink)]">
              92%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cf-border)]">
              <div
                className="cf-story-occupancy-fill h-full rounded-full bg-[var(--cf-accent)]"
                style={{ transform: `scaleX(${isActive ? 0.92 : 0.25})` }}
              />
            </div>
          </div>
          <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
            <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
              {t('waitlistCount')}
            </p>
            <p className="mt-1 font-display text-lg font-semibold tabular-nums text-[var(--cf-accent)]">
              {t('waitlistValue')}
            </p>
            <p className="mt-2 font-mono text-[10px] text-[var(--cf-ink-3)]">
              {t('matchingSlot')}
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">{t('reminderNote')}</p>
      </div>
    );
  }

  if (index === 1) {
    const delays = ['delay-0', 'delay-75', 'delay-150'] as const;
    return (
      <div className="space-y-2.5">
        {CANDIDATE_KEYS.map((key, idx) => (
          <div
            key={key}
            className={`cf-story-candidate flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
              delays[idx] ?? 'delay-0'
            } ${
              idx === 0
                ? 'border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]'
                : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]'
            } ${isActive ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-60'}`}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--cf-ink)]">
                #{idx + 1} · {t(`candidates.${key}.name`)}
              </p>
              <p className="truncate font-mono text-[10px] text-[var(--cf-ink-2)]">
                {t(`candidates.${key}.window`)} · {t(`candidates.${key}.channel`)}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[10px] font-semibold text-[var(--cf-ink)]">
              {t(`candidates.${key}.score`)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="space-y-3.5">
        <div className="flex items-center gap-4 rounded-xl border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] p-3.5">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                stroke="var(--cf-border-strong)"
                strokeWidth="4"
              />
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                stroke="var(--cf-solar)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={isActive ? RING_TARGET_OFFSET : RING_CIRCUMFERENCE}
                className="cf-story-ring-progress"
              />
            </svg>
            <span className="absolute font-mono text-xs font-bold tabular-nums text-[var(--cf-ink)]">
              14:48
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--cf-ink)]">{t('inviteQuote')}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--cf-ink-2)]">
              {t('inviteBody')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-2 text-xs text-[var(--cf-ink-2)]">
          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--cf-accent)]" />
          <span>{t('inviteFooter')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-3 rounded-xl border border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)] p-3.5">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--cf-emerald)]" />
        <div>
          <p className="text-xs font-semibold text-[var(--cf-ink)]">{t('recoveredTitle')}</p>
          <p className="font-mono text-[11px] text-[var(--cf-ink-2)]">{t('recoveredMeta')}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
        <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
          <p className="text-[10px] uppercase text-[var(--cf-ink-3)]">{t('stateLabel')}</p>
          <p className="mt-1 font-semibold text-[var(--cf-emerald)]">{t('stateConfirmed')}</p>
        </div>
        <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
          <p className="text-[10px] uppercase text-[var(--cf-ink-3)]">{t('lostHoursLabel')}</p>
          <p className="mt-1 font-semibold text-[var(--cf-ink)]">0.0 h</p>
        </div>
      </div>

      <Link
        href={{ pathname: '/book/[slug]', params: { slug: demoSlug } }}
        tabIndex={focusable ? undefined : -1}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--cf-ink)] px-4 py-2.5 text-xs font-medium text-[var(--cf-surface)] transition hover:opacity-90"
      >
        <span>{t('tryPublicBooking')}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function StickyRecoveryStory() {
  const locale = useLocale();
  const t = useTranslations('landing.story');
  const railRef = useRef<HTMLDivElement | null>(null);
  const railFillRef = useRef<HTMLDivElement | null>(null);
  const stageFillRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([null, null, null, null]);
  const stepProgressRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const activeIndexRef = useRef<StepIndex>(0);
  const [activeIndex, setActiveIndex] = useState<StepIndex>(0);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) {
      return;
    }

    const supportsCssTimeline =
      typeof CSS !== 'undefined' &&
      CSS.supports('animation-timeline', 'scroll()') &&
      CSS.supports('animation-range', '0% 100%');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const shouldRunFallback = !supportsCssTimeline && !reducedMotion.matches;

    let rafId = 0;

    const syncFromScroll = () => {
      rafId = 0;
      const viewportHeight = window.innerHeight || 900;
      const targetY = viewportHeight * 0.46;

      let closestIndex: StepIndex = activeIndexRef.current;
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const chapter of CHAPTER_META) {
        const element = stepRefs.current[chapter.index];
        if (!element) {
          continue;
        }
        const rect = element.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        const distance = Math.abs(midpoint - targetY);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = chapter.index;
        }

        if (shouldRunFallback) {
          const progressBar = stepProgressRefs.current[chapter.index];
          if (progressBar) {
            const coverRatio =
              (viewportHeight - rect.top) / Math.max(1, rect.height + viewportHeight);
            const normalized = clamp01((coverRatio - 0.24) / 0.48);
            progressBar.style.transform = `scaleX(${normalized})`;
          }
        }
      }

      if (closestIndex !== activeIndexRef.current) {
        activeIndexRef.current = closestIndex;
        setActiveIndex(closestIndex);
      }

      if (shouldRunFallback) {
        const railRect = rail.getBoundingClientRect();
        const coverRatio =
          (viewportHeight - railRect.top) / Math.max(1, railRect.height + viewportHeight);
        const normalized = clamp01((coverRatio - 0.2) / 0.6);

        if (railFillRef.current) {
          railFillRef.current.style.transform = `scaleY(${normalized})`;
        }
        if (stageFillRef.current) {
          stageFillRef.current.style.transform = `scaleX(${normalized})`;
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncFromScroll);
      }
    };

    syncFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const scrollToStep = (index: StepIndex) => {
    activeIndexRef.current = index;
    setActiveIndex(index);
    const target = stepRefs.current[index];
    if (!target) {
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const currentChapter = CHAPTER_META[activeIndex] ?? CHAPTER_META[0]!;
  const scopeStyle: CssVarStyle = { '--cf-active-step': activeIndex };
  const samplePrice = locale === 'en' ? '$110 USD' : '$65 USD';
  const prevPrice = locale === 'en' ? '$120 USD' : '$90 USD';

  return (
    <section
      id="como-funciona"
      style={scopeStyle}
      className="cf-story-scope relative scroll-mt-16 border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-12 max-w-3xl lg:mb-16">
          <span className="cf-kicker">{t('kicker')}</span>
          <h2 className="mt-3 font-display text-[clamp(1.95rem,3.8vw,3.2rem)] leading-[1.05] font-semibold tracking-[-0.034em] text-balance text-[var(--cf-ink)]">
            {t('title')}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-start lg:gap-12 xl:gap-16">
          <div ref={railRef} className="cf-story-rail relative min-w-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-6 bottom-6 left-[19px] hidden w-[2px] rounded-full bg-[var(--cf-border)] lg:block"
            >
              <div ref={railFillRef} className="cf-story-rail-fill h-full w-full rounded-full" />
            </div>

            <ol className="relative space-y-6 lg:space-y-8">
              {CHAPTER_META.map((chapter) => {
                const isActive = chapter.index === activeIndex;
                const isPast = chapter.index < activeIndex;
                const toneStyle = TONE_STYLES[chapter.tone];
                const stepFillStyle: CssVarStyle = {
                  '--cf-step-fill': isPast ? 1 : isActive ? 0.65 : 0,
                };

                return (
                  <li
                    key={chapter.code}
                    ref={(node) => {
                      stepRefs.current[chapter.index] = node;
                    }}
                    className={`cf-story-step cf-story-step-${chapter.index + 1} relative lg:flex lg:min-h-[38vh] lg:flex-col lg:justify-center lg:pl-14`}
                  >
                    <span
                      aria-hidden="true"
                      className={`hidden h-10 w-10 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold tabular-nums transition-colors duration-300 lg:absolute lg:top-1/2 lg:left-0 lg:flex lg:-translate-y-1/2 ${
                        isActive
                          ? toneStyle.badgeActive
                          : isPast
                            ? 'border-[var(--cf-ink)] bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                            : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface)] text-[var(--cf-ink-3)]'
                      }`}
                    >
                      {chapter.code}
                    </span>

                    <div
                      className={`overflow-hidden rounded-[20px] border transition-colors duration-300 ${
                        isActive
                          ? toneStyle.cardActive
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface)]/75 opacity-80 hover:opacity-100 lg:opacity-75'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => scrollToStep(chapter.index)}
                        aria-current={isActive ? 'step' : undefined}
                        className="block w-full cursor-pointer p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cf-accent)] sm:p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--cf-ink-3)]">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full border font-semibold tabular-nums lg:hidden ${
                                isActive
                                  ? toneStyle.badgeActive
                                  : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]'
                              }`}
                            >
                              {chapter.code}
                            </span>
                            <span className="tabular-nums font-medium text-[var(--cf-ink-2)]">
                              {chapter.timeLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t(`chapters.${chapter.index}.tabLabel`)}</span>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${toneStyle.chip}`}
                          >
                            {t(`chapters.${chapter.index}.statusBadge`)}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-lg leading-snug font-semibold tracking-[-0.02em] text-[var(--cf-ink)] sm:text-xl">
                          {t(`chapters.${chapter.index}.title`)}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                          {t(`chapters.${chapter.index}.caption`)}
                        </p>

                        <div
                          aria-hidden="true"
                          className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[var(--cf-border)]"
                        >
                          <div
                            ref={(node) => {
                              stepProgressRefs.current[chapter.index] = node;
                            }}
                            style={stepFillStyle}
                            className={`cf-story-step-progress cf-story-step-progress-${chapter.index + 1} h-full w-full rounded-full ${toneStyle.bar}`}
                          />
                        </div>
                      </button>

                      <div className="cf-story-mobile-reveal space-y-3 border-t border-[var(--cf-border)] bg-[var(--cf-surface-2)]/65 p-4 sm:p-5 lg:hidden">
                        <div
                          className={`flex overflow-hidden rounded-xl border-2 ${getHeroSlotClasses(chapter.index)}`}
                        >
                          <div className="flex-1 px-3.5 py-3">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                              16:00 – 16:45 · {samplePrice}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[var(--cf-ink)]">
                              {t(`chapters.${chapter.index}.agendaTitle`)}
                            </p>
                          </div>
                          <div className="cf-buffer-hatch flex w-20 items-center justify-center border-l border-dashed border-[var(--cf-border-strong)] font-mono text-[10px] font-medium text-[var(--cf-ink-2)]">
                            +15m
                          </div>
                        </div>

                        <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4">
                          <div className="mb-3 flex items-center justify-between border-b border-[var(--cf-border)] pb-2.5">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-ink)]">
                              <Sparkles className="h-3.5 w-3.5 text-[var(--cf-solar)]" />
                              {t(`chapters.${chapter.index}.panelTitle`)}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--cf-ink-3)]">
                              {t('stepProgressLabel', { code: chapter.code })}
                            </span>
                          </div>
                          <ChapterDetailContent index={chapter.index} isActive focusable />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="hidden min-w-0 lg:sticky lg:top-24 lg:block">
            <div className="mb-5">
              <div
                className="grid grid-cols-4 gap-2"
                role="tablist"
                aria-label={t('stepsAria')}
              >
                {CHAPTER_META.map((chapter) => {
                  const isSelected = chapter.index === activeIndex;
                  const toneStyle = TONE_STYLES[chapter.tone];
                  return (
                    <button
                      key={chapter.code}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => scrollToStep(chapter.index)}
                      className={`rounded-full border px-2.5 py-2 font-mono text-[11px] tabular-nums transition-colors ${
                        isSelected
                          ? toneStyle.pillActive
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                      }`}
                    >
                      {chapter.code} · {chapter.timeLabel}
                    </button>
                  );
                })}
              </div>

              <div
                aria-hidden="true"
                className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cf-border)]"
              >
                <div
                  ref={stageFillRef}
                  className="cf-story-stage-fill h-full w-full rounded-full"
                />
              </div>
            </div>

            <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    {t('afternoonHeader')}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--cf-ink)]">
                    {t('afternoonSubtitle')}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-300 ${TONE_STYLES[currentChapter.tone].chip}`}
                >
                  <CalendarCheck2 className="h-3 w-3" />
                  {t(`chapters.${currentChapter.index}.statusBadge`)}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div className="grid grid-cols-[56px_minmax(0,1fr)] items-stretch gap-3">
                  <span className="pt-3 font-mono text-xs tabular-nums text-[var(--cf-ink-3)]">
                    14:30
                  </span>
                  <div className="flex overflow-hidden rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]">
                    <div className="flex-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--cf-ink)]">
                          {t('previousAppointment')}
                        </p>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--cf-ink-2)]">
                          {prevPrice}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--cf-ink-3)]">
                        {t('previousAppointmentMeta')}
                      </p>
                    </div>
                    <div className="cf-buffer-hatch flex w-24 items-center justify-center border-l border-dashed border-[var(--cf-border-strong)] font-mono text-[10px] text-[var(--cf-ink-3)]">
                      {t('prepBuffer')}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-[56px_minmax(0,1fr)] items-stretch gap-3">
                  <span className="pt-3 font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                    16:00
                  </span>
                  <div
                    className={`flex overflow-hidden rounded-xl border-2 transition-colors duration-300 ${getHeroSlotClasses(activeIndex)}`}
                  >
                    <div className="flex-1 px-4 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--cf-ink)]">
                          {t(`chapters.${currentChapter.index}.agendaTitle`)}
                        </span>
                        <span className="rounded-full border border-current/20 bg-[var(--cf-surface)]/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--cf-ink)]">
                          {t(`chapters.${currentChapter.index}.statusBadge`)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-[var(--cf-ink-2)]">
                        <span>{t('serviceWindowLabel')}</span>
                        <span>{samplePrice}</span>
                      </div>
                    </div>

                    <div className="cf-buffer-hatch flex w-24 items-center justify-center border-l border-dashed border-[var(--cf-border-strong)] font-mono text-[10px] font-medium text-[var(--cf-ink-2)]">
                      {t('prepBuffer')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 px-4 py-3 text-xs text-[var(--cf-ink-2)]">
                {t(`chapters.${currentChapter.index}.agendaFootnote`)}
              </div>
            </div>

            <div className="cf-float-card relative z-10 mx-3 -mt-3 rounded-[20px] border border-[var(--cf-border-strong)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--cf-solar)]" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-ink)]">
                    {t(`chapters.${currentChapter.index}.panelTitle`)}
                  </span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[var(--cf-ink-3)]">
                  {t('stepProgressLabel', { code: currentChapter.code })}
                </span>
              </div>

              <div className="mt-4 grid">
                {CHAPTER_META.map((chapter) => {
                  const isActive = chapter.index === activeIndex;
                  return (
                    <div
                      key={chapter.code}
                      aria-hidden={!isActive}
                      className={`cf-story-layer [grid-area:1/1] ${getLayerClasses(chapter.index, activeIndex)}`}
                    >
                      <ChapterDetailContent
                        index={chapter.index}
                        isActive={isActive}
                        focusable={isActive}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--cf-border)] pt-3 font-mono text-[10px] text-[var(--cf-ink-3)]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {t('configurableWindow')}
                </span>
                <span>{t('automated247')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
