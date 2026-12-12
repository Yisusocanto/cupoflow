'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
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

interface EditableHourBlock {
  dayOfWeek: number;
  startLocalTime: string;
  endLocalTime: string;
}

export default function DashboardSpecialistsPage() {
  const { request } = useAuth();
  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [workingHours, setWorkingHours] = useState<EditableHourBlock[]>([]);
  const [timeOffBlocks, setTimeOffBlocks] = useState<StaffTimeOffBlock[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecTitle, setNewSpecTitle] = useState('');
  const [newSpecColor, setNewSpecColor] = useState('#0F766E');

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
      setServices(servicesData);
      if (!selectedId && specsData[0]) {
        setSelectedId(specsData[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar los especialistas.');
    } finally {
      setLoading(false);
    }
  }, [request, selectedId]);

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

  const handleCreateSpecialist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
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
      await loadBase();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos crear el especialista.');
    } finally {
      setSaving(false);
    }
  };

  const toggleServiceAssignment = async (serviceId: string, assigned: boolean) => {
    if (!selectedSpecialist) {
      return;
    }
    setError(null);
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
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Especialistas y horarios</h1>
        <p className="text-sm text-slate-500">
          Asigna servicios habilitados, jornadas semanales con pausa y bloqueos puntuales
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {feedback}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Equipo
            </h2>
            {loading ? (
              <p className="text-sm text-slate-500">Cargando...</p>
            ) : (
              <div className="space-y-1.5">
                {specialists.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(spec.id);
                      setFeedback(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition ${
                      spec.id === selectedId
                        ? 'bg-teal-50 font-semibold text-teal-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: spec.colorHex }}
                    />
                    <span className="truncate">{spec.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleCreateSpecialist}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <h2 className="text-sm font-semibold text-slate-900">Agregar especialista</h2>
            <input
              type="text"
              required
              minLength={2}
              value={newSpecName}
              onChange={(event) => setNewSpecName(event.target.value)}
              placeholder="Nombre completo"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={newSpecTitle}
              onChange={(event) => setNewSpecTitle(event.target.value)}
              placeholder="Especialidad (ej. Ortodoncia)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex items-center justify-between">
              <label htmlFor="spec-color" className="text-xs text-slate-600">
                Color en calendario
              </label>
              <input
                id="spec-color"
                type="color"
                value={newSpecColor}
                onChange={(event) => setNewSpecColor(event.target.value)}
                className="h-8 w-12 cursor-pointer rounded border border-slate-300"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              Crear especialista
            </button>
          </form>
        </div>

        {selectedSpecialist ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Servicios habilitados para {selectedSpecialist.name}
              </h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {services.map((service) => {
                  const assigned = selectedSpecialist.specialistServices.some(
                    (link) => link.serviceId === service.id,
                  );
                  return (
                    <label
                      key={service.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                        assigned ? 'border-teal-600 bg-teal-50/50' : 'border-slate-200'
                      }`}
                    >
                      <span className="font-medium text-slate-800">{service.name}</span>
                      <input
                        type="checkbox"
                        checked={assigned}
                        onChange={() => toggleServiceAssignment(service.id, assigned)}
                        className="accent-teal-700"
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Horarios semanales</h2>
                  <p className="text-xs text-slate-500">
                    Puedes añadir dos bloques en el mismo día para modelar la pausa de almuerzo.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveWorkingHours}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar horarios'}
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {WEEK_DAYS.map((day) => {
                  const dayEntries = workingHours
                    .map((block, index) => ({ block, index }))
                    .filter((item) => item.block.dayOfWeek === day.dayOfWeek);

                  return (
                    <div
                      key={day.dayOfWeek}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                    >
                      <span className="w-24 pt-1 text-sm font-medium text-slate-800">
                        {day.label}
                      </span>

                      <div className="flex flex-1 flex-wrap items-center gap-2.5">
                        {dayEntries.length === 0 ? (
                          <span className="text-xs text-slate-400">Día libre</span>
                        ) : (
                          dayEntries.map(({ block, index }) => (
                            <div
                              key={index}
                              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                            >
                              <input
                                type="time"
                                value={block.startLocalTime}
                                onChange={(event) =>
                                  updateWorkingBlock(index, 'startLocalTime', event.target.value)
                                }
                                className="bg-transparent text-xs tabular-nums focus:outline-none"
                              />
                              <span className="text-xs text-slate-400">–</span>
                              <input
                                type="time"
                                value={block.endLocalTime}
                                onChange={(event) =>
                                  updateWorkingBlock(index, 'endLocalTime', event.target.value)
                                }
                                className="bg-transparent text-xs tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                aria-label="Eliminar bloque horario"
                                onClick={() => removeWorkingBlock(index)}
                                className="ml-1 text-slate-400 hover:text-rose-600"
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
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        + Bloque
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Bloqueos y feriados</h2>
              <form onSubmit={handleCreateTimeOff} className="mt-4 grid gap-3 sm:grid-cols-3">
                <input
                  type="datetime-local"
                  required
                  value={timeOffStart}
                  onChange={(event) => setTimeOffStart(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="datetime-local"
                  required
                  value={timeOffEnd}
                  onChange={(event) => setTimeOffEnd(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="text"
                  value={timeOffReason}
                  onChange={(event) => setTimeOffReason(event.target.value)}
                  placeholder="Motivo (capacitación, feriado...)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={timeOffGlobal}
                    onChange={(event) => setTimeOffGlobal(event.target.checked)}
                    className="accent-teal-700"
                  />
                  Aplica a toda la clínica
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  Registrar bloqueo
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {timeOffBlocks.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin bloqueos registrados.</p>
                ) : (
                  timeOffBlocks.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-800 tabular-nums">
                          {new Date(block.startsAt).toLocaleString('es-CO')} –{' '}
                          {new Date(block.endsAt).toLocaleString('es-CO')}
                        </span>
                        <span className="ml-2 text-slate-500">
                          {block.specialistId === null ? '(Toda la clínica)' : ''}
                          {block.reason ? ` · ${block.reason}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteTimeOff(block.id)}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        Eliminar
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
