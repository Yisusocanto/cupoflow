'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

export function ScrollManifesto() {
  const t = useTranslations('landing.manifesto');
  const words = t('text').split(' ');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0.25);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      if (reducedMotion.matches) {
        setProgress(1);
        return;
      }
      const rect = container.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 900;
      const startTrigger = viewportHeight * 0.88;
      const endTrigger = viewportHeight * 0.25;
      const totalSpan = rect.height + (startTrigger - endTrigger);
      const raw = (startTrigger - rect.top) / Math.max(1, totalSpan);
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress(clamped);
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative border-t border-dashed border-[var(--cf-border-strong)] py-24 sm:py-36"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <span className="cf-kicker mb-6">{t('kicker')}</span>
        <p className="font-display text-[clamp(1.65rem,3.4vw,2.85rem)] leading-[1.18] font-medium tracking-[-0.03em] text-pretty text-[var(--cf-ink)]">
          {words.map((word, index) => {
            const wordThreshold = index / words.length;
            const revealAmount = Math.max(
              0.2,
              Math.min(1, 0.2 + ((progress - wordThreshold * 0.85) / 0.16) * 0.8),
            );
            return (
              <span
                key={`${index}-${word}`}
                style={{ opacity: revealAmount }}
                className="transition-opacity duration-150 will-change-[opacity]"
              >
                {word}{' '}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
