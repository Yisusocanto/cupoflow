'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getRolePermissions, resolveAppLocale } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { SkeletonBox } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import type { StaffService, StaffSpecialist } from '@/lib/staff-api';

type StatusFilter = 'all' | 'active' | 'inactive';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function DashboardServicesPage() {
  const t = useTranslations('dashboard.services');
  const locale = resolveAppLocale(useLocale());
  const { user, tenant, request } = useAuth();
  const { canManageServices } = getRolePermissions(user?.role);
  const currency = tenant?.currency ?? 'USD';

  const [services, setServices] = useState<StaffService[]>([]);
  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [bufferMinutes, setBufferMinutes] = useState(15);
  const [priceDollars, setPriceDollars] = useState('65');
  const [saving, setSaving] = useState(false);

  const fetchServices = useCallback(async () => {
    const [srvData, specData] = await Promise.all([
      request<StaffService[]>('/services'),
      request<StaffSpecialist[]>('/specialists'),
    ]);
    return {
      srvData,
      activeSpecs: specData.filter((s) => s.isActive),
    };
  }, [request]);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchServices();
      setServices(result.srvData);
      setSpecialists(result.activeSpecs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('loadError'));
    } finally {
      setLoading(false);
    }
  }, [fetchServices, t]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const result = await fetchServices();
        if (!active) return;
        setServices(result.srvData);
        setSpecialists(result.activeSpecs);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t('loadError'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [fetchServices, t]);

  useEffect(() => {
    if (!canManageServices || loading) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') !== '1') {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setEditingId(null);
      setName('');
      setDescription('');
      setDurationMinutes(45);
      setBufferMinutes(15);
      setPriceDollars('65');
      dialogRef.current?.showModal();
    });
    params.delete('new');
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      '',
      nextSearch ? `${window.location.pathname}?${nextSearch}` : window.location.pathname,
    );
    return () => window.cancelAnimationFrame(rafId);
  }, [canManageServices, loading]);

  const stats = useMemo(() => {
    const active = services.filter((s) => s.isActive);
    const avgPrice =
      active.length > 0
        ? Math.round(active.reduce((sum, s) => sum + s.priceCents, 0) / active.length)
        : 0;
    const avgDuration =
      active.length > 0
        ? Math.round(active.reduce((sum, s) => sum + s.durationMinutes, 0) / active.length)
        : 0;
    const avgBuffer =
      active.length > 0
        ? Math.round(active.reduce((sum, s) => sum + s.bufferMinutes, 0) / active.length)
        : 0;
    return { activeCount: active.length, avgPrice, avgDuration, avgBuffer };
  }, [services]);

  const coverageByService = useMemo(() => {
    const counts = new Map<string, number>();
    for (const spec of specialists) {
      for (const link of spec.specialistServices) {
        counts.set(link.serviceId, (counts.get(link.serviceId) ?? 0) + 1);
      }
    }
    return counts;
  }, [specialists]);

  const visibleServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((srv) => {
      if (statusFilter === 'active' && !srv.isActive) {
        return false;
      }
      if (statusFilter === 'inactive' && srv.isActive) {
        return false;
      }
      if (q) {
        const matchesName = srv.name.toLowerCase().includes(q);
        const matchesDesc = srv.description?.toLowerCase().includes(q) ?? false;
        if (!matchesName && !matchesDesc) {
          return false;
        }
      }
      return true;
    });
  }, [search, services, statusFilter]);

  const openCreateModal = () => {
    if (!canManageServices) {
      return;
    }
    setEditingId(null);
    setName('');
    setDescription('');
    setDurationMinutes(45);
    setBufferMinutes(15);
    setPriceDollars('65');
    dialogRef.current?.showModal();
  };

  const openEditModal = (service: StaffService) => {
    if (!canManageServices) {
      return;
    }
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description ?? '');
    setDurationMinutes(service.durationMinutes);
    setBufferMinutes(service.bufferMinutes);
    setPriceDollars(String(service.priceCents / 100));
    dialogRef.current?.showModal();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageServices) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);

    const priceCents = Math.max(0, Math.round(Number(priceDollars) * 100));

    try {
      if (editingId) {
        await request(`/services/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name,
            description: description.trim() ? description.trim() : null,
            durationMinutes,
            bufferMinutes,
            priceCents,
          }),
        });
        setFeedback(t('updatedNotice'));
      } else {
        await request('/services', {
          method: 'POST',
          body: JSON.stringify({
            name,
            description: description.trim() ? description.trim() : undefined,
            durationMinutes,
            bufferMinutes,
            priceCents,
          }),
        });
        setFeedback(t('createdNotice'));
      }
      dialogRef.current?.close();
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('saveError'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (service: StaffService) => {
    if (!canManageServices) {
      return;
    }
    try {
      await request(`/services/${service.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('updateError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">{t('kicker')}</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            {t('subtitle', { currency })}
          </p>
        </div>

        {canManageServices ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>{t('newService')}</span>
          </button>
        ) : null}
      </div>

      {!canManageServices ? <ReadOnlyRoleBanner message={t('readOnlyBanner')} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('activeCount')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.activeCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('avgPrice')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {formatCurrency(stats.avgPrice, currency, locale)}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('avgDuration')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.avgDuration} min
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('avgBuffer')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            +{stats.avgBuffer} min
          </p>
        </div>
      </div>

      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--cf-border)] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: t('filterAll') },
              { id: 'active', label: t('filterActive') },
              { id: 'inactive', label: t('filterInactive') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                statusFilter === item.id
                  ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                  : 'border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-60 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
          />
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

      <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }, (_, idx) => (
              <SkeletonBox key={idx} className="h-12 w-full" />
            ))}
          </div>
        ) : visibleServices.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--cf-ink-2)]">{t('empty')}</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)] font-mono text-[11px] uppercase text-[var(--cf-ink-3)]">
              <tr>
                <th className="px-4 py-3 font-medium">{t('colService')}</th>
                <th className="px-4 py-3 font-medium">{t('colDuration')}</th>
                <th className="px-4 py-3 font-medium">{t('colBuffer')}</th>
                <th className="px-4 py-3 font-medium">{t('colCoverage')}</th>
                <th className="px-4 py-3 font-medium">{t('colPrice')}</th>
                <th className="px-4 py-3 font-medium">{t('colStatus')}</th>
                {canManageServices ? (
                  <th className="px-4 py-3 text-right font-medium">{t('colActions')}</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cf-border)]">
              {visibleServices.map((service) => (
                <tr key={service.id} className="hover:bg-[var(--cf-surface-2)]/50">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[var(--cf-ink)]">{service.name}</p>
                    {service.description ? (
                      <p className="text-xs text-[var(--cf-ink-2)]">{service.description}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                    {service.durationMinutes} min
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                    +{service.bufferMinutes} min
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[var(--cf-ink-2)]">
                    {t('specialistsCount', { count: coverageByService.get(service.id) ?? 0 })}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold tabular-nums text-[var(--cf-ink)]">
                    {formatCurrency(service.priceCents, service.currency, locale)}
                  </td>
                  <td className="px-4 py-3.5">
                    {canManageServices ? (
                      <button
                        type="button"
                        onClick={() => toggleActive(service)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                          service.isActive
                            ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                            : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)]'
                        }`}
                      >
                        {service.isActive ? t('active') : t('inactive')}
                      </button>
                    ) : (
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                          service.isActive
                            ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                            : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)]'
                        }`}
                      >
                        {service.isActive ? t('active') : t('inactive')}
                      </span>
                    )}
                  </td>
                  {canManageServices ? (
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(service)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{t('edit')}</span>
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {canManageServices ? (
        <dialog
          ref={dialogRef}
          closedby="any"
          aria-labelledby="service-modal-title"
          className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
            <h2
              id="service-modal-title"
              className="font-display text-lg font-semibold text-[var(--cf-ink)]"
            >
              {editingId ? t('editModalTitle') : t('createModalTitle')}
            </h2>
            <button
              type="button"
              aria-label={t('closeDialogAria')}
              onClick={() => dialogRef.current?.close()}
              className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="service-name"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('nameLabel')}
              </label>
              <input
                id="service-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="service-desc"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                {t('descriptionLabel')}
              </label>
              <textarea
                id="service-desc"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="service-duration"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('durationLabel')}
                </label>
                <input
                  id="service-duration"
                  type="number"
                  required
                  min={5}
                  max={480}
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(Number(event.target.value))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="service-buffer"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('bufferLabel')}
                </label>
                <input
                  id="service-buffer"
                  type="number"
                  required
                  min={0}
                  max={120}
                  value={bufferMinutes}
                  onChange={(event) => setBufferMinutes(Number(event.target.value))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="service-price"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  {t('priceLabel', { currency })}
                </label>
                <input
                  id="service-price"
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  value={priceDollars}
                  onChange={(event) => setPriceDollars(event.target.value)}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)]"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? t('saving') : editingId ? t('saveChanges') : t('createSubmit')}
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </div>
  );
}
