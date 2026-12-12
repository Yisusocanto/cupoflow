'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  ALLOWED_APPOINTMENT_TRANSITIONS,
  availabilityResponseSchema,
  type AppointmentStatus,
  type AvailabilityResponse,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import {
  APPOINTMENT_STATUS_META,
  formatCurrency,
  formatTimeInZone,
  getMinutesInZone,
  getTodayDateInZone,
  shiftLocalDate,
} from '@/lib/format';
import type {
  StaffAppointment,
  StaffCustomer,
  StaffService,
  StaffSpecialist,
} from '@/lib/staff-api';

const START_HOUR = 8;
const END_HOUR = 19;
const PIXELS_PER_MINUTE = 1.2;
const TIMELINE_HEIGHT = (END_HOUR - START_HOUR) * 60 * PIXELS_PER_MINUTE;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

const TRANSITION_LABELS: Partial<Record<AppointmentStatus, { label: string; style: string }>> = {
  CONFIRMED: {
    label: 'Confirmar',
    style: 'bg-emerald-700 text-white hover:bg-emerald-800',
  },
  IN_PROGRESS: {
    label: 'Iniciar atención',
    style: 'bg-teal-700 text-white hover:bg-teal-800',
  },
  COMPLETED: {
    label: 'Completar',
    style: 'bg-slate-800 text-white hover:bg-slate-900',
  },
  NO_SHOW: {
    label: 'Marcar No-Show',
    style: 'border border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100',
  },
  CANCELLED: {
    label: 'Cancelar',
    style: 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50',
  },
};

function getInitialAgendaDate(timezone: string): string {
  let candidate = shiftLocalDate(getTodayDateInZone(timezone), 1);
  for (let i = 0; i < 4; i += 1) {
    const day = new Date(`${candidate}T12:00:00Z`).getUTCDay();
    if (day !== 0 && day !== 6) {
      return candidate;
    }
    candidate = shiftLocalDate(candidate, 1);
  }
  return candidate;
}

function getLocalDateKey(isoString: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(isoString));

  const year = parts.find((part) => part.type === 'year')?.value ?? '2026';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function TimelineBoard() {
  const { tenant, request } = useAuth();
  const timezone = tenant?.timezone ?? 'America/Bogota';
  const todayInZone = useMemo(() => getTodayDateInZone(timezone), [timezone]);

  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialAgendaDate(timezone));
  const [showCancelled, setShowCancelled] = useState(false);

  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<AppointmentStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [newSpecId, setNewSpecId] = useState('');
  const [newServiceId, setNewServiceId] = useState('');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newStartsAt, setNewStartsAt] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [modalAvailability, setModalAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingModalSlots, setLoadingModalSlots] = useState(false);
  const [creatingAppt, setCreatingAppt] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const fromIso = `${shiftLocalDate(selectedDate, -1)}T00:00:00.000Z`;
    const toIso = `${shiftLocalDate(selectedDate, 2)}T00:00:00.000Z`;

    try {
      const [specsData, servicesData, customersData, appointmentsData] = await Promise.all([
        request<StaffSpecialist[]>('/specialists'),
        request<StaffService[]>('/services'),
        request<StaffCustomer[]>('/customers'),
        request<StaffAppointment[]>(
          `/appointments?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`,
        ),
      ]);

      setSpecialists(specsData.filter((item) => item.isActive));
      setServices(servicesData.filter((item) => item.isActive));
      setCustomers(customersData);
      setAppointments(appointmentsData);
    } catch (error) {
      setLoadError(
        error instanceof ApiError ? error.message : 'No pudimos cargar la agenda del día.',
      );
    } finally {
      setLoading(false);
    }
  }, [request, selectedDate]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const dayAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      if (getLocalDateKey(appt.startsAt, timezone) !== selectedDate) {
        return false;
      }
      if (!showCancelled && (appt.status === 'CANCELLED' || appt.status === 'EXPIRED')) {
        return false;
      }
      return true;
    });
  }, [appointments, selectedDate, showCancelled, timezone]);

  const selectedAppointment = useMemo(
    () => appointments.find((item) => item.id === selectedAppointmentId) ?? null,
    [appointments, selectedAppointmentId],
  );

  const handleStatusChange = async (appointmentId: string, nextStatus: AppointmentStatus) => {
    setUpdatingStatus(nextStatus);
    setActionError(null);

    try {
      const updated = await request<StaffAppointment>(`/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setAppointments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No se pudo actualizar el estado de la cita.',
      );
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openCreateModal = () => {
    const firstSpec = specialists[0];
    const firstAssignedServiceId = firstSpec?.specialistServices[0]?.serviceId ?? services[0]?.id ?? '';
    setNewSpecId(firstSpec?.id ?? '');
    setNewServiceId(firstAssignedServiceId);
    setNewCustomerId(customers[0]?.id ?? '');
    setNewStartsAt('');
    setNewNotes('');
    setCreateError(null);
    dialogRef.current?.showModal();
  };

  const closeCreateModal = () => {
    dialogRef.current?.close();
  };

  const selectedModalSpecialist = useMemo(
    () => specialists.find((item) => item.id === newSpecId) ?? null,
    [newSpecId, specialists],
  );

  const modalEligibleServices = useMemo(() => {
    if (!selectedModalSpecialist) {
      return services;
    }
    const allowedIds = new Set(
      selectedModalSpecialist.specialistServices.map((link) => link.serviceId),
    );
    return services.filter((service) => allowedIds.has(service.id));
  }, [selectedModalSpecialist, services]);

  useEffect(() => {
    if (
      modalEligibleServices.length > 0 &&
      !modalEligibleServices.some((item) => item.id === newServiceId)
    ) {
      setNewServiceId(modalEligibleServices[0]?.id ?? '');
    }
  }, [modalEligibleServices, newServiceId]);

  const loadModalSlots = useCallback(async () => {
    if (!newSpecId || !newServiceId || !selectedDate) {
      setModalAvailability(null);
      return;
    }

    setLoadingModalSlots(true);
    try {
      const params = new URLSearchParams({
        date: selectedDate,
        serviceId: newServiceId,
        specialistId: newSpecId,
      });
      const raw = await request<unknown>(`/availability?${params.toString()}`);
      const parsed = availabilityResponseSchema.safeParse(raw);
      if (parsed.success) {
        setModalAvailability(parsed.data);
        const firstStart = parsed.data.specialists[0]?.slots[0]?.startsAt ?? '';
        setNewStartsAt(firstStart);
      }
    } catch {
      setModalAvailability(null);
    } finally {
      setLoadingModalSlots(false);
    }
  }, [newServiceId, newSpecId, request, selectedDate]);

  useEffect(() => {
    if (dialogRef.current?.open) {
      void loadModalSlots();
    }
  }, [loadModalSlots]);

  const handleCreateAppointment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newSpecId || !newServiceId || !newCustomerId || !newStartsAt) {
      return;
    }

    setCreatingAppt(true);
    setCreateError(null);

    try {
      const created = await request<StaffAppointment>('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          specialistId: newSpecId,
          serviceId: newServiceId,
          customerId: newCustomerId,
          startsAt: newStartsAt,
          notes: newNotes.trim() ? newNotes.trim() : undefined,
        }),
      });
      setAppointments((prev) => [...prev, created]);
      setSelectedAppointmentId(created.id);
      closeCreateModal();
    } catch (error) {
      setCreateError(
        error instanceof ApiError ? error.message : 'No fue posible agendar la cita.',
      );
      void loadModalSlots();
    } finally {
      setCreatingAppt(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Agenda operativa</h1>
          <p className="text-sm text-slate-500">
            Timeline por especialista con visualización de buffers de limpieza
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              aria-label="Día anterior"
              onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, -1))}
              className="p-2 text-slate-600 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              aria-label="Fecha de agenda"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="border-x border-slate-200 px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:outline-none"
            />
            <button
              type="button"
              aria-label="Día siguiente"
              onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, 1))}
              className="p-2 text-slate-600 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate(todayInZone)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Hoy
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(event) => setShowCancelled(event.target.checked)}
              className="accent-teal-700"
            />
            Mostrar canceladas
          </label>

          <button
            type="button"
            onClick={() => void loadBoard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>

          <button
            type="button"
            onClick={() => {
              openCreateModal();
              void loadModalSlots();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva cita
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {loadError}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Cargando agenda...</div>
          ) : specialists.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No hay especialistas activos registrados.
            </div>
          ) : (
            <div className="min-w-[680px]">
              <div
                className="grid border-b border-slate-200 bg-slate-50"
                style={{
                  gridTemplateColumns: `68px repeat(${specialists.length}, minmax(180px, 1fr))`,
                }}
              >
                <div className="px-3 py-3 text-xs font-medium text-slate-500">Hora</div>
                {specialists.map((spec) => {
                  const count = dayAppointments.filter(
                    (appt) => appt.specialistId === spec.id,
                  ).length;
                  return (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between border-l border-slate-200 px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: spec.colorHex }}
                        />
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {spec.name}
                        </span>
                      </div>
                      <span className="ml-2 rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: `68px repeat(${specialists.length}, minmax(180px, 1fr))`,
                  height: `${TIMELINE_HEIGHT}px`,
                }}
              >
                <div className="relative border-r border-slate-200 bg-white">
                  {HOURS.slice(0, -1).map((hour, index) => (
                    <div
                      key={hour}
                      className="absolute right-0 left-0 border-b border-slate-100 pr-2 text-right text-xs text-slate-400 tabular-nums"
                      style={{
                        top: `${index * 60 * PIXELS_PER_MINUTE}px`,
                        height: `${60 * PIXELS_PER_MINUTE}px`,
                      }}
                    >
                      <span className="relative -top-2 bg-white px-1">
                        {String(hour).padStart(2, '0')}:00
                      </span>
                    </div>
                  ))}
                </div>

                {specialists.map((spec) => {
                  const specAppointments = dayAppointments.filter(
                    (appt) => appt.specialistId === spec.id,
                  );

                  return (
                    <div key={spec.id} className="relative border-l border-slate-200">
                      {HOURS.slice(0, -1).map((hour, index) => (
                        <div
                          key={hour}
                          className="pointer-events-none absolute right-0 left-0 border-b border-slate-100"
                          style={{
                            top: `${index * 60 * PIXELS_PER_MINUTE}px`,
                            height: `${60 * PIXELS_PER_MINUTE}px`,
                          }}
                        />
                      ))}

                      {specAppointments.map((appt) => {
                        const startMin = getMinutesInZone(appt.startsAt, timezone);
                        const endMin = getMinutesInZone(appt.endsAt, timezone);
                        const blockedEndMin = getMinutesInZone(appt.blockedEndsAt, timezone);

                        const clippedStart = Math.max(START_HOUR * 60, startMin);
                        const clippedEnd = Math.min(END_HOUR * 60, blockedEndMin);
                        if (clippedEnd <= clippedStart) {
                          return null;
                        }

                        const topPx = (clippedStart - START_HOUR * 60) * PIXELS_PER_MINUTE;
                        const totalHeight = Math.max(
                          32,
                          (clippedEnd - clippedStart) * PIXELS_PER_MINUTE,
                        );
                        const serviceDuration = Math.max(1, endMin - startMin);
                        const blockedDuration = Math.max(serviceDuration, blockedEndMin - startMin);
                        const servicePercent = Math.round(
                          (serviceDuration / blockedDuration) * 100,
                        );
                        const bufferMinutes = blockedDuration - serviceDuration;
                        const statusMeta = APPOINTMENT_STATUS_META[appt.status];
                        const isSelected = appt.id === selectedAppointmentId;

                        return (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={() => {
                              setSelectedAppointmentId(appt.id);
                              setActionError(null);
                            }}
                            style={{
                              top: `${topPx}px`,
                              height: `${totalHeight}px`,
                              borderLeftColor: spec.colorHex,
                            }}
                            className={`absolute right-1.5 left-1.5 flex flex-col overflow-hidden rounded-lg border border-l-4 text-left shadow-xs transition ${
                              isSelected
                                ? 'border-teal-700 bg-teal-50 ring-2 ring-teal-600/30'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div
                              className="flex min-h-0 flex-col justify-between px-2.5 py-1.5"
                              style={{ height: `${servicePercent}%` }}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-xs font-semibold text-slate-900">
                                  {appt.customer.fullName}
                                </span>
                                <span className="shrink-0 text-[11px] text-slate-500 tabular-nums">
                                  {formatTimeInZone(appt.startsAt, timezone)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-[11px] text-slate-600">
                                  {appt.service.name}
                                </span>
                                <span
                                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>
                            </div>

                            {bufferMinutes > 0 ? (
                              <div
                                className="flex items-center border-t border-dashed border-slate-300 bg-slate-100/80 px-2.5 text-[10px] font-medium text-slate-500 tabular-nums"
                                style={{ height: `${100 - servicePercent}%` }}
                              >
                                Limpieza +{bufferMinutes}m
                              </div>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          {selectedAppointment ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs text-slate-500">Cita seleccionada</p>
                  <h2 className="text-base font-semibold text-slate-900">
                    {selectedAppointment.customer.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {selectedAppointment.customer.phone}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${APPOINTMENT_STATUS_META[selectedAppointment.status].badgeClass}`}
                >
                  {APPOINTMENT_STATUS_META[selectedAppointment.status].label}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Servicio</span>
                  <span className="font-medium text-slate-900">
                    {selectedAppointment.service.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Especialista</span>
                  <span className="font-medium text-slate-900">
                    {selectedAppointment.specialist.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Atención</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {formatTimeInZone(selectedAppointment.startsAt, timezone)} –{' '}
                    {formatTimeInZone(selectedAppointment.endsAt, timezone)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bloqueo con buffer</span>
                  <span className="font-medium text-slate-700 tabular-nums">
                    hasta {formatTimeInZone(selectedAppointment.blockedEndsAt, timezone)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Valor</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(
                      selectedAppointment.priceCentsSnapshot,
                      selectedAppointment.currency,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500">Score de confiabilidad</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                      selectedAppointment.customer.reliabilityScore < 60
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {selectedAppointment.customer.reliabilityScore}/100
                  </span>
                </div>
              </div>

              {selectedAppointment.customer.reliabilityScore < 60 ? (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Paciente con historial de ausencias. Recomendado solicitar confirmación previa o
                    anticipo.
                  </span>
                </div>
              ) : null}

              {selectedAppointment.notes ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  {selectedAppointment.notes}
                </div>
              ) : null}

              {actionError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                  {actionError}
                </div>
              ) : null}

              <div className="space-y-2 border-t border-slate-200 pt-4">
                <p className="text-xs font-medium text-slate-500">Acciones de estado</p>
                {ALLOWED_APPOINTMENT_TRANSITIONS[selectedAppointment.status].length === 0 ? (
                  <p className="text-xs text-slate-500">Estado terminal sin acciones pendientes.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {ALLOWED_APPOINTMENT_TRANSITIONS[selectedAppointment.status].map(
                      (nextStatus) => {
                        const meta = TRANSITION_LABELS[nextStatus];
                        if (!meta) {
                          return null;
                        }
                        return (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={updatingStatus !== null}
                            onClick={() => handleStatusChange(selectedAppointment.id, nextStatus)}
                            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition disabled:opacity-60 ${meta.style}`}
                          >
                            {updatingStatus === nextStatus ? 'Actualizando...' : meta.label}
                          </button>
                        );
                      },
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              Selecciona una cita en el timeline para ver el detalle y actualizar su estado.
            </div>
          )}
        </aside>
      </div>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="create-appointment-title"
        className="m-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h1 id="create-appointment-title" className="text-base font-semibold text-slate-900">
            Agendar cita desde recepción
          </h1>
          <button
            type="button"
            aria-label="Cerrar diálogo"
            onClick={closeCreateModal}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreateAppointment} className="mt-5 space-y-4">
          <div>
            <label htmlFor="modal-specialist" className="block text-xs font-medium text-slate-700">
              Especialista
            </label>
            <select
              id="modal-specialist"
              value={newSpecId}
              onChange={(event) => setNewSpecId(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {specialists.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="modal-service" className="block text-xs font-medium text-slate-700">
              Servicio
            </label>
            <select
              id="modal-service"
              value={newServiceId}
              onChange={(event) => setNewServiceId(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {modalEligibleServices.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} ({service.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="modal-customer" className="block text-xs font-medium text-slate-700">
              Paciente
            </label>
            <select
              id="modal-customer"
              value={newCustomerId}
              onChange={(event) => setNewCustomerId(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.fullName} · {customer.phone} (Score {customer.reliabilityScore})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="modal-slot" className="block text-xs font-medium text-slate-700">
              Horario disponible ({selectedDate})
            </label>
            {loadingModalSlots ? (
              <p className="mt-1.5 text-xs text-slate-500">Buscando huecos...</p>
            ) : (
              <select
                id="modal-slot"
                required
                value={newStartsAt}
                onChange={(event) => setNewStartsAt(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900"
              >
                {(modalAvailability?.specialists[0]?.slots ?? []).length === 0 ? (
                  <option value="">Sin horarios disponibles este día</option>
                ) : (
                  (modalAvailability?.specialists[0]?.slots ?? []).map((slot) => (
                    <option key={slot.startsAt} value={slot.startsAt}>
                      {formatTimeInZone(slot.startsAt, timezone)} –{' '}
                      {formatTimeInZone(slot.endsAt, timezone)}
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          <div>
            <label htmlFor="modal-notes" className="block text-xs font-medium text-slate-700">
              Notas (opcional)
            </label>
            <input
              id="modal-notes"
              type="text"
              value={newNotes}
              onChange={(event) => setNewNotes(event.target.value)}
              placeholder="Indicaciones de recepción..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {createError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {createError}
            </div>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeCreateModal}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingAppt || !newStartsAt}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {creatingAppt ? 'Guardando...' : 'Agendar cita'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
