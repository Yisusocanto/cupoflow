'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface StoryChapter {
  index: number;
  code: string;
  tabLabel: string;
  title: string;
  caption: string;
}

const CHAPTERS: StoryChapter[] = [
  {
    index: 0,
    code: '01',
    tabLabel: 'Agenda ordenada',
    title: 'Cada especialista trabaja con sus horarios y pausas reales.',
    caption:
      'Tu cliente ve que su limpieza dura 45 minutos, mientras tu equipo tiene 15 minutos automáticos entre citas para desinfectar y preparar la consulta.',
  },
  {
    index: 1,
    code: '02',
    tabLabel: 'Cancelación',
    title: 'Al cancelar a última hora, CupoFlow busca quién quiere ese cupo.',
    caption:
      'En lugar de revisar chats o llamar uno por uno, el sistema identifica al instante qué pacientes de la lista de espera coinciden con el horario y el servicio.',
  },
  {
    index: 2,
    code: '03',
    tabLabel: 'Invitación 15m',
    title: 'El primer candidato recibe un pase exclusivo por 15 minutos.',
    caption:
      'Mientras corre el reloj, ese espacio queda apartado solo para esa persona. Si no responde o rechaza la invitación, el sistema pasa automáticamente al siguiente.',
  },
  {
    index: 3,
    code: '04',
    tabLabel: 'Turno recuperado',
    title: 'Un toque confirma la cita y rescata el ingreso del día.',
    caption:
      'Sin intervención manual de recepción: el paciente entra directo a tu agenda confirmada y tus métricas registran el monto recuperado.',
  },
];

const CANDIDATES = [
  {
    name: 'Mariana Mendoza',
    score: '100 pts · Muy puntual',
    window: 'Disponible 14:00–18:00',
    channel: 'Telegram + Correo',
  },
  {
    name: 'Carlos Briceño',
    score: '95 pts · Puntual',
    window: 'Disponible 15:00–18:00',
    channel: 'Telegram',
  },
  {
    name: 'Daniela León',
    score: '90 pts · Puntual',
    window: 'Disponible 15:30–17:30',
    channel: 'Correo',
  },
];

export function StickyRecoveryStory() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualLocked, setManualLocked] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || manualLocked) {
      return;
    }

    let rafId = 0;

    const syncFromScroll = () => {
      rafId = 0;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      if (rect.top > 120) {
        setActiveIndex(0);
        return;
      }
      const ratio = Math.max(0, Math.min(0.999, (-rect.top + 120) / scrollable));
      const nextStep = Math.min(3, Math.floor(ratio * 4));
      setActiveIndex(nextStep);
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
  }, [manualLocked]);

  const currentChapter = CHAPTERS[activeIndex] ?? CHAPTERS[0]!;
  const ringCircumference = 2 * Math.PI * 26;
  const ringDashOffset = ringCircumference * (1 - 0.82);

  return (
    <section
      id="como-funciona"
      className="relative border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div ref={trackRef} className="mx-auto max-w-7xl px-5 sm:px-8 lg:min-h-[290vh]">
        <div className="lg:sticky lg:top-24">
          <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="cf-kicker">Cómo funciona paso a paso</span>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3.1rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
                {currentChapter.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                {currentChapter.caption}
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Pasos de recuperación automática"
            >
              {CHAPTERS.map((chapter) => {
                const isSelected = chapter.index === activeIndex;
                return (
                  <button
                    key={chapter.code}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setManualLocked(true);
                      setActiveIndex(chapter.index);
                    }}
                    className={`rounded-full px-3.5 py-2 font-mono text-[11px] ${
                      isSelected
                        ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                        : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                    }`}
                  >
                    {chapter.code} · {chapter.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.82fr)] lg:gap-0">
            <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-5 sm:p-7 lg:pr-16">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    AGENDA DE TARDE · DRA. SOFÍA MORALES
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--cf-ink)]">
                    Clínica Aura · Turnos 14:00 – 18:00
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[11px] text-[var(--cf-ink-2)]">
                  <CalendarCheck2 className="h-3 w-3 text-[var(--cf-accent)]" />
                  Control en tiempo real
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div className="grid grid-cols-[64px_minmax(0,1fr)] items-stretch gap-3">
                  <span className="pt-3 font-mono text-xs tabular-nums text-[var(--cf-ink-3)]">
                    14:30
                  </span>
                  <div className="flex overflow-hidden rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]">
                    <div className="flex-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--cf-ink)]">
                          Diseño de Sonrisa · Valeria Quintero
                        </p>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--cf-ink-2)]">
                          $90 USD
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--cf-ink-3)]">
                        14:30 – 15:15 · Confirmada
                      </p>
                    </div>
                    <div className="cf-buffer-hatch flex w-24 items-center justify-center border-l border-dashed border-[var(--cf-border-strong)] font-mono text-[10px] text-[var(--cf-ink-3)]">
                      +15m prep.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-[64px_minmax(0,1fr)] items-stretch gap-3">
                  <span className="pt-3 font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                    16:00
                  </span>
                  <div
                    className={`flex overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                      activeIndex === 0
                        ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)]'
                        : activeIndex === 1
                          ? 'border-dashed border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]'
                          : activeIndex === 2
                            ? 'border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]'
                            : 'border-[var(--cf-emerald)] bg-[var(--cf-emerald-soft)]'
                    }`}
                  >
                    <div className="flex-1 px-4 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--cf-ink)]">
                          {activeIndex === 0 && 'Limpieza Dental · Luis Herrera'}
                          {activeIndex === 1 && 'Espacio liberado · Limpieza Dental'}
                          {activeIndex === 2 && 'Reservado para Mariana M. (15 min)'}
                          {activeIndex === 3 && 'Limpieza Dental · Mariana Mendoza'}
                        </span>
                        <span className="rounded-full border border-current/20 bg-[var(--cf-surface)]/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
                          {activeIndex === 0 && 'Confirmada'}
                          {activeIndex === 1 && 'Buscando reemplazo'}
                          {activeIndex === 2 && 'Esperando respuesta'}
                          {activeIndex === 3 && 'Recuperado +$65'}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                        <span>16:00 – 16:45 (atención al cliente)</span>
                        <span>$65 USD</span>
                      </div>
                    </div>

                    <div className="cf-buffer-hatch flex w-24 items-center justify-center border-l border-dashed border-[var(--cf-border-strong)] font-mono text-[10px] font-medium text-[var(--cf-ink-2)]">
                      +15m prep.
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 px-4 py-3 text-xs text-[var(--cf-ink-2)]">
                <span>
                  {activeIndex === 0 &&
                    'Horarios protegidos sin cruces ni doble reserva entre pacientes.'}
                  {activeIndex === 1 &&
                    'CupoFlow detecta la cancelación de las 13:42 y prioriza a los clientes compatibles.'}
                  {activeIndex === 2 &&
                    'Nadie más puede tomar las 16:00 mientras corre la ventana exclusiva de 15 minutos.'}
                  {activeIndex === 3 &&
                    'Cita asignada y confirmada automáticamente; 0 minutos muertos en consulta.'}
                </span>
                {manualLocked ? (
                  <button
                    type="button"
                    onClick={() => setManualLocked(false)}
                    className="font-mono text-[11px] underline decoration-[var(--cf-border-strong)] underline-offset-4 hover:text-[var(--cf-ink)]"
                  >
                    Seguir con el scroll
                  </button>
                ) : null}
              </div>
            </div>

            <div className="cf-float-card relative z-10 rounded-[20px] border border-[var(--cf-border-strong)] p-5 sm:p-6 lg:-ml-10">
              <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--cf-solar)]" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-ink)]">
                    {activeIndex === 0 && 'Resumen de la consulta'}
                    {activeIndex === 1 && 'Clientes compatibles'}
                    {activeIndex === 2 && 'Mensaje enviado al cliente'}
                    {activeIndex === 3 && 'Ingreso rescatado'}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                  Paso {currentChapter.code}/04
                </span>
              </div>

              {activeIndex === 0 ? (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
                      <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                        Ocupación hoy
                      </p>
                      <p className="mt-1 font-display text-lg font-semibold text-[var(--cf-ink)]">
                        92%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
                      <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                        En lista de espera
                      </p>
                      <p className="mt-1 font-display text-lg font-semibold text-[var(--cf-accent)]">
                        3 clientes
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">
                    Cada cita incluye recordatorios automáticos 24h y 3h antes para evitar ausencias
                    por olvido.
                  </p>
                </div>
              ) : null}

              {activeIndex === 1 ? (
                <div className="mt-4 space-y-2.5">
                  {CANDIDATES.map((candidate, idx) => (
                    <div
                      key={candidate.name}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                        idx === 0
                          ? 'border-[var(--cf-solar)] bg-[var(--cf-solar-soft)]'
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-[var(--cf-ink)]">
                          #{idx + 1} · {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--cf-ink-2)]">
                          {candidate.window} · {candidate.channel}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-[var(--cf-ink)]">
                        {candidate.score}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {activeIndex === 2 ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-4 rounded-xl border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] p-3.5">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="var(--cf-border-strong)"
                          strokeWidth="4"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="var(--cf-solar)"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringDashOffset}
                        />
                      </svg>
                      <span className="absolute font-mono text-xs font-bold tabular-nums text-[var(--cf-ink)]">
                        14:48
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--cf-ink)]">
                        &ldquo;Se liberó un cupo hoy a las 4:00 PM&rdquo;
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--cf-ink-2)]">
                        Dra. Sofía Morales · Limpieza Dental ($65 USD). Tienes 15 min para
                        confirmarlo.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-2 text-xs text-[var(--cf-ink-2)]">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--cf-accent)]" />
                    <span>Enviado por Telegram y correo con botón directo de confirmación.</span>
                  </div>
                </div>
              ) : null}

              {activeIndex === 3 ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)] p-3.5">
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--cf-emerald)]" />
                    <div>
                      <p className="text-xs font-semibold text-[var(--cf-ink)]">
                        Mariana Mendoza confirmó su cita
                      </p>
                      <p className="font-mono text-[11px] text-[var(--cf-ink-2)]">
                        Aceptó en 3m 24s · +$65 USD recuperados
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                    <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
                      <p className="text-[10px] uppercase text-[var(--cf-ink-3)]">Estado</p>
                      <p className="mt-1 font-semibold text-[var(--cf-emerald)]">Confirmada</p>
                    </div>
                    <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3">
                      <p className="text-[10px] uppercase text-[var(--cf-ink-3)]">Horas perdidas</p>
                      <p className="mt-1 font-semibold text-[var(--cf-ink)]">0.0 h</p>
                    </div>
                  </div>

                  <Link
                    href="/book/clinica-aura"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--cf-ink)] px-4 py-2.5 text-xs font-medium text-[var(--cf-surface)] transition hover:opacity-90"
                  >
                    <span>Probar la agenda pública real</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : null}

              <div className="mt-4 flex items-center justify-between border-t border-[var(--cf-border)] pt-3 font-mono text-[10px] text-[var(--cf-ink-3)]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Ventana de respuesta configurable
                </span>
                <span>Automático 24/7</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
