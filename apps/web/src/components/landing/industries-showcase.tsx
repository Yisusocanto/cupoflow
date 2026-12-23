'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, CalendarRange, Clock, ShieldCheck } from 'lucide-react';

interface IndustryProfile {
  id: string;
  label: string;
  headline: string;
  summary: string;
  guideHref: string;
  guideLabel: string;
  secondaryGuideHref?: string;
  secondaryGuideLabel?: string;
  services: Array<{
    name: string;
    duration: string;
    prep: string;
    price: string;
  }>;
}

const INDUSTRIES: IndustryProfile[] = [
  {
    id: 'clinic',
    label: 'Odontología y Estética',
    headline: 'Esterilización entre pacientes y turnos de alto valor cubiertos',
    summary:
      'Modela tiempos de preparación entre limpiezas o procedimientos estéticos y llena cancelaciones de último momento con pacientes en espera.',
    guideHref: '/para/clinicas-dentales',
    guideLabel: 'Ver guía para clínicas dentales',
    secondaryGuideHref: '/para/centros-esteticos',
    secondaryGuideLabel: 'Centros estéticos',
    services: [
      { name: 'Limpieza Dental Profunda', duration: '45 min', prep: '+15 min est.', price: '$65' },
      { name: 'Blanqueamiento LED', duration: '60 min', prep: '+15 min prep.', price: '$180' },
      { name: 'Hidratación Facial Clínica', duration: '50 min', prep: '+15 min cab.', price: '$120' },
    ],
  },
  {
    id: 'barber',
    label: 'Barberías y Salones',
    headline: 'Sillones siempre ocupados en horas pico y fines de semana',
    summary:
      'Cuando alguien falla un viernes en la tarde, la lista de espera avisa al instante a tus clientes frecuentes sin saturar tu WhatsApp.',
    guideHref: '/para/barberias',
    guideLabel: 'Ver guía para barberías y salones',
    services: [
      { name: 'Corte + Ritual de Barba', duration: '45 min', prep: '+10 min orden', price: '$25' },
      { name: 'Colorimetría y Balayage', duration: '120 min', prep: '+20 min lav.', price: '$110' },
      { name: 'Diseño y Perfilado', duration: '30 min', prep: '+5 min prep.', price: '$18' },
    ],
  },
  {
    id: 'physio',
    label: 'Fisioterapia y Consultorios',
    headline: 'Seguimiento de asistencia y cero sesiones perdidas por olvido',
    summary:
      'Recordatorios 24 horas y 3 horas antes con confirmación en un toque e historial de puntualidad para priorizar pacientes comprometidos.',
    guideHref: '/para/fisioterapia',
    guideLabel: 'Ver guía para fisioterapia',
    services: [
      { name: 'Evaluación Biomecánica', duration: '50 min', prep: '+10 min cam.', price: '$55' },
      { name: 'Sesión Rehabilitación', duration: '45 min', prep: '+15 min eq.', price: '$45' },
      { name: 'Terapia Manual Profunda', duration: '60 min', prep: '+10 min prep.', price: '$60' },
    ],
  },
  {
    id: 'studio',
    label: 'Estudios de Bienestar',
    headline: 'Cabinas y sesiones privadas optimizadas durante todo el día',
    summary:
      'Publica tu enlace de reservas en Instagram y deja que cada cliente elija horario, especialista o se apunte si el día está lleno.',
    guideHref: '/para/centros-esteticos',
    guideLabel: 'Ver guía para estudios y estética',
    services: [
      { name: 'Sesión Privada Pilates', duration: '55 min', prep: '+10 min mat.', price: '$40' },
      { name: 'Masaje Descontracturante', duration: '60 min', prep: '+15 min cab.', price: '$70' },
      { name: 'Drenaje Linfático', duration: '50 min', prep: '+15 min cab.', price: '$65' },
    ],
  },
];

export function IndustriesShowcase() {
  const [selectedId, setSelectedId] = useState<string>(INDUSTRIES[0]!.id);
  const current = INDUSTRIES.find((item) => item.id === selectedId) ?? INDUSTRIES[0]!;

  return (
    <section
      id="sectores"
      className="relative border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl space-y-12 px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="cf-kicker">Para negocios que venden tiempo</span>
            <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
              Configurado para tu ritmo de atención, no al revés.
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Rubros compatibles">
            {INDUSTRIES.map((industry) => {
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
                  {industry.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.15fr] lg:items-center">
            <div className="space-y-4">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--cf-accent)]">
                {current.label}
              </span>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                {current.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                {current.summary}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={current.guideHref}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] transition hover:underline"
                >
                  <span>{current.guideLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {current.secondaryGuideHref && current.secondaryGuideLabel ? (
                  <Link
                    href={current.secondaryGuideHref}
                    className="font-mono text-xs text-[var(--cf-ink-2)] underline decoration-[var(--cf-border-strong)] underline-offset-4 transition hover:text-[var(--cf-ink)]"
                  >
                    {current.secondaryGuideLabel}
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="space-y-2.5">
              {current.services.map((service) => (
                <div
                  key={service.name}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/75 px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--cf-ink)]">{service.name}</p>
                    <p className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[var(--cf-ink-3)]">
                      <Clock className="h-3 w-3" />
                      <span>
                        {service.duration} atención · {service.prep}
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--cf-ink)] tabular-nums">
                    {service.price} USD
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
              Reservas online sin contraseñas
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              Comparte tu enlace directo en Instagram o WhatsApp. Tus clientes eligen servicio,
              especialista y hora en 30 segundos, sin descargar aplicaciones.
            </p>
          </article>

          <article className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cf-border)] bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[var(--cf-ink)]">
              Recordatorios y score anti-ausencias
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              Confirmación en dos pasos 24h y 3h antes. CupoFlow puntúa la confiabilidad de cada
              cliente para detectar inasistencias repetidas a tiempo.
            </p>
          </article>

          <article className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cf-border)] bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[var(--cf-ink)]">
              Métricas claras de dinero recuperado
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              Visualiza tu tasa de ocupación por especialista, las horas perdidas y exactamente
              cuánto dinero rescató la lista de espera este mes.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
