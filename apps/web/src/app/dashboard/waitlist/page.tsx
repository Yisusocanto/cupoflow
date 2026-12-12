'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  dashboardWaitlistSummarySchema,
  type DashboardWaitlistSummary,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import { formatCurrency, formatTimeInZone } from '@/lib/format';

type ActiveTab = 'entries' | 'offers' | 'notifications';

export default function DashboardWaitlistPage() {
  const { tenant, request } = useAuth();
  const timezone = tenant?.timezone ?? 'America/Bogota';

  const [summary, setSummary] = useState<DashboardWaitlistSummary | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('entries');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await request<unknown>('/waitlist/summary');
      const parsed = dashboardWaitlistSummarySchema.safeParse(raw);
      if (!parsed.success) {
        throw new ApiError(502, 'Formato inesperado al consultar la lista de espera.');
      }
      setSummary(parsed.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No pudimos cargar la lista de espera.',
      );
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Lista de espera y recuperación
          </h1>
          <p className="text-sm text-slate-500">
            Seguimiento en tiempo real de solicitudes, ofertas temporales y notificaciones enviadas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="http://localhost:8025"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <span>Abrir Mailpit</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>

          <button
            type="button"
            onClick={() => void loadSummary()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Solicitudes activas</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                {summary.metrics.activeEntriesCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Ofertas en curso (HOLD)</p>
              <p className="mt-2 text-2xl font-semibold text-teal-800 tabular-nums">
                {summary.metrics.pendingOffersCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Huecos recuperados</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                {summary.metrics.acceptedOffersCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Ingresos recuperados</p>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(summary.metrics.recoveredCents, summary.metrics.currency)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('entries')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                activeTab === 'entries'
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Solicitudes ({summary.entries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offers')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                activeTab === 'offers'
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Ofertas enviadas ({summary.offers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                activeTab === 'notifications'
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Log de notificaciones ({summary.notifications.length})
            </button>
          </div>

          {activeTab === 'entries' ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              {summary.entries.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No hay pacientes registrados en lista de espera todavía.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Paciente</th>
                      <th className="px-4 py-3 font-medium">Servicio</th>
                      <th className="px-4 py-3 font-medium">Especialista</th>
                      <th className="px-4 py-3 font-medium">Fecha y franja</th>
                      <th className="px-4 py-3 font-medium">Prioridad</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {summary.entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-900">{entry.customerName}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {entry.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{entry.serviceName}</td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {entry.preferredSpecialistName ?? 'Cualquiera'}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-slate-700">
                          {entry.preferredDate} · {entry.windowStartLocal}–{entry.windowEndLocal}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-slate-700">
                          {entry.priorityScore}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}

          {activeTab === 'offers' ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              {summary.offers.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Aún no se han generado ofertas automáticas ante cancelaciones.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Candidato</th>
                      <th className="px-4 py-3 font-medium">Turno ofrecido</th>
                      <th className="px-4 py-3 font-medium">Valor</th>
                      <th className="px-4 py-3 font-medium">Vence</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Enlace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {summary.offers.map((offer) => (
                      <tr key={offer.id}>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-900">{offer.customerName}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {offer.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-800">{offer.serviceName}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {offer.specialistName} · {formatTimeInZone(offer.startsAt, timezone)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-medium tabular-nums text-slate-900">
                          {formatCurrency(offer.priceCentsSnapshot, offer.currency)}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-xs text-slate-600">
                          {formatTimeInZone(offer.expiresAt, timezone)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {offer.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/claim/${offer.claimToken}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                          >
                            Abrir oferta
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}

          {activeTab === 'notifications' ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              {summary.notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Sin notificaciones despachadas todavía.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Canal</th>
                      <th className="px-4 py-3 font-medium">Destinatario</th>
                      <th className="px-4 py-3 font-medium">Plantilla</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 font-medium">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {summary.notifications.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3.5 font-medium text-slate-800">{log.channel}</td>
                        <td className="px-4 py-3.5 text-slate-700">{log.recipient}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                          {log.template}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              log.status === 'SENT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : log.status === 'FAILED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                          {new Date(log.createdAt).toLocaleString('es-CO')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}
        </>
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Cargando estado de recuperación...
        </div>
      ) : null}
    </div>
  );
}
