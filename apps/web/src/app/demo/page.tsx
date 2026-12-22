'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BellRing,
  CalendarRange,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { ApiError } from '@/lib/api-client';
import { loginRequest, logoutRequest, refreshSessionRequest, type SessionState } from '@/lib/staff-api';

const DEMO_TENANT_SLUG = 'clinica-aura';

const DEMO_ACCOUNTS = {
  owner: {
    email: 'owner@clinica-aura.test',
    password: 'AuraDemo2026!',
    role: 'OWNER' as const,
    label: 'Dueña',
  },
  receptionist: {
    email: 'recepcion@clinica-aura.test',
    password: 'AuraDemo2026!',
    role: 'RECEPTIONIST' as const,
    label: 'Recepción',
  },
};

type DemoRoleKey = keyof typeof DEMO_ACCOUNTS;

export default function DemoHubPage() {
  const router = useRouter();
  const [currentSession, setCurrentSession] = useState<SessionState | null>(null);
  const [enteringRole, setEnteringRole] = useState<DemoRoleKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void refreshSessionRequest()
      .then((session) => {
        if (active) {
          setCurrentSession(session);
        }
      })
      .catch(() => {
        if (active) {
          setCurrentSession(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleEnterDashboard = async (roleKey: DemoRoleKey) => {
    const account = DEMO_ACCOUNTS[roleKey];
    setError(null);
    setEnteringRole(roleKey);

    try {
      if (
        currentSession &&
        currentSession.tenant.slug === DEMO_TENANT_SLUG &&
        currentSession.user.role === account.role
      ) {
        router.push('/dashboard');
        return;
      }

      if (currentSession) {
        await logoutRequest().catch(() => undefined);
      }

      await loginRequest({
        email: account.email,
        password: account.password,
        tenantSlug: DEMO_TENANT_SLUG,
      });

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No fue posible abrir el panel demo. Verifica que la API y los datos de prueba estén activos.',
      );
      setEnteringRole(null);
    }
  };

  const hasOtherWorkspaceSession =
    currentSession !== null && currentSession.tenant.slug !== DEMO_TENANT_SLUG;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-7xl grid-cols-4 px-5 opacity-60 sm:px-8"
      >
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid ml-auto h-full w-px" />
      </div>

      <header className="relative z-10 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="shrink-0">
              <BrandMark compact />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-medium text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Volver al inicio</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-4 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>Crear mi cuenta</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-2xl space-y-4">
          <span className="cf-kicker">Demo interactivo · Clínica Aura Dental &amp; Estética</span>
          <h1 className="font-display text-[clamp(2rem,4vw,3.35rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-[var(--cf-ink)]">
            Elige cómo quieres recorrer CupoFlow
          </h1>
          <p className="text-base leading-relaxed text-[var(--cf-ink-2)] text-pretty">
            Explora el panel real con 30 días de citas, métricas de ingresos recuperados y lista de
            espera activa, o prueba el enlace que reciben tus clientes para reservar sin registro.
          </p>
        </div>

        {hasOtherWorkspaceSession && currentSession ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] px-4 py-3 text-sm">
            <p className="text-[var(--cf-ink)]">
              Tienes sesión activa en{' '}
              <span className="font-semibold">{currentSession.tenant.name}</span>. Al entrar al
              panel demo se cambiará tu sesión a <span className="font-semibold">Clínica Aura</span>.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
            >
              <span>Volver a mi panel</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="cf-plate relative flex flex-col justify-between rounded-[24px] border-2 border-[var(--cf-accent)]/45 p-6 sm:p-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-accent)]/35 bg-[var(--cf-accent-soft)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--cf-accent)]">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Recomendado · Vista del negocio</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                  Acceso en 1 clic
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)] sm:text-[1.75rem]">
                  Panel operativo completo
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  La experiencia real que usan dueños y recepcionistas cada día para gestionar
                  turnos, recuperar cancelaciones y medir el impacto en facturación.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-accent)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">Agenda diaria por especialista</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">
                      Buffers de preparación, alertas y cierre en 1 clic.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">Analíticas e ingresos recuperados</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">
                      30 días reales en USD y ocupación por capacidad.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">Lista de espera y ofertas</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">
                      Cascada automática ante cancelaciones con TTL.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-accent)]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--cf-ink)]">Especialistas, equipo y CRM</p>
                    <p className="mt-0.5 text-[var(--cf-ink-2)]">
                      Horarios reutilizables, roles y confiabilidad.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3 border-t border-[var(--cf-border)] pt-6">
              {error ? (
                <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterDashboard('owner')}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60 sm:flex-initial"
                >
                  {enteringRole === 'owner' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4" />
                  )}
                  <span>
                    {enteringRole === 'owner'
                      ? 'Abriendo panel...'
                      : 'Entrar al panel como Dueña'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterDashboard('receptionist')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-sm font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] transition hover:bg-[var(--cf-surface-2)] disabled:opacity-60"
                >
                  {enteringRole === 'receptionist' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-[var(--cf-ink-2)]" />
                  )}
                  <span>
                    {enteringRole === 'receptionist'
                      ? 'Abriendo...'
                      : 'Probar como Recepción'}
                  </span>
                </button>
              </div>

              <p className="font-mono text-[11px] text-[var(--cf-ink-3)]">
                Sin contraseñas ni formularios · Los datos se reinician cada 24 horas y el envío de
                correos/Telegram está desactivado. No ingreses teléfonos ni correos reales.
              </p>
            </div>
          </section>

          <section className="cf-card flex flex-col justify-between rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--cf-ink-2)]">
                <Smartphone className="h-3.5 w-3.5" />
                <span>Vista del cliente final</span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                  Agenda pública de reservas
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--cf-ink-2)]">
                  Así reservan tus clientes desde tu enlace de Instagram, WhatsApp o página web, sin
                  tener que crear cuentas ni contraseñas.
                </p>
              </div>

              <ul className="space-y-3 text-xs text-[var(--cf-ink-2)]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>Horarios libres calculados en vivo (bloquea horas pasadas y buffers).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>Selección por servicio y especialista o &ldquo;cualquier disponible&rdquo;.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>Inscripción directa a lista de espera si el día está lleno.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
                  <span>Enlace de autogestión y conexión opcional con Telegram en 1 clic.</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 space-y-3 border-t border-[var(--cf-border)] pt-6">
              <Link
                href={`/book/${DEMO_TENANT_SLUG}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-5 text-sm font-medium text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)] transition hover:opacity-90"
              >
                <span>Abrir agenda pública</span>
                <ExternalLink className="h-4 w-4" />
              </Link>
              <p className="text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
                /book/{DEMO_TENANT_SLUG}
              </p>
            </div>
          </section>
        </div>

        <section className="mt-10 rounded-[22px] border border-[var(--cf-border)] bg-[var(--cf-surface)] p-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Recorrido sugerido en 2 minutos
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-accent)]">
                01 · Panel
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                Revisa Agenda y Analíticas
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                Mira los bloques de tiempo con preparación y los ingresos recuperados de los últimos
                30 días.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-emerald)]">
                02 · Cliente
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                Agenda desde la vista pública
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                Abre la reserva pública, elige un turno libre y comprueba el enlace de autogestión
                inmediata.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <span className="font-mono text-[11px] font-semibold text-[var(--cf-solar)]">
                03 · Recuperación
              </span>
              <p className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                Cancela y observa la lista de espera
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                Cancela una cita compatible desde el panel y revisa cómo se gestiona la oferta
                automática.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
