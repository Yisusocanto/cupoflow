'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Plus, RefreshCw, X } from 'lucide-react';
import {
  dashboardWaitlistSummarySchema,
  type DashboardWaitlistSummary,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import { formatCurrency, formatTimeInZone, getTodayDateInZone } from '@/lib/format';
import type { StaffCustomer, StaffService, StaffSpecialist } from '@/lib/staff-api';

type ActiveTab = 'entries' | 'offers' | 'notifications';
type EntryFilter = 'all' | 'active' | 'converted' | 'other';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none';

function formatCountdown(expiresAtIso: string, nowMs: number): string {
  const remaining = Math.max(0, new Date(expiresAtIso).getTime() - nowMs);
  const totalSec = Math.floor(remaining / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function DashboardWaitlistPage() {
  const { tenant, request } = useAuth();
  const timezone = tenant?.timezone ?? 'America/Caracas';
  const todayInZone = useMemo(() => getTodayDateInZone(timezone), [timezone]);

  const [summary, setSummary] = useState<DashboardWaitlistSummary | null>(null);
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('entries');
  const [entryFilter, setEntryFilter] = useState<EntryFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedOfferId, setCopiedOfferId] = useState<string | null>(null);

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [preferredSpecialistId, setPreferredSpecialistId] = useState('any');
  const [preferredDate, setPreferredDate] = useState(todayInZone);
  const [windowStartLocal, setWindowStartLocal] = useState('09:00');
  const [windowEndLocal, setWindowEndLocal] = useState('18:00');
  const [savingEntry, setSavingEntry] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rawSummary, custData, srvData, specData] = await Promise.all([
        request<unknown>('/waitlist/summary'),
        request<StaffCustomer[]>('/customers'),
        request<StaffService[]>('/services'),
        request<StaffSpecialist[]>('/specialists'),
      ]);
      const parsed = dashboardWaitlistSummarySchema.safeParse(rawSummary);
      if (!parsed.success) {
        throw new ApiError(502, 'Formato inesperado al consultar la lista de espera.');
      }
      setSummary(parsed.data);
      setCustomers(custData);
      setServices(srvData.filter((s) => s.isActive));
      setSpecialists(specData.filter((s) => s.isActive));
      setCustomerId((prev) => prev || custData[0]?.id || '');
      setServiceId((prev) => prev || srvData.find((s) => s.isActive)?.id || '');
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

  const eligibleSpecialists = useMemo(
    () =>
      specialists.filter((spec) =>
        spec.specialistServices.some((link) => link.serviceId === serviceId),
      ),
    [serviceId, specialists],
  );

  const filteredEntries = useMemo(() => {
    if (!summary) {
      return [];
    }
    return summary.entries.filter((entry) => {
      if (entryFilter === 'active') {
        return entry.status === 'ACTIVE' || entry.status === 'OFFERED';
      }
      if (entryFilter === 'converted') {
        return entry.status === 'CONVERTED';
      }
      if (entryFilter === 'other') {
        return entry.status === 'CANCELLED' || entry.status === 'EXPIRED';
      }
      return true;
    });
  }, [entryFilter, summary]);

  const handleCreateEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerId || !serviceId) {
      return;
    }
    setSavingEntry(true);
    setError(null);
    setFeedback(null);
    try {
      await request('/waitlist', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          serviceId,
          preferredSpecialistId: preferredSpecialistId === 'any' ? null : preferredSpecialistId,
          preferredDate,
          windowStartLocal,
          windowEndLocal,
        }),
      });
      createDialogRef.current?.close();
      setFeedback('Paciente añadido a la lista de espera.');
      await loadSummary();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos añadir la solicitud.');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleCancelEntry = async (entryId: string) => {
    setError(null);
    setFeedback(null);
    try {
      await request(`/waitlist/${entryId}/cancel`, { method: 'PATCH' });
      setFeedback('Solicitud cancelada.');
      await loadSummary();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cancelar la solicitud.');
    }
  };

  const copyClaimLink = async (offerId: string, claimToken: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/claim/${claimToken}`);
      setCopiedOfferId(offerId);
      window.setTimeout(() => setCopiedOfferId(null), 2000);
    } catch {
      setError('No pudimos copiar el enlace de la oferta.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">Cascada de recuperación</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Lista de espera y ofertas activas
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            Registra pacientes en espera, monitorea invitaciones con tiempo límite y envíos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {process.env.NODE_ENV === 'development' ? (
            <a
              href="http://localhost:8025"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] hover:bg-[var(--cf-surface-2)]"
            >
              <span>Abrir buzón local</span>
              <ExternalLink className="h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => void loadSummary()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] shadow-[var(--cf-shadow-rest)] hover:bg-[var(--cf-surface-2)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => createDialogRef.current?.showModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-4.5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar a lista de espera</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-sm text-[var(--cf-emerald)]">
          {feedback}
        </div>
      ) : null}

      {summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Solicitudes activas
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {summary.metrics.activeEntriesCount}
              </p>
            </div>
            <div className="cf-card rounded-[20px] border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)]/50 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-solar)]">
                Ofertas en curso
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {summary.metrics.pendingOffersCount}
              </p>
            </div>
            <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Huecos recuperados
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {summary.metrics.acceptedOffersCount}
              </p>
            </div>
            <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
                Ingresos recuperados
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
                {formatCurrency(summary.metrics.recoveredCents, summary.metrics.currency)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[var(--cf-border-strong)] pb-3.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('entries')}
                className={`rounded-full px-4 py-2 font-mono text-xs ${
                  activeTab === 'entries'
                    ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                    : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                }`}
              >
                Solicitudes ({summary.entries.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('offers')}
                className={`rounded-full px-4 py-2 font-mono text-xs ${
                  activeTab === 'offers'
                    ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                    : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                }`}
              >
                Ofertas enviadas ({summary.offers.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className={`rounded-full px-4 py-2 font-mono text-xs ${
                  activeTab === 'notifications'
                    ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                    : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                }`}
              >
                Notificaciones ({summary.notifications.length})
              </button>
            </div>

            {activeTab === 'entries' ? (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Todas' },
                    { id: 'active', label: 'Activas' },
                    { id: 'converted', label: 'Convertidas' },
                    { id: 'other', label: 'Cerradas' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEntryFilter(item.id)}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                      entryFilter === item.id
                        ? 'bg-[var(--cf-accent)] text-[var(--cf-accent-ink)]'
                        : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {activeTab === 'entries' ? (
            <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--cf-ink-2)]">
                  No hay solicitudes en este filtro.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Paciente</th>
                      <th className="px-4 py-3 font-medium">Servicio</th>
                      <th className="px-4 py-3 font-medium">Especialista</th>
                      <th className="px-4 py-3 font-medium">Fecha y franja</th>
                      <th className="px-4 py-3 font-medium">Prioridad</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cf-border)]">
                    {filteredEntries.map((entry) => {
                      const canCancel = entry.status === 'ACTIVE' || entry.status === 'OFFERED';
                      return (
                        <tr key={entry.id} className="hover:bg-[var(--cf-surface-2)]/50">
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-[var(--cf-ink)]">{entry.customerName}</p>
                            <p className="font-mono text-xs text-[var(--cf-ink-3)] tabular-nums">
                              {entry.customerPhone}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-[var(--cf-ink-2)]">{entry.serviceName}</td>
                          <td className="px-4 py-3.5 text-[var(--cf-ink-2)]">
                            {entry.preferredSpecialistName ?? 'Cualquiera'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[var(--cf-ink)] tabular-nums">
                            {entry.preferredDate} · {entry.windowStartLocal}–{entry.windowEndLocal}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[var(--cf-ink)] tabular-nums">
                            {entry.priorityScore}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                                entry.status === 'ACTIVE'
                                  ? 'border-[var(--cf-accent)]/35 bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]'
                                  : entry.status === 'CONVERTED'
                                    ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                                    : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]'
                              }`}
                            >
                              {entry.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {canCancel ? (
                              <button
                                type="button"
                                onClick={() => void handleCancelEntry(entry.id)}
                                className="rounded-full border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] px-3 py-1 font-mono text-[11px] text-[var(--cf-danger)] hover:brightness-95"
                              >
                                Cancelar
                              </button>
                            ) : (
                              <span className="font-mono text-[11px] text-[var(--cf-ink-3)]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}

          {activeTab === 'offers' ? (
            <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
              {summary.offers.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--cf-ink-2)]">
                  Aún no se han generado ofertas automáticas ante cancelaciones.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Candidato</th>
                      <th className="px-4 py-3 font-medium">Turno ofrecido</th>
                      <th className="px-4 py-3 font-medium">Valor</th>
                      <th className="px-4 py-3 font-medium">Tiempo / Vence</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cf-border)]">
                    {summary.offers.map((offer) => (
                      <tr key={offer.id} className="hover:bg-[var(--cf-surface-2)]/50">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[var(--cf-ink)]">{offer.customerName}</p>
                          <p className="font-mono text-xs text-[var(--cf-ink-3)] tabular-nums">
                            {offer.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[var(--cf-ink)]">{offer.serviceName}</p>
                          <p className="font-mono text-xs text-[var(--cf-ink-2)] tabular-nums">
                            {offer.specialistName} · {formatTimeInZone(offer.startsAt, timezone)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                          {formatCurrency(offer.priceCentsSnapshot, offer.currency)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                          {offer.status === 'PENDING' ? (
                            <span className="font-semibold text-[var(--cf-solar)]">
                              {formatCountdown(offer.expiresAt, nowMs)}
                            </span>
                          ) : (
                            <span className="text-[var(--cf-ink-2)]">
                              {formatTimeInZone(offer.expiresAt, timezone)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                              offer.status === 'ACCEPTED'
                                ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                                : offer.status === 'PENDING'
                                  ? 'border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]'
                                  : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]'
                            }`}
                          >
                            {offer.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void copyClaimLink(offer.id, offer.claimToken)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[11px] text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
                            >
                              {copiedOfferId === offer.id ? (
                                <Check className="h-3 w-3 text-[var(--cf-emerald)]" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{copiedOfferId === offer.id ? 'Copiado' : 'Copiar'}</span>
                            </button>
                            <Link
                              href={`/claim/${offer.claimToken}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--cf-accent)] hover:border-[var(--cf-accent)]"
                            >
                              <span>Abrir</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}

          {activeTab === 'notifications' ? (
            <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
              {summary.notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--cf-ink-2)]">
                  Sin notificaciones despachadas todavía.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Canal</th>
                      <th className="px-4 py-3 font-medium">Destinatario</th>
                      <th className="px-4 py-3 font-medium">Plantilla</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 font-medium">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cf-border)]">
                    {summary.notifications.map((log) => (
                      <tr key={log.id} className="hover:bg-[var(--cf-surface-2)]/50">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[var(--cf-ink)]">
                          {log.channel}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--cf-ink-2)]">{log.recipient}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[var(--cf-ink-2)]">
                          {log.template}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                              log.status === 'SENT'
                                ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                                : log.status === 'FAILED'
                                  ? 'border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] text-[var(--cf-danger)]'
                                  : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)]'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[var(--cf-ink-3)] tabular-nums">
                          {new Date(log.createdAt).toLocaleString('es-VE')}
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
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <div
                key={idx}
                className="cf-card h-24 animate-pulse rounded-[20px] border border-[var(--cf-border)]"
              />
            ))}
          </div>
          <div className="cf-plate h-64 animate-pulse rounded-[22px] border border-[var(--cf-border)]" />
        </div>
      ) : null}

      <dialog
        ref={createDialogRef}
        closedby="any"
        aria-labelledby="waitlist-modal-title"
        className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
          <h2
            id="waitlist-modal-title"
            className="font-display text-lg font-semibold text-[var(--cf-ink)]"
          >
            Agregar a lista de espera
          </h2>
          <button
            type="button"
            aria-label="Cerrar diálogo"
            onClick={() => createDialogRef.current?.close()}
            className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreateEntry} className="mt-5 space-y-4">
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Paciente
            </label>
            <select
              required
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className={INPUT_CLASS}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} · {c.phone} (Score {c.reliabilityScore})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Servicio
            </label>
            <select
              required
              value={serviceId}
              onChange={(event) => {
                setServiceId(event.target.value);
                setPreferredSpecialistId('any');
              }}
              className={INPUT_CLASS}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Especialista preferido
            </label>
            <select
              value={preferredSpecialistId}
              onChange={(event) => setPreferredSpecialistId(event.target.value)}
              className={INPUT_CLASS}
            >
              <option value="any">Cualquier especialista disponible</option>
              {eligibleSpecialists.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Fecha deseada
            </label>
            <input
              type="date"
              required
              min={todayInZone}
              value={preferredDate}
              onChange={(event) => setPreferredDate(event.target.value)}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                Desde
              </label>
              <input
                type="time"
                required
                value={windowStartLocal}
                onChange={(event) => setWindowStartLocal(event.target.value)}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
                Hasta
              </label>
              <input
                type="time"
                required
                value={windowEndLocal}
                onChange={(event) => setWindowEndLocal(event.target.value)}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => createDialogRef.current?.close()}
              className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingEntry}
              className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
            >
              {savingEntry ? 'Guardando...' : 'Registrar solicitud'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
