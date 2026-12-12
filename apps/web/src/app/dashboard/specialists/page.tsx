'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import type {
  StaffService,
  StaffSpecialist,
  StaffTimeOffBlock,
  StaffWorkingHour,
} from '@/lib/staff-api';

const WEEK_DAYS = [
  { dayOfWeek: 1, label: 'Lunes' },
  { dayOfWeek: 2, label: 'Martes' },
  { dayOfWeek: 3, label: 'Miércoles' },
  { dayOfWeek: 4, label: 'Jueves' },
  { dayOfWeek: 5, label: 'Viernes' },
  { dayOfWeek: 6, label: 'Sábado' },
  { dayOfWeek: 0, label: 'Domingo' },
] as const;

const COLOR_PRESETS = ['#1D5BF5', '#0D8A62', '#E85D1F', '#7C3AED', '#0369A1', '#C93545'];

type SpecialistTab = 'profile' | 'services' | 'hours' | 'timeoff';

interface EditableHourBlock {
  dayOfWeek: number;
  startLocalTime: string;
  endLocalTime: string;
}

interface CustomOverrideDraft {
  duration: string;
  buffer: string;
  priceDollars: string;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function DashboardSpecialistsPage() {
  const { request } = useAuth();
  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SpecialistTab>('profile');

  const [workingHours, setWorkingHours] = useState<EditableHourBlock[]>([]);
  const [timeOffBlocks, setTimeOffBlocks] = useState<StaffTimeOffBlock[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editColor, setEditColor] = useState('#1D5BF5');
  const [editActive, setEditActive] = useState(true);

  const [overrideDrafts, setOverrideDrafts] = useState<Record<string, CustomOverrideDraft>>({});

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecTitle, setNewSpecTitle] = useState('');
  const [newSpecColor, setNewSpecColor] = useState('#1D5BF5');

  const [timeOffStart, setTimeOffStart] = useState('');
  const [timeOffEnd, setTimeOffEnd] = useState('');
  const [timeOffReason, setTimeOffReason] = useState('');
  const [timeOffGlobal, setTimeOffGlobal] = useState(false);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [specsData, servicesData] = await Promise.all([
        request<StaffSpecialist[]>('/specialists'),
        request<StaffService[]>('/services'),
      ]);
      setSpecialists(specsData);
      setServices(servicesData.filter((srv) => srv.isActive));
      setSelectedId((prev) => prev || specsData[0]?.id || '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar los especialistas.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  const loadSpecialistDetails = useCallback(async () => {
    if (!selectedId) {
      return;
    }
    try {
      const [hoursData, blocksData] = await Promise.all([
        request<StaffWorkingHour[]>(`/specialists/${selectedId}/working-hours`),
        request<StaffTimeOffBlock[]>('/time-off-blocks'),
      ]);
      setWorkingHours(
        hoursData.map((block) => ({
          dayOfWeek: block.dayOfWeek,
          startLocalTime: block.startLocalTime,
          endLocalTime: block.endLocalTime,
        })),
      );
      setTimeOffBlocks(
        blocksData.filter((block) => block.specialistId === null || block.specialistId === selectedId),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando horarios y bloqueos.');
    }
  }, [request, selectedId]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    void loadSpecialistDetails();
  }, [loadSpecialistDetails]);

  const selectedSpecialist = useMemo(
    () => specialists.find((item) => item.id === selectedId) ?? null,
    [selectedId, specialists],
  );

  useEffect(() => {
    if (!selectedSpecialist) {
      return;
    }
    setEditName(selectedSpecialist.name);
    setEditTitle(selectedSpecialist.title ?? '');
    setEditColor(selectedSpecialist.colorHex);
    setEditActive(selectedSpecialist.isActive);

    const nextDrafts: Record<string, CustomOverrideDraft> = {};
    for (const link of selectedSpecialist.specialistServices) {
      nextDrafts[link.serviceId] = {
        duration:
          link.customDurationMinutes !== null ? String(link.customDurationMinutes) : '',
        buffer: link.customBufferMinutes !== null ? String(link.customBufferMinutes) : '',
        priceDollars:
          link.customPriceCents !== null ? String(link.customPriceCents / 100) : '',
      };
    }
    setOverrideDrafts(nextDrafts);
  }, [selectedSpecialist]);

  const filteredSpecialists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return specialists;
    }
    return specialists.filter(
      (spec) =>
        spec.name.toLowerCase().includes(q) ||
        (spec.title?.toLowerCase().includes(q) ?? false),
    );
  }, [searchQuery, specialists]);

  const stats = useMemo(() => {
    const activeCount = specialists.filter((s) => s.isActive).length;
    const assignedServiceIds = new Set(
      specialists.flatMap((s) => s.specialistServices.map((link) => link.serviceId)),
    );
    return {
      total: specialists.length,
      activeCount,
      coveredServices: assignedServiceIds.size,
    };
  }, [specialists]);

  const handleCreateSpecialist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const created = await request<StaffSpecialist>('/specialists', {
        method: 'POST',
        body: JSON.stringify({
          name: newSpecName,
          title: newSpecTitle.trim() ? newSpecTitle.trim() : undefined,
          colorHex: newSpecColor,
        }),
      });
      setNewSpecName('');
      setNewSpecTitle('');
      setSelectedId(created.id);
      createDialogRef.current?.close();
      setFeedback('Especialista creado correctamente.');
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos crear el especialista.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSpecialist) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName,
          title: editTitle.trim() ? editTitle.trim() : null,
          colorHex: editColor,
          isActive: editActive,
        }),
      });
      setFeedback('Perfil del especialista actualizado.');
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  const toggleServiceAssignment = async (serviceId: string, assigned: boolean) => {
    if (!selectedSpecialist) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      if (assigned) {
        await request(`/specialists/${selectedSpecialist.id}/services/${serviceId}`, {
          method: 'DELETE',
        });
      } else {
        await request(`/specialists/${selectedSpecialist.id}/services`, {
          method: 'PUT',
          body: JSON.stringify({ serviceId }),
        });
      }
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos actualizar los servicios.');
    }
  };

  const saveServiceOverrides = async (serviceId: string) => {
    if (!selectedSpecialist) {
      return;
    }
    const draft = overrideDrafts[serviceId];
    if (!draft) {
      return;
    }

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const customDurationMinutes = draft.duration.trim() ? Number(draft.duration) : null;
      const customBufferMinutes = draft.buffer.trim() ? Number(draft.buffer) : null;
      const customPriceCents = draft.priceDollars.trim()
        ? Math.max(0, Math.round(Number(draft.priceDollars) * 100))
        : null;

      await request(`/specialists/${selectedSpecialist.id}/services`, {
        method: 'PUT',
        body: JSON.stringify({
          serviceId,
          customDurationMinutes,
          customBufferMinutes,
          customPriceCents,
        }),
      });
      setFeedback('Tarifa y duración personalizada guardadas.');
      await loadBase();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No pudimos guardar los valores personalizados.',
      );
    } finally {
      setSaving(false);
    }
  };

  const applyStandardSchedule = () => {
    const blocks: EditableHourBlock[] = [
      ...[1, 2, 3, 4, 5].flatMap((dayOfWeek) => [
        { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
        { dayOfWeek, startLocalTime: '14:00', endLocalTime: '18:00' },
      ]),
      { dayOfWeek: 6, startLocalTime: '09:00', endLocalTime: '13:00' },
    ];
    setWorkingHours(blocks);
    setFeedback('Plantilla Lunes–Sábado aplicada. Pulsa "Guardar horarios" para confirmar.');
  };

  const copyMondayToWeekdays = () => {
    const mondayBlocks = workingHours.filter((b) => b.dayOfWeek === 1);
    const weekendBlocks = workingHours.filter((b) => b.dayOfWeek === 6 || b.dayOfWeek === 0);
    const copiedWeekdays = [1, 2, 3, 4, 5].flatMap((day) =>
      mondayBlocks.map((b) => ({
        dayOfWeek: day,
        startLocalTime: b.startLocalTime,
        endLocalTime: b.endLocalTime,
      })),
    );
    setWorkingHours([...copiedWeekdays, ...weekendBlocks]);
    setFeedback('Horario del lunes copiado de martes a viernes. Pulsa "Guardar horarios".');
  };

  const addWorkingBlock = (dayOfWeek: number) => {
    setWorkingHours((prev) => [
      ...prev,
      { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
    ]);
  };

  const updateWorkingBlock = (
    index: number,
    field: 'startLocalTime' | 'endLocalTime',
    value: string,
  ) => {
    setWorkingHours((prev) =>
      prev.map((block, idx) => (idx === index ? { ...block, [field]: value } : block)),
    );
  };

  const removeWorkingBlock = (index: number) => {
    setWorkingHours((prev) => prev.filter((_, idx) => idx !== index));
  };

  const saveWorkingHours = async () => {
    if (!selectedSpecialist) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request(`/specialists/${selectedSpecialist.id}/working-hours`, {
        method: 'PUT',
        body: JSON.stringify({ blocks: workingHours }),
      });
      setFeedback('Horarios semanales guardados correctamente.');
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar los horarios.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTimeOff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSpecialist || !timeOffStart || !timeOffEnd) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await request('/time-off-blocks', {
        method: 'POST',
        body: JSON.stringify({
          specialistId: timeOffGlobal ? null : selectedSpecialist.id,
          startsAt: new Date(timeOffStart).toISOString(),
          endsAt: new Date(timeOffEnd).toISOString(),
          reason: timeOffReason.trim() ? timeOffReason.trim() : undefined,
        }),
      });
      setTimeOffStart('');
      setTimeOffEnd('');
      setTimeOffReason('');
      setFeedback('Bloqueo registrado.');
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos registrar el bloqueo.');
    } finally {
      setSaving(false);
    }
  };

  const deleteTimeOff = async (id: string) => {
    try {
      await request(`/time-off-blocks/${id}`, { method: 'DELETE' });
      await loadSpecialistDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos eliminar el bloqueo.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">Capacidad y recursos</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Especialistas, tarifas y horarios
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            Edita perfiles, personaliza precios/duraciones por profesional y configura jornadas
          </p>
        </div>

        <button
          type="button"
          onClick={() => createDialogRef.current?.showModal()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo especialista</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Equipo registrado
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            Activos en agenda
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.activeCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Servicios cubiertos
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {stats.coveredServices}/{services.length}
          </p>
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

      <div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        <div className="cf-card h-fit rounded-[20px] border border-[var(--cf-border)] p-4">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filtrar equipo..."
              className="w-full rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }, (_, idx) => (
                <div
                  key={idx}
                  className="h-12 animate-pulse rounded-xl bg-[var(--cf-surface-2)]"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredSpecialists.map((spec) => (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(spec.id);
                    setFeedback(null);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                    spec.id === selectedId
                      ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                      : 'text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: spec.colorHex }}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{spec.name}</span>
                      <span className="block truncate font-mono text-[10px] opacity-70">
                        {spec.specialistServices.length} servicios ·{' '}
                        {spec.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedSpecialist ? (
          <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cf-border)] pb-5">
              <div className="flex items-center gap-3">
                <span
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ backgroundColor: selectedSpecialist.colorHex }}
                />
                <div>
                  <h2 className="font-display text-xl font-semibold text-[var(--cf-ink)]">
                    {selectedSpecialist.name}
                  </h2>
                  <p className="font-mono text-xs text-[var(--cf-ink-3)]">
                    {selectedSpecialist.title ?? 'Sin especialidad asignada'} ·{' '}
                    {selectedSpecialist.isActive ? 'Activo en reservas' : 'Pausado'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5" role="tablist">
                {(
                  [
                    { id: 'profile', label: 'Perfil' },
                    { id: 'services', label: 'Servicios y tarifas' },
                    { id: 'hours', label: 'Horarios' },
                    { id: 'timeoff', label: 'Bloqueos' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 font-mono text-xs ${
                      activeTab === tab.id
                        ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                        : 'border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'profile' ? (
              <form onSubmit={handleSaveProfile} className="mt-6 max-w-xl space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-spec-name"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      Nombre completo
                    </label>
                    <input
                      id="edit-spec-name"
                      type="text"
                      required
                      minLength={2}
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-spec-title"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      Especialidad / cargo
                    </label>
                    <input
                      id="edit-spec-title"
                      type="text"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      placeholder="Ej. Odontología Estética"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                    Color identificador en agenda
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    {COLOR_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Color ${hex}`}
                        onClick={() => setEditColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          editColor.toUpperCase() === hex.toUpperCase()
                            ? 'scale-110 border-[var(--cf-ink)]'
                            : 'border-transparent'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Color personalizado"
                      value={editColor}
                      onChange={(event) => setEditColor(event.target.value)}
                      className="h-8 w-11 cursor-pointer rounded-lg border border-[var(--cf-border-strong)] bg-transparent"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={editActive}
                    onChange={(event) => setEditActive(event.target.checked)}
                  />
                  <span>Especialista activo y disponible en agenda pública</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[var(--cf-accent)] px-6 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar perfil'}
                </button>
              </form>
            ) : null}

            {activeTab === 'services' ? (
              <div className="mt-6 space-y-3">
                {services.map((service) => {
                  const link = selectedSpecialist.specialistServices.find(
                    (item) => item.serviceId === service.id,
                  );
                  const assigned = Boolean(link);
                  const draft = overrideDrafts[service.id] ?? {
                    duration: '',
                    buffer: '',
                    priceDollars: '',
                  };

                  return (
                    <div
                      key={service.id}
                      className={`rounded-2xl border p-4 transition ${
                        assigned
                          ? 'border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)]/35'
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={assigned}
                            onChange={() => toggleServiceAssignment(service.id, assigned)}
                          />
                          <div>
                            <p className="text-sm font-semibold text-[var(--cf-ink)]">
                              {service.name}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums">
                              Base: {service.durationMinutes} min + {service.bufferMinutes} min ·{' '}
                              {formatCurrency(service.priceCents, service.currency)}
                            </p>
                          </div>
                        </label>
                      </div>

                      {assigned ? (
                        <div className="mt-3 grid gap-3 border-t border-dashed border-[var(--cf-border-strong)] pt-3 sm:grid-cols-4 sm:items-end">
                          <div>
                            <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                              Duración custom (min)
                            </label>
                            <input
                              type="number"
                              min={5}
                              max={480}
                              value={draft.duration}
                              onChange={(event) =>
                                setOverrideDrafts((prev) => ({
                                  ...prev,
                                  [service.id]: { ...draft, duration: event.target.value },
                                }))
                              }
                              placeholder={String(service.durationMinutes)}
                              className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                            />
                          </div>
                          <div>
                            <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                              Prep. custom (min)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={120}
                              value={draft.buffer}
                              onChange={(event) =>
                                setOverrideDrafts((prev) => ({
                                  ...prev,
                                  [service.id]: { ...draft, buffer: event.target.value },
                                }))
                              }
                              placeholder={String(service.bufferMinutes)}
                              className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                            />
                          </div>
                          <div>
                            <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                              Tarifa custom (USD)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={draft.priceDollars}
                              onChange={(event) =>
                                setOverrideDrafts((prev) => ({
                                  ...prev,
                                  [service.id]: { ...draft, priceDollars: event.target.value },
                                }))
                              }
                              placeholder={String(service.priceCents / 100)}
                              className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                            />
                          </div>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void saveServiceOverrides(service.id)}
                            className="h-9.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-4 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)] disabled:opacity-60"
                          >
                            Aplicar ajuste
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {activeTab === 'hours' ? (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={applyStandardSchedule}
                      className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)] hover:bg-[var(--cf-surface)]"
                    >
                      Jornada estándar L–S
                    </button>
                    <button
                      type="button"
                      onClick={copyMondayToWeekdays}
                      className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3.5 py-1.5 font-mono text-xs text-[var(--cf-ink)] hover:bg-[var(--cf-surface)]"
                    >
                      Copiar Lunes a Mar–Vie
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveWorkingHours}
                    className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                  >
                    {saving ? 'Guardando...' : 'Guardar horarios'}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {WEEK_DAYS.map((day) => {
                    const dayEntries = workingHours
                      .map((block, index) => ({ block, index }))
                      .filter((item) => item.block.dayOfWeek === day.dayOfWeek);

                    return (
                      <div
                        key={day.dayOfWeek}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/50 p-3.5"
                      >
                        <span className="w-24 pt-1 text-sm font-semibold text-[var(--cf-ink)]">
                          {day.label}
                        </span>

                        <div className="flex flex-1 flex-wrap items-center gap-2.5">
                          {dayEntries.length === 0 ? (
                            <span className="font-mono text-xs text-[var(--cf-ink-3)]">
                              Día libre
                            </span>
                          ) : (
                            dayEntries.map(({ block, index }) => (
                              <div
                                key={index}
                                className="flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-1.5"
                              >
                                <input
                                  type="time"
                                  value={block.startLocalTime}
                                  onChange={(event) =>
                                    updateWorkingBlock(index, 'startLocalTime', event.target.value)
                                  }
                                  className="bg-transparent font-mono text-xs text-[var(--cf-ink)] tabular-nums focus:outline-none"
                                />
                                <span className="text-xs text-[var(--cf-ink-3)]">–</span>
                                <input
                                  type="time"
                                  value={block.endLocalTime}
                                  onChange={(event) =>
                                    updateWorkingBlock(index, 'endLocalTime', event.target.value)
                                  }
                                  className="bg-transparent font-mono text-xs text-[var(--cf-ink)] tabular-nums focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label="Eliminar bloque horario"
                                  onClick={() => removeWorkingBlock(index)}
                                  className="ml-1 text-[var(--cf-ink-3)] hover:text-[var(--cf-danger)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => addWorkingBlock(day.dayOfWeek)}
                          className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
                        >
                          + Bloque
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {activeTab === 'timeoff' ? (
              <div className="mt-6 space-y-5">
                <form onSubmit={handleCreateTimeOff} className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                      Inicio
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={timeOffStart}
                      onChange={(event) => setTimeOffStart(event.target.value)}
                      className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                      Fin
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={timeOffEnd}
                      onChange={(event) => setTimeOffEnd(event.target.value)}
                      className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                      Motivo
                    </label>
                    <input
                      type="text"
                      value={timeOffReason}
                      onChange={(event) => setTimeOffReason(event.target.value)}
                      placeholder="Capacitación, feriado..."
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[var(--cf-ink-2)] sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={timeOffGlobal}
                      onChange={(event) => setTimeOffGlobal(event.target.checked)}
                    />
                    Aplica a toda la clínica
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[var(--cf-ink)] px-4 py-2 text-xs font-medium text-[var(--cf-surface)] hover:opacity-90"
                  >
                    Registrar bloqueo
                  </button>
                </form>

                <div className="space-y-2">
                  {timeOffBlocks.length === 0 ? (
                    <p className="text-xs text-[var(--cf-ink-3)]">Sin bloqueos registrados.</p>
                  ) : (
                    timeOffBlocks.map((block) => (
                      <div
                        key={block.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-medium text-[var(--cf-ink)] tabular-nums">
                            {new Date(block.startsAt).toLocaleString('es-VE')} –{' '}
                            {new Date(block.endsAt).toLocaleString('es-VE')}
                          </span>
                          <span className="ml-2 text-[var(--cf-ink-2)]">
                            {block.specialistId === null ? '(Toda la clínica)' : ''}
                            {block.reason ? ` · ${block.reason}` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteTimeOff(block.id)}
                          className="font-mono text-[var(--cf-danger)] hover:underline"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <dialog
        ref={createDialogRef}
        closedby="any"
        aria-labelledby="create-spec-title"
        className="m-auto w-full max-w-md rounded-[22px] border border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
          <h2 id="create-spec-title" className="font-display text-lg font-semibold text-[var(--cf-ink)]">
            Nuevo especialista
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

        <form onSubmit={handleCreateSpecialist} className="mt-5 space-y-4">
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Nombre completo
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={newSpecName}
              onChange={(event) => setNewSpecName(event.target.value)}
              placeholder="Dra. Elena Torres"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase text-[var(--cf-ink-2)]">
              Especialidad
            </label>
            <input
              type="text"
              value={newSpecTitle}
              onChange={(event) => setNewSpecTitle(event.target.value)}
              placeholder="Ortodoncia Clínica"
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex items-center justify-between">
            <label htmlFor="new-spec-color" className="text-xs text-[var(--cf-ink-2)]">
              Color en calendario
            </label>
            <input
              id="new-spec-color"
              type="color"
              value={newSpecColor}
              onChange={(event) => setNewSpecColor(event.target.value)}
              className="h-8 w-12 cursor-pointer rounded-lg border border-[var(--cf-border-strong)] bg-transparent"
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
              {saving ? 'Creando...' : 'Crear especialista'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
