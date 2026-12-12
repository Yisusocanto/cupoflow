'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, TrendingUp } from 'lucide-react';

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function RevenueCalculator() {
  const [avgTicketUsd, setAvgTicketUsd] = useState(75);
  const [weeklyCancels, setWeeklyCancels] = useState(6);
  const [recoveryRatePct, setRecoveryRatePct] = useState(70);

  const monthlyAtRisk = weeklyCancels * 4.33 * avgTicketUsd;
  const monthlyRecovered = monthlyAtRisk * (recoveryRatePct / 100);
  const yearlyRecovered = monthlyRecovered * 12;
  const recoveredHoursMonth = Math.round(weeklyCancels * 4.33 * (recoveryRatePct / 100));

  return (
    <section
      id="calculadora"
      className="relative border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="cf-kicker">Calculadora de impacto</span>
          <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
            ¿Cuánto dinero se te escapa hoy en huecos vacíos?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
            Ajusta los números de tu negocio para estimar cuánto recuperas cada mes activando tu
            lista de espera automática.
          </p>
        </div>

        <div className="cf-plate overflow-hidden rounded-[22px] border border-[var(--cf-border)]">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-6 p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-ticket" className="font-medium text-[var(--cf-ink)]">
                    Valor promedio por cita
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[var(--cf-ink)]">
                    ${avgTicketUsd} USD
                  </span>
                </div>
                <input
                  id="calc-ticket"
                  type="range"
                  min={20}
                  max={250}
                  step={5}
                  value={avgTicketUsd}
                  onChange={(event) => setAvgTicketUsd(Number(event.target.value))}
                  className="mt-2.5 w-full cursor-pointer"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                  <span>$20 USD</span>
                  <span>$250 USD</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-cancels" className="font-medium text-[var(--cf-ink)]">
                    Cancelaciones o ausencias por semana
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[var(--cf-ink)]">
                    {weeklyCancels} citas / semana
                  </span>
                </div>
                <input
                  id="calc-cancels"
                  type="range"
                  min={1}
                  max={25}
                  step={1}
                  value={weeklyCancels}
                  onChange={(event) => setWeeklyCancels(Number(event.target.value))}
                  className="mt-2.5 w-full cursor-pointer"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                  <span>1 / sem</span>
                  <span>25 / sem</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-rate" className="font-medium text-[var(--cf-ink)]">
                    Cupos que cubre la lista de espera
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[var(--cf-emerald)]">
                    {recoveryRatePct}%
                  </span>
                </div>
                <input
                  id="calc-rate"
                  type="range"
                  min={50}
                  max={85}
                  step={5}
                  value={recoveryRatePct}
                  onChange={(event) => setRecoveryRatePct(Number(event.target.value))}
                  className="mt-2.5 w-full cursor-pointer"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--cf-ink-3)]">
                  <span>50% conservador</span>
                  <span>85% alta demanda</span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/80 p-4 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                Incluso recuperando solo el {recoveryRatePct}% de las cancelaciones tardías, cada
                hora rescatada cubre tu operación y evita tener especialistas sin facturar.
              </div>
            </div>

            <div className="flex flex-col justify-between border-t border-[var(--cf-border)] bg-[var(--cf-surface-2)]/65 p-6 sm:p-8 lg:border-t-0 lg:border-l">
              <div className="space-y-6">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    Ingresos hoy en riesgo por mes
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[var(--cf-solar)] tabular-nums">
                    {formatUsd(monthlyAtRisk)} USD
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-emerald)]">
                      Recuperación estimada mensual
                    </span>
                    <TrendingUp className="h-4 w-4 text-[var(--cf-emerald)]" />
                  </div>
                  <p className="mt-2 font-display text-[clamp(2.2rem,4vw,3.3rem)] leading-none font-bold tracking-tight text-[var(--cf-ink)] tabular-nums">
                    +{formatUsd(monthlyRecovered)}
                    <span className="ml-1.5 font-mono text-sm font-medium text-[var(--cf-ink-2)]">
                      USD / mes
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                      Proyección anual
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      +{formatUsd(yearlyRecovered)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-4">
                    <p className="font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                      Citas rescatadas / mes
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-[var(--cf-ink)]">
                      ~{recoveredHoursMonth} turnos
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-2">
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 py-3 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
                >
                  <span>Empezar gratis con mi negocio</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
