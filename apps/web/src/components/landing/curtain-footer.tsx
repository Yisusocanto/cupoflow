import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { COMPARISON_PAGES, VERTICAL_PAGES } from '@/lib/seo-pages';

export function CurtainFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[var(--cf-border)] bg-[var(--cf-well)] pt-16 sm:pt-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="cf-plate mb-16 flex flex-col justify-between gap-6 rounded-[24px] border border-[var(--cf-border)] p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="cf-kicker">Empieza hoy mismo</span>
            <h2 className="mt-3 font-display text-[clamp(1.75rem,3.2vw,2.65rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              Deja de perder ingresos por turnos cancelados a última hora.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--cf-ink-2)]">
              Crea el espacio de tu negocio en un minuto o recorre el demo completo de Clínica Aura.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>Crear cuenta</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>Explorar demo</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-10 pb-14 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <BrandMark subtitle="Agenda & Recuperación de Turnos" />
            <p className="max-w-sm text-sm leading-relaxed text-[var(--cf-ink-2)]">
              Software de reservas online, control de especialistas y lista de espera inteligente
              para clínicas, barberías y estudios profesionales.
            </p>
            <div className="inline-block rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] p-3.5 font-mono text-xs text-[var(--cf-ink-2)] shadow-[var(--cf-shadow-rest)]">
              <p className="text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Acceso rápido demo · Clínica Aura
              </p>
              <p className="mt-1 text-[var(--cf-ink)]">owner@clinica-aura.test</p>
              <p className="text-[var(--cf-ink-2)]">AuraDemo2026!</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Explorar producto
            </p>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="#como-funciona"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Cómo funciona la recuperación
                </a>
              </li>
              <li>
                <Link
                  href="/calculadora-cancelaciones"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Calculadora de cancelaciones
                </Link>
              </li>
              <li>
                <a
                  href="#sectores"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Sectores compatibles
                </a>
              </li>
              <li>
                <a
                  href="#preguntas"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Preguntas frecuentes
                </a>
              </li>
              <li>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Centro de demo interactivo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/book/clinica-aura"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Reserva pública (Clínica Aura)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Acceso al sistema
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Registrar nuevo negocio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Iniciar sesión en panel</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Agenda operativa</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/analytics"
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Reporte de ingresos recuperados</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Legal y soporte
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/terminos"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Términos de servicio
                </Link>
              </li>
              <li>
                <Link
                  href="/privacidad"
                  className="text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  Política de privacidad
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-1.5 text-[var(--cf-ink)] transition hover:text-[var(--cf-accent)]"
                >
                  <span>Soporte</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="grid gap-6 border-t border-dashed border-[var(--cf-border)] py-6 text-xs sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Por sector
            </span>
            {VERTICAL_PAGES.map((vertical) => (
              <Link
                key={vertical.slug}
                href={`/para/${vertical.slug}`}
                className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-accent)]"
              >
                {vertical.shortLabel}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
              Comparativas
            </span>
            {COMPARISON_PAGES.map((comparison) => (
              <Link
                key={comparison.slug}
                href={`/comparar/${comparison.slug}`}
                className="text-[var(--cf-ink-2)] transition hover:text-[var(--cf-accent)]"
              >
                {comparison.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cf-border)] py-5 font-mono text-[11px] text-[var(--cf-ink-3)]">
          <span>CupoFlow · Beta Pública · GNU AGPL-3.0</span>
          <span>America/Caracas · USD</span>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden pt-2 text-center"
        >
          <p className="translate-y-[24%] font-display text-[clamp(4.4rem,16vw,13.5rem)] leading-[0.8] font-bold tracking-[-0.05em] text-[var(--cf-ink)]/10">
            CupoFlow
          </p>
        </div>
      </div>
    </footer>
  );
}
