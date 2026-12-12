import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  Database,
  Layers,
  LayoutDashboard,
  Server,
} from 'lucide-react';
import { fetchHealthStatus } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

function StatusBadge({ status }: { status: 'up' | 'down' }) {
  const isUp = status === 'up';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isUp ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isUp ? 'bg-emerald-600' : 'bg-rose-600'}`} />
      {isUp ? 'Operativo' : 'Sin conexión'}
    </span>
  );
}

export default async function HomePage() {
  const { health, error } = await fetchHealthStatus();

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-6 py-12">
      <div className="space-y-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-white">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">CupoFlow</h1>
              <p className="text-sm text-slate-500">
                Motor de turnos multi-tenant y recuperación de huecos
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/book/clinica-aura"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800"
            >
              Reservar en Clínica Aura
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LayoutDashboard className="h-4 w-4" />
              Panel operativo
            </Link>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <Layers className="h-4 w-4 text-teal-700" />
              Núcleo Agnóstico
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Modela especialistas, servicios con buffers de limpieza y bloques de tiempo aislados
              por negocio.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <Database className="h-4 w-4 text-teal-700" />
              Integridad Física
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Prevención de solapamientos en PostgreSQL mediante rangos temporales y restricciones
              GiST.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <Activity className="h-4 w-4 text-teal-700" />
              Cascada de Espera
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Ofertas temporales ante cancelaciones gestionadas por colas distribuidas en Redis y
              BullMQ.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-slate-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Estado de la infraestructura local
              </h2>
            </div>
            {health ? (
              <StatusBadge status={health.status === 'ok' ? 'up' : 'down'} />
            ) : (
              <StatusBadge status="down" />
            )}
          </div>

          {health ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  API NestJS
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {health.status === 'ok' ? '200 OK' : 'Degraded'}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Uptime: {health.uptimeSeconds}s
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    PostgreSQL 16
                  </p>
                  <StatusBadge status={health.services.database.status} />
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 tabular-nums">
                  {health.services.database.latencyMs !== undefined
                    ? `Latencia: ${health.services.database.latencyMs} ms`
                    : (health.services.database.error ?? 'Sin respuesta')}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Redis 7
                  </p>
                  <StatusBadge status={health.services.redis.status} />
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 tabular-nums">
                  {health.services.redis.latencyMs !== undefined
                    ? `Latencia: ${health.services.redis.latencyMs} ms`
                    : (health.services.redis.error ?? 'Sin respuesta')}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              La API no respondió en{' '}
              <code className="font-mono text-xs">
                {process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'}/health
              </code>
              . Inicia los servicios con <code className="font-mono text-xs">pnpm dev</code>.
              {error ? <p className="mt-1 text-xs text-amber-800">Detalle: {error}</p> : null}
            </div>
          )}
        </section>
      </div>

      <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500">
        CupoFlow Monorepo — Demo configurada para Clínica Aura Dental &amp; Estética
      </footer>
    </main>
  );
}
