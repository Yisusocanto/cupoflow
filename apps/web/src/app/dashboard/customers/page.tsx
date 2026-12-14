'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { SkeletonBox } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import {
  APPOINTMENT_STATUS_META,
  formatCurrency,
  formatTimeInZone,
} from '@/lib/format';
import type { StaffCustomer, StaffCustomerDetail } from '@/lib/staff-api';

type SegmentFilter = 'all' | 'reliable' | 'at_risk';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function DashboardCustomersPage() {
  const { tenant, request } = useAuth();
  const timezone = tenant?.timezone ?? 'America/Caracas';

  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<SegmentFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const detailDialogRef = useRef<HTMLDialogElement | null>(null);
  const [detail, setDetail] = useState<StaffCustomerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editTelegram, setEditTelegram] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCustomers = useCallback(
    async (queryText: string) => {
      setLoading(true);
      setError(null);
      try {
        const suffix = queryText.trim()
          ? `?search=${encodeURIComponent(queryText.trim())}`
          : '';
        const data = await request<StaffCustomer[]>(`/customers${suffix}`);
        setCustomers(data);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'No pudimos cargar los clientes.');
      } finally {
        setLoading(false);
      }
    },
    [request],
  );

  useEffect(() => {
    void loadCustomers('');
  }, [loadCustomers]);

  const stats = useMemo(() => {
    const reliable = customers.filter((c) => c.reliabilityScore >= 80).length;
    const watch = customers.filter(
      (c) => c.reliabilityScore >= 60 && c.reliabilityScore < 80,
    ).length;
    const atRisk = customers.filter((c) => c.reliabilityScore < 60).length;
    return { total: customers.length, reliable, watch, atRisk };
  }, [customers]);

  const visibleCustomers = useMemo(() => {
    if (segment === 'reliable') {
      return customers.filter((c) => c.reliabilityScore >= 80);
    }
    if (segment === 'at_risk') {
      return customers.filter((c) => c.reliabilityScore < 60);
    }
    return customers;
  }, [customers, segment]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadCustomers(search);
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request('/customers', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          phone,
          email: email.trim() ? email.trim() : undefined,
        }),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      createDialogRef.current?.close();
      setFeedback('Cliente registrado.');
      await loadCustomers(search);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos registrar el cliente.');
    } finally {
      setSaving(false);
    }
  };

  const openCustomerDetail = async (customerId: string) => {
    setDetail(null);
    setLoadingDetail(true);
    setError(null);
    detailDialogRef.current?.showModal();
    try {
      const data = await request<StaffCustomerDetail>(`/customers/${customerId}`);
      setDetail(data);
      setEditName(data.fullName);
      setEditPhone(data.phone);
      setEditEmail(data.email ?? '');
      setEditTelegram(data.telegramChatId ?? '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar la ficha.');
      detailDialogRef.current?.close();
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleUpdateCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!detail) {
      return;
    }
    setSavingEdit(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/customers/${detail.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editName,
          phone: editPhone,
          email: editEmail.trim() ? editEmail.trim() : null,
          telegramChatId: editTelegram.trim() ? editTelegram.trim() : null,
        }),
      });
      setFeedback('Datos del cliente actualizados.');
      await Promise.all([loadCustomers(search), openCustomerDetail(detail.id)]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos actualizar al cliente.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">Directorio CRM</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Clientes e historial de puntualidad
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            Consulta y edita datos de contacto, puntaje anti-ausencias e historial completo de citas
          </p>
        </div>

        <button
          type="button"
          onClick={() => createDialogRef.current?.showModal()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo cliente</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Total clientes
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            Confiables (≥ 80)
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.reliable}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            En observación (60–79)
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.watch}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-solar)]">
            En riesgo (&lt; 60)
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.atRisk}
          </p>
        </div>
      </div>

      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--cf-border)] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'reliable', label: 'Confiables' },
              { id: 'at_risk', label: 'En riesgo (< 60)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSegment(item.id)}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                segment === item.id
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar nombre o teléfono..."
              className="w-60 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-4 py-1.5 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
          >
            Buscar
          </button>
        </form>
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

      <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }, (_, idx) => (
              <SkeletonBox key={idx} className="h-12 w-full" />
            ))}
          </div>
        ) : visibleCustomers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--cf-ink-2)]">
            No hay clientes en este segmento.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
              <tr>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium">Teléfono</th>
                <th className="px-4 py-3 font-medium">Confiabilidad</th>
                <th className="px-4 py-3 font-medium">Completadas</th>
                <th className="px-4 py-3 font-medium">Canc. tardías</th>
                <th className="px-4 py-3 font-medium">No-shows</th>
                <th className="px-4 py-3 text-right font-medium">Ficha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cf-border)]">
              {visibleCustomers.map((customer) => {
                const isLowScore = customer.reliabilityScore < 60;
                return (
                  <tr
                    key={customer.id}
                    onClick={() => void openCustomerDetail(customer.id)}
                    className="cursor-pointer hover:bg-[var(--cf-surface-2)]/60"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--cf-ink)]">{customer.fullName}</p>
                      {customer.email ? (
                        <p className="font-mono text-xs text-[var(--cf-ink-3)]">{customer.email}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                      {customer.phone}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                          isLowScore
                            ? 'border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]'
                            : 'border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                        }`}
                      >
                        {customer.reliabilityScore}/100
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                      {customer.completedCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                      {customer.lateCancelCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                      {customer.noShowCount}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void openCustomerDetail(customer.id);
                        }}
                        className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
                      >
                        Ver / Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <dialog
        ref={detailDialogRef}
        closedby="any"
        aria-labelledby="customer-drawer-title"
        className="my-0 mr-0 ml-auto h-screen max-h-none w-full max-w-lg overflow-y-auto border-l border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
          <div>
            <span className="cf-kicker">Ficha del cliente</span>
            <h2
              id="customer-drawer-title"
              className="mt-1.5 font-display text-xl font-semibold text-[var(--cf-ink)]"
            >
              {detail ? detail.fullName : <SkeletonBox className="h-6 w-44" />}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar ficha"
            onClick={() => detailDialogRef.current?.close()}
            className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loadingDetail ? (
          <div className="mt-6 space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-[var(--cf-surface-2)]" />
            <div className="h-40 animate-pulse rounded-xl bg-[var(--cf-surface-2)]" />
          </div>
        ) : detail ? (
          <div className="mt-5 space-y-6">
            <div className="rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
                  Puntaje de confiabilidad
                </span>
                <span className="font-display text-lg font-semibold tabular-nums text-[var(--cf-ink)]">
                  {detail.reliabilityScore}/100
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--cf-well)]">
                <div
                  style={{ width: `${detail.reliabilityScore}%` }}
                  className={`h-full rounded-full ${
                    detail.reliabilityScore < 60 ? 'bg-[var(--cf-solar)]' : 'bg-[var(--cf-emerald)]'
                  }`}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="rounded-lg bg-[var(--cf-surface)] p-2">
                  <span className="block text-[var(--cf-ink-3)]">Completadas</span>
                  <span className="font-semibold text-[var(--cf-emerald)]">
                    {detail.completedCount}
                  </span>
                </div>
                <div className="rounded-lg bg-[var(--cf-surface)] p-2">
                  <span className="block text-[var(--cf-ink-3)]">Canc. tardías</span>
                  <span className="font-semibold text-[var(--cf-solar)]">
                    {detail.lateCancelCount}
                  </span>
                </div>
                <div className="rounded-lg bg-[var(--cf-surface)] p-2">
                  <span className="block text-[var(--cf-ink-3)]">No-Shows</span>
                  <span className="font-semibold text-[var(--cf-danger)]">
                    {detail.noShowCount}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdateCustomer} className="space-y-3.5">
              <span className="cf-kicker">Editar datos de contacto</span>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={5}
                    value={editPhone}
                    onChange={(event) => setEditPhone(event.target.value)}
                    placeholder="+58 412 5551234"
                    className={`${INPUT_CLASS} font-mono text-xs`}
                  />
                  <p className="mt-1 text-[10px] text-[var(--cf-ink-3)]">
                    Formato: +58 412 5551234 (con +)
                  </p>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                    Correo
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(event) => setEditEmail(event.target.value)}
                    placeholder="Sin correo"
                    className={`${INPUT_CLASS} text-xs`}
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                  Telegram Chat ID (opcional)
                </label>
                <input
                  type="text"
                  value={editTelegram}
                  onChange={(event) => setEditTelegram(event.target.value)}
                  placeholder="Ej. 512904812"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full rounded-full bg-[var(--cf-accent)] px-4 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] hover:brightness-110 disabled:opacity-60"
              >
                {savingEdit ? 'Guardando...' : 'Guardar cambios del cliente'}
              </button>
            </form>

            <div className="space-y-2.5 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
              <span className="cf-kicker">
                Historial de citas ({detail.appointments.length})
              </span>
              {detail.appointments.length === 0 ? (
                <p className="text-xs text-[var(--cf-ink-3)]">Aún no registra citas.</p>
              ) : (
                <div className="space-y-2">
                  {detail.appointments.map((appt) => {
                    const meta = APPOINTMENT_STATUS_META[appt.status];
                    return (
                      <div
                        key={appt.id}
                        className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--cf-ink)]">
                            {appt.service.name}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                          <span>
                            {new Date(appt.startsAt).toLocaleDateString('es-VE')} ·{' '}
                            {formatTimeInZone(appt.startsAt, timezone)} · {appt.specialist.name}
                          </span>
                          <span>{formatCurrency(appt.priceCentsSnapshot, appt.currency)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </dialog>

      <dialog
        ref={createDialogRef}
        closedby="any"
        aria-labelledby="create-customer-title"
        className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
          <h2
            id="create-customer-title"
            className="font-display text-lg font-semibold text-[var(--cf-ink)]"
          >
            Registrar cliente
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

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="cust-name"
              className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]"
            >
              Nombre completo
            </label>
            <input
              id="cust-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Ej. Carlos Briceño"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor="cust-phone"
              className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]"
            >
              Teléfono
            </label>
            <input
              id="cust-phone"
              type="tel"
              required
              minLength={5}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+58 412 5551234"
              className={INPUT_CLASS}
            />
            <p className="mt-1 text-[11px] text-[var(--cf-ink-3)]">
              Formato recomendado: +58 412 5551234 (incluye el código de país con +)
            </p>
          </div>
          <div>
            <label
              htmlFor="cust-email"
              className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]"
            >
              Correo (opcional)
            </label>
            <input
              id="cust-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="correo@ejemplo.com"
              className={INPUT_CLASS}
            />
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
              disabled={saving}
              className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)]"
            >
              {saving ? 'Guardando...' : 'Agregar cliente'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
