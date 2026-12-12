'use client';

import { useEffect, useRef, useState } from 'react';

const MANIFESTO_TEXT =
  'Las agendas digitales tradicionales solo anotan citas y esperan. Cuando alguien cancela dos horas antes, el consultorio queda vacío y el ingreso se pierde para siempre. CupoFlow actúa al instante: contacta a los clientes que querían ese horario, les reserva el espacio durante quince minutos y recupera el turno antes de que se pierda.';

const WORDS = MANIFESTO_TEXT.split(' ');

export function ScrollManifesto() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0.25);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      setProgress(1);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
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

    updateProgress();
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
        <span className="cf-kicker mb-6">De agenda pasiva a motor de ingresos</span>
        <p className="font-display text-[clamp(1.65rem,3.4vw,2.85rem)] leading-[1.18] font-medium tracking-[-0.03em] text-pretty text-[var(--cf-ink)]">
          {WORDS.map((word, index) => {
            const wordThreshold = index / WORDS.length;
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
