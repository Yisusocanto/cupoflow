import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { MarketingPageShell } from '@/components/marketing/marketing-page-shell';
import { ShareableCalculator } from '@/components/marketing/shareable-calculator';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';
import {
  VERTICAL_PAGES,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  type SeoFaqItem,
} from '@/lib/seo-pages';

const PAGE_URL = `${SITE_URL}/calculadora-cancelaciones`;
const PAGE_TITLE = 'Calculadora de pérdidas por cancelaciones de citas';
const PAGE_DESCRIPTION =
  'Calcula gratis cuánto dinero pierde tu clínica, barbería o estudio por cancelaciones de última hora y ausencias. Comparte el enlace exacto de tu simulación en USD.';

const CALCULATOR_FAQS: readonly SeoFaqItem[] = [
  {
    question: '¿Qué fórmula usa la calculadora para estimar el ingreso mensual en riesgo?',
    answer:
      'Multiplica las cancelaciones o ausencias semanales por 4.33 semanas promedio al mes y por el valor promedio de tu cita en USD. Luego aplica el porcentaje de recuperación elegido para estimar cuánto vuelve a facturación mensual y anual.',
  },
  {
    question: '¿Qué porcentaje de recuperación es realista usar para empezar?',
    answer:
      'Para negocios que recién activan su lista de espera, 50% sirve como escenario conservador. Negocios con alta demanda en horas pico o fines de semana suelen probar escenarios entre 70% y 85%. La cifra real depende del tamaño de tu lista de espera y la anticipación de la cancelación.',
  },
  {
    question: '¿Puedo guardar o enviar este cálculo a mi socio?',
    answer:
      'Sí. El botón "Copiar enlace de este cálculo" genera una URL con el rubro, ticket promedio, cancelaciones semanales y tasa de recuperación exactos para abrir la misma simulación en cualquier navegador.',
  },
  {
    question: '¿El costo real de un hueco vacío es solo el precio de la cita?',
    answer:
      'No. Además del ingreso no percibido, sigues pagando alquiler, servicios básicos, equipamiento y honorarios o disponibilidad del equipo. Esta herramienta calcula únicamente el ingreso directo de la cita para mantener la estimación prudente.',
  },
];

const RECOVERY_LEVERS = [
  {
    title: '1. Confirmación automática antes de que sea tarde',
    detail:
      'Enviar avisos 24 horas y 3 horas antes permite que quien no puede asistir libere el espacio con margen suficiente para ofrecerlo a otra persona.',
  },
  {
    title: '2. Inscripción a lista de espera cuando el día está lleno',
    detail:
      'Cada persona que no encontró turno en tu enlace público es demanda real lista para cubrir cancelaciones de la misma semana.',
  },
  {
    title: '3. Bloqueo exclusivo de 15 minutos por candidato',
    detail:
      'En lugar de escribir a diez contactos a la vez y generar confusión, ofrece el hueco uno por uno con expiración automática para evitar cruces.',
  },
  {
    title: '4. Seguimiento de puntualidad por cliente',
    detail:
      'Registrar quién completa, cancela tarde o no asiste ayuda a priorizar horarios de mayor demanda para clientes cumplidos.',
  },
] as const;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: `${PAGE_TITLE} | CupoFlow`,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: 'CupoFlow',
    locale: 'es_ES',
    type: 'website',
  },
};

export default function CancellationCalculatorPage() {
  const webAppJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: PAGE_TITLE,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: PAGE_URL,
    inLanguage: 'es',
    description: PAGE_DESCRIPTION,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Inicio', url: SITE_URL },
    { name: 'Calculadora de cancelaciones', url: PAGE_URL },
  ]);

  const faqJsonLd = buildFaqPageJsonLd(CALCULATOR_FAQS);

  return (
    <MarketingPageShell
      breadcrumbs={[
        { label: 'Inicio', href: '/' },
        { label: 'Calculadora de cancelaciones' },
      ]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <section className="mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-20">
        <div className="mb-10 max-w-3xl space-y-4">
          <span className="cf-kicker">Herramienta gratuita · Simulador en USD</span>
          <h1 className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.036em] text-balance text-[var(--cf-ink)]">
            Calculadora de pérdidas por cancelaciones e inasistencias
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty">
            Estima cuánto dinero se escapa cada mes en huecos vacíos y cuánto podrías rescatar con
            una lista de espera automática. Ajusta los valores o carga un ejemplo de tu sector.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-[420px] animate-pulse rounded-[22px] border border-[var(--cf-border)] bg-[var(--cf-surface)]" />
          }
        >
          <ShareableCalculator />
        </Suspense>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-4">
              <span className="cf-kicker">Cómo leer este número</span>
              <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
                Cómo se calcula el costo real de un hueco vacío
              </h2>
              <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                El ticket promedio de la cita refleja solo la pérdida visible. En clínicas, estudios
                y barberías cada hora sin atender suma tres costos simultáneos: el ingreso que dejó
                de entrar, el costo fijo del espacio y el tiempo administrativo gastado buscando un
                reemplazo por chat.
              </p>
              <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
                Por eso una sola hora rescatada al mes suele justificar ordenar las confirmaciones y
                automatizar la lista de espera.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {RECOVERY_LEVERS.map((lever) => (
                <article
                  key={lever.title}
                  className="cf-card rounded-[18px] border border-[var(--cf-border)] p-5"
                >
                  <h3 className="font-display text-base font-semibold text-[var(--cf-ink)]">
                    {lever.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                    {lever.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 max-w-2xl">
            <span className="cf-kicker">Guías por sector</span>
            <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              Así aplica la recuperación automática en cada tipo de negocio
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VERTICAL_PAGES.map((vertical) => (
              <Link
                key={vertical.slug}
                href={`/para/${vertical.slug}`}
                className="group cf-card flex flex-col justify-between rounded-[18px] border border-[var(--cf-border)] p-5 transition hover:border-[var(--cf-accent)]"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-accent)]">
                    {vertical.shortLabel}
                  </p>
                  <p className="mt-2 font-display text-base font-semibold text-[var(--cf-ink)]">
                    {vertical.seoTitle}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-medium text-[var(--cf-ink-2)] transition group-hover:text-[var(--cf-accent)]">
                  <span>Ver guía</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-dashed border-[var(--cf-border-strong)] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <h2 className="mb-6 font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold tracking-[-0.025em] text-[var(--cf-ink)]">
            Preguntas sobre el cálculo
          </h2>
          <div className="space-y-3">
            {CALCULATOR_FAQS.map((item) => (
              <details
                key={item.question}
                className="group cf-card rounded-[18px] border border-[var(--cf-border)] open:border-[var(--cf-border-strong)] open:bg-[var(--cf-surface)]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-base font-semibold text-[var(--cf-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)] transition-transform duration-200 group-open:rotate-180 group-open:text-[var(--cf-accent)]"
                  />
                </summary>
                <div className="border-t border-dashed border-[var(--cf-border)] px-5 pt-4 pb-5 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
