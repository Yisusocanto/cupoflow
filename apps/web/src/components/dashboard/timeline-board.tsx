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
import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  ALLOWED_APPOINTMENT_TRANSITIONS,
  availabilityResponseSchema,
  getRolePermissions,
  type AppointmentStatus,
  type AvailabilityResponse,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { SkeletonBox, TimelineSkeleton } from '@/components/ui/skeletons';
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
const PIXELS_PER_MINUTE = 1.25;
const TIMELINE_HEIGHT = (END_HOUR - START_HOUR) * 60 * PIXELS_PER_MINUTE;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

const TRANSITION_LABELS: Partial<Record<AppointmentStatus, { label: string; style: string }>> = {
  CONFIRMED: {
    label: 'Confirmar asistencia',
    style:
      'bg-[var(--cf-emerald)] text-white hover:brightness-110 shadow-[var(--cf-shadow-rest)]',
  },
  COMPLETED: {
    label: 'Marcar como completada',
    style:
      'bg-[var(--cf-ink)] text-[var(--cf-surface)] hover:opacity-90 shadow-[var(--cf-shadow-rest)]',
  },
  NO_SHOW: {
    label: 'Marcar No-Show',
    style:
      'border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] hover:brightness-95',
  },
  CANCELLED: {
    label: 'Cancelar cita',
    style:
      'border border-[var(--cf-danger)]/40 bg-[var(--cf-danger-soft)] text-[var(--cf-danger)] hover:brightness-95',
  },
};

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-2 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none';

function getInitialAgendaDate(timezone: string): string {
  let candidate = getTodayDateInZone(timezone);
  const day = new Date(`${candidate}T12:00:00Z`).getUTCDay();
  if (day === 0) {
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
  const { user, tenant, request } = useAuth();
  const permissions = getRolePermissions(user?.role);
  const isSpecialist = permissions.isSpecialistOnly;
  const canManageAppointments = permissions.canManageAppointments;
  const timezone = tenant?.timezone ?? 'America/Caracas';
  const currency = tenant?.currency ?? 'USD';
  const todayInZone = useMemo(() => getTodayDateInZone(timezone), [timezone]);

  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialAgendaDate(timezone));
  const [specialistFilter, setSpecialistFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);

  const [specialists, setSpecialists] = useState<StaffSpecialist[]>([]);
  const [services, setServices] = useState<StaffService[]>([]);
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [overdueAppointments, setOverdueAppointments] = useState<StaffAppointment[]>([]);
  const [overdueActionId, setOverdueActionId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number>(() =>
    getMinutesInZone(new Date().toISOString(), timezone),
  );

  const detailDialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<AppointmentStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedManageLink, setCopiedManageLink] = useState(false);

  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleSpecId, setRescheduleSpecId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStartsAt, setRescheduleStartsAt] = useState('');
  const [rescheduleAvailability, setRescheduleAvailability] =
    useState<AvailabilityResponse | null>(null);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);
  const [savingReschedule, setSavingReschedule] = useState(false);

  const createDialogRef = useRef<HTMLDialogElement | null>(null);
  const [newSpecId, setNewSpecId] = useState('');
  const [newServiceId, setNewServiceId] = useState('');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newStartsAt, setNewStartsAt] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [modalAvailability, setModalAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingModalSlots, setLoadingModalSlots] = useState(false);
  const [creatingAppt, setCreatingAppt] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    const syncClock = () => setNowMinutes(getMinutesInZone(new Date().toISOString(), timezone));
    syncClock();
    const interval = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(interval);
  }, [timezone]);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const fromIso = `${shiftLocalDate(selectedDate, -1)}T00:00:00.000Z`;
    const toIso = `${shiftLocalDate(selectedDate, 2)}T00:00:00.000Z`;
    const overdueFromIso = `${shiftLocalDate(todayInZone, -7)}T00:00:00.000Z`;
    const overdueToIso = `${shiftLocalDate(todayInZone, 1)}T00:00:00.000Z`;

    try {
      const [specsData, appointmentsData, recentAppointments, servicesData, customersData] =
        await Promise.all([
          request<StaffSpecialist[]>('/specialists'),
          request<StaffAppointment[]>(
            `/appointments?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`,
          ),
          request<StaffAppointment[]>(
            `/appointments?from=${encodeURIComponent(overdueFromIso)}&to=${encodeURIComponent(overdueToIso)}`,
          ),
          canManageAppointments ? request<StaffService[]>('/services') : Promise.resolve([]),
          canManageAppointments ? request<StaffCustomer[]>('/customers') : Promise.resolve([]),
        ]);

      const nowMs = Date.now();
      const unclosed = recentAppointments
        .filter(
          (appt) =>
            new Date(appt.endsAt).getTime() < nowMs &&
            (appt.status === 'PENDING' ||
              appt.status === 'CONFIRMED' ||
              appt.status === 'IN_PROGRESS'),
        )
        .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());

      setSpecialists(specsData.filter((item) => item.isActive));
      setServices(servicesData.filter((item) => item.isActive));
      setCustomers(customersData);
      setAppointments(appointmentsData);
      setOverdueAppointments(unclosed);
    } catch (error) {
      setLoadError(
        error instanceof ApiError ? error.message : 'No pudimos cargar la agenda del día.',
      );
    } finally {
      setLoading(false);
    }
  }, [canManageAppointments, request, selectedDate, todayInZone]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const allDateAppointments = useMemo(() => {
    return appointments.filter(
      (appt) => getLocalDateKey(appt.startsAt, timezone) === selectedDate,
    );
  }, [appointments, selectedDate, timezone]);

  const dayPulse = useMemo(() => {
    const activeNonCancelled = allDateAppointments.filter(
      (appt) => appt.status !== 'CANCELLED' && appt.status !== 'EXPIRED',
    );
    const confirmedOrDone = activeNonCancelled.filter(
      (appt) =>
        appt.status === 'CONFIRMED' ||
        appt.status === 'IN_PROGRESS' ||
        appt.status === 'COMPLETED',
    ).length;
    const pendingCount = activeNonCancelled.filter((appt) => appt.status === 'PENDING').length;
    const revenueCents = activeNonCancelled.reduce(
      (sum, appt) => sum + appt.priceCentsSnapshot,
      0,
    );
    return {
      totalCount: activeNonCancelled.length,
      confirmedOrDone,
      pendingCount,
      revenueCents,
    };
  }, [allDateAppointments]);

  const filteredAppointments = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return allDateAppointments.filter((appt) => {
      if (!showCancelled && (appt.status === 'CANCELLED' || appt.status === 'EXPIRED')) {
        return false;
      }
      if (specialistFilter !== 'all' && appt.specialistId !== specialistFilter) {
        return false;
      }
      if (statusFilter !== 'all' && appt.status !== statusFilter) {
        return false;
      }
      if (needle) {
        const matchesName = appt.customer.fullName.toLowerCase().includes(needle);
        const matchesPhone = appt.customer.phone.toLowerCase().includes(needle);
        if (!matchesName && !matchesPhone) {
          return false;
        }
      }
      return true;
    });
  }, [
    allDateAppointments,
    searchQuery,
    showCancelled,
    specialistFilter,
    statusFilter,
  ]);

  const visibleSpecialists = useMemo(() => {
    if (specialistFilter === 'all') {
      return specialists;
    }
    return specialists.filter((spec) => spec.id === specialistFilter);
  }, [specialistFilter, specialists]);

  const selectedAppointment = useMemo(
    () => appointments.find((item) => item.id === selectedAppointmentId) ?? null,
    [appointments, selectedAppointmentId],
  );

  const openAppointmentDrawer = (appt: StaffAppointment) => {
    setSelectedAppointmentId(appt.id);
    setNotesDraft(appt.notes ?? '');
    setActionError(null);
    setCopiedManageLink(false);
    setRescheduling(false);
    setRescheduleSpecId(appt.specialistId);
    setRescheduleDate(getLocalDateKey(appt.startsAt, timezone));
    setRescheduleStartsAt('');
    detailDialogRef.current?.showModal();
  };

  const closeAppointmentDrawer = () => {
    detailDialogRef.current?.close();
    setRescheduling(false);
  };

  const copyManageLink = async (publicToken: string) => {
    try {
      const url = `${window.location.origin}/manage/${publicToken}`;
      await navigator.clipboard.writeText(url);
      setCopiedManageLink(true);
      window.setTimeout(() => setCopiedManageLink(false), 2200);
    } catch {
      setActionError('No pudimos copiar el enlace al portapapeles.');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedAppointment) {
      return;
    }
    setSavingNotes(true);
    setActionError(null);
    try {
      const updated = await request<StaffAppointment>(
        `/appointments/${selectedAppointment.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            notes: notesDraft.trim() ? notesDraft.trim() : null,
          }),
        },
      );
      setAppointments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No pudimos guardar las notas.',
      );
    } finally {
      setSavingNotes(false);
    }
  };

  const loadRescheduleSlots = useCallback(async () => {
    if (!rescheduling || !selectedAppointment || !rescheduleSpecId || !rescheduleDate) {
      setRescheduleAvailability(null);
      return;
    }
    setLoadingRescheduleSlots(true);
    try {
      const params = new URLSearchParams({
        date: rescheduleDate,
        serviceId: selectedAppointment.serviceId,
        specialistId: rescheduleSpecId,
      });
      const raw = await request<unknown>(`/availability?${params.toString()}`);
      const parsed = availabilityResponseSchema.safeParse(raw);
      if (parsed.success) {
        setRescheduleAvailability(parsed.data);
        setRescheduleStartsAt(parsed.data.specialists[0]?.slots[0]?.startsAt ?? '');
      }
    } catch {
      setRescheduleAvailability(null);
    } finally {
      setLoadingRescheduleSlots(false);
    }
  }, [request, rescheduleDate, rescheduleSpecId, rescheduling, selectedAppointment]);

  useEffect(() => {
    void loadRescheduleSlots();
  }, [loadRescheduleSlots]);

  const handleConfirmReschedule = async () => {
    if (!selectedAppointment || !rescheduleSpecId || !rescheduleStartsAt) {
      return;
    }
    setSavingReschedule(true);
    setActionError(null);
    try {
      const updated = await request<StaffAppointment>(
        `/appointments/${selectedAppointment.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            specialistId: rescheduleSpecId,
            startsAt: rescheduleStartsAt,
          }),
        },
      );
      setAppointments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setRescheduling(false);
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No fue posible reprogramar la cita.',
      );
      void loadRescheduleSlots();
    } finally {
      setSavingReschedule(false);
    }
  };

  const handleStatusChange = async (appointmentId: string, nextStatus: AppointmentStatus) => {
    setUpdatingStatus(nextStatus);
    setOverdueActionId(appointmentId);
    setActionError(null);

    try {
      const updated = await request<StaffAppointment>(`/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setAppointments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setOverdueAppointments((prev) =>
        prev.filter(
          (item) =>
            item.id !== updated.id ||
            updated.status === 'PENDING' ||
            updated.status === 'CONFIRMED' ||
            updated.status === 'IN_PROGRESS',
        ),
      );
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No se pudo actualizar el estado de la cita.',
      );
    } finally {
      setUpdatingStatus(null);
      setOverdueActionId(null);
    }
  };

  const openCreateModal = (preferredSpecId?: string) => {
    const targetSpec =
      specialists.find((s) => s.id === preferredSpecId) ?? specialists[0];
    const firstAssignedServiceId =
      targetSpec?.specialistServices[0]?.serviceId ?? services[0]?.id ?? '';
    setNewSpecId(targetSpec?.id ?? '');
    setNewServiceId(firstAssignedServiceId);
    setNewCustomerId(customers[0]?.id ?? '');
    setNewStartsAt('');
    setNewNotes('');
    setCreateError(null);
    createDialogRef.current?.showModal();
  };

  const closeCreateModal = () => {
    createDialogRef.current?.close();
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
    if (createDialogRef.current?.open) {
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
      closeCreateModal();
      openAppointmentDrawer(created);
    } catch (error) {
      setCreateError(
        error instanceof ApiError ? error.message : 'No fue posible agendar la cita.',
      );
      void loadModalSlots();
    } finally {
      setCreatingAppt(false);
    }
  };

  const showNowLine =
    selectedDate === todayInZone && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const nowLineTopPx = (nowMinutes - START_HOUR * 60) * PIXELS_PER_MINUTE;

  const eligibleRescheduleSpecialists = useMemo(() => {
    if (!selectedAppointment) {
      return specialists;
    }
    return specialists.filter((spec) =>
      spec.specialistServices.some((link) => link.serviceId === selectedAppointment.serviceId),
    );
  }, [selectedAppointment, specialists]);

  if (loading && specialists.length === 0 && appointments.length === 0) {
    return <TimelineSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cf-kicker">{isSpecialist ? 'Mi jornada' : 'Agenda operativa'}</span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {isSpecialist ? 'Mi agenda diaria' : 'Operación diaria por especialista'}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            {isSpecialist
              ? 'Consulta tus citas asignadas y márcalas como completadas o no-show al finalizar'
              : 'Haz clic en cualquier cita para editar notas, reprogramar o confirmar asistencia'}
          </p>
        </div>

        {canManageAppointments ? (
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva cita</span>
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Citas del día
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {dayPulse.totalCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            Confirmadas / atendidas
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {dayPulse.confirmedOrDone}
          </p>
        </div>
        <div
          className={`cf-card rounded-[20px] border p-4.5 ${
            dayPulse.pendingCount > 0
              ? 'border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)]/50'
              : 'border-[var(--cf-border)]'
          }`}
        >
          <p
            className={`font-mono text-[11px] uppercase tracking-wider ${
              dayPulse.pendingCount > 0 ? 'text-[var(--cf-solar)]' : 'text-[var(--cf-ink-3)]'
            }`}
          >
            Por confirmar
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {dayPulse.pendingCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            Facturación estimada hoy
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {formatCurrency(dayPulse.revenueCents, currency)}
          </p>
        </div>
      </div>

      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--cf-border)] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)]">
            <button
              type="button"
              aria-label="Día anterior"
              onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, -1))}
              className="p-2 text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              aria-label="Fecha de agenda"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="border-x border-[var(--cf-border)] bg-transparent px-3 py-1 font-mono text-xs text-[var(--cf-ink)] tabular-nums focus:outline-none"
            />
            <button
              type="button"
              aria-label="Día siguiente"
              onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, 1))}
              className="p-2 text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate(todayInZone)}
            className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
          >
            Hoy
          </button>

          {canManageAppointments ? (
            <select
              aria-label="Filtrar por especialista"
              value={specialistFilter}
              onChange={(event) => setSpecialistFilter(event.target.value)}
              className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none"
            >
              <option value="all">Todos los especialistas</option>
              {specialists.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name}
                </option>
              ))}
            </select>
          ) : null}

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none"
          >
            <option value="all">Todos los estados</option>
            <option value="PENDING">Por confirmar</option>
            <option value="CONFIRMED">Confirmadas</option>
            <option value="COMPLETED">Completadas</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filtrar cliente..."
              className="w-48 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cf-ink-2)]">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(event) => setShowCancelled(event.target.checked)}
            />
            Canceladas
          </label>

          <button
            type="button"
            onClick={() => void loadBoard()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cf-ink)] hover:bg-[var(--cf-surface-2)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {overdueAppointments.length > 0 ? (
        <section className="rounded-[20px] border border-[var(--cf-solar)]/45 bg-[var(--cf-solar-soft)]/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-solar)]" />
              <div>
                <p className="font-display text-sm font-semibold text-[var(--cf-ink)]">
                  {overdueAppointments.length}{' '}
                  {overdueAppointments.length === 1
                    ? 'cita pasada pendiente de cierre'
                    : 'citas pasadas pendientes de cierre'}
                </p>
                <p className="mt-0.5 text-xs text-[var(--cf-ink-2)]">
                  Estas citas ya superaron su hora de fin y aún figuran abiertas. Márcalas como
                  completadas o no-show para mantener tus ingresos y confiabilidad al día.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
            {overdueAppointments.slice(0, 4).map((appt) => (
              <div
                key={appt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => openAppointmentDrawer(appt)}
                  className="min-w-0 flex-1 text-left hover:underline"
                >
                  <p className="truncate font-semibold text-[var(--cf-ink)]">
                    {appt.customer.fullName} · {appt.service.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--cf-ink-2)] tabular-nums">
                    {getLocalDateKey(appt.startsAt, timezone)}{' '}
                    {formatTimeInZone(appt.startsAt, timezone)} · {appt.specialist.name}
                  </p>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  {appt.status === 'CONFIRMED' || appt.status === 'IN_PROGRESS' ? (
                    <>
                      <button
                        type="button"
                        disabled={overdueActionId === appt.id}
                        onClick={() => void handleStatusChange(appt.id, 'COMPLETED')}
                        className="rounded-full bg-[var(--cf-emerald)] px-2.5 py-1 font-mono text-[10px] font-medium text-white disabled:opacity-60"
                      >
                        Completada
                      </button>
                      {appt.status === 'CONFIRMED' ? (
                        <button
                          type="button"
                          disabled={overdueActionId === appt.id}
                          onClick={() => void handleStatusChange(appt.id, 'NO_SHOW')}
                          className="rounded-full border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-solar)] disabled:opacity-60"
                        >
                          No-Show
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={overdueActionId === appt.id}
                      onClick={() => void handleStatusChange(appt.id, 'CONFIRMED')}
                      className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-ink)] disabled:opacity-60"
                    >
                      Confirmar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {loadError ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {loadError}
        </div>
      ) : null}

      <div className="cf-plate overflow-x-auto rounded-[22px] border border-[var(--cf-border)]">
        {loading ? (
          <div className="space-y-3 p-6">
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-[440px] w-full" />
          </div>
        ) : visibleSpecialists.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--cf-ink-2)]">
            No hay especialistas activos registrados.
          </div>
        ) : (
          <div className="min-w-[680px]">
            <div
              className="grid border-b border-[var(--cf-border)] bg-[var(--cf-surface-2)]/80"
              style={{
                gridTemplateColumns: `68px repeat(${visibleSpecialists.length}, minmax(200px, 1fr))`,
              }}
            >
              <div className="px-3 py-3 font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Hora
              </div>
              {visibleSpecialists.map((spec) => {
                const count = filteredAppointments.filter(
                  (appt) => appt.specialistId === spec.id,
                ).length;
                return (
                  <div
                    key={spec.id}
                    className="flex items-center justify-between border-l border-[var(--cf-border)] px-3.5 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: spec.colorHex }}
                      />
                      <span className="truncate text-sm font-semibold text-[var(--cf-ink)]">
                        {spec.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--cf-ink-2)] tabular-nums">
                        {count}
                      </span>
                      {canManageAppointments ? (
                        <button
                          type="button"
                          title={`Agendar con ${spec.name}`}
                          aria-label={`Agendar con ${spec.name}`}
                          onClick={() => openCreateModal(spec.id)}
                          className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] p-1 text-[var(--cf-ink-2)] hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className="relative grid"
              style={{
                gridTemplateColumns: `68px repeat(${visibleSpecialists.length}, minmax(200px, 1fr))`,
                height: `${TIMELINE_HEIGHT}px`,
              }}
            >
              {showNowLine ? (
                <div
                  aria-hidden="true"
                  style={{ top: `${nowLineTopPx}px` }}
                  className="pointer-events-none absolute right-0 left-[68px] z-20 flex items-center"
                >
                  <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[var(--cf-solar)] shadow-[0_0_0_3px_var(--cf-solar-soft)]" />
                  <span className="h-px flex-1 bg-[var(--cf-solar)]" />
                </div>
              ) : null}

              <div className="relative border-r border-[var(--cf-border)] bg-[var(--cf-surface)]">
                {HOURS.slice(0, -1).map((hour, index) => (
                  <div
                    key={hour}
                    className="absolute right-0 left-0 border-b border-[var(--cf-border)] pr-2.5 text-right font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums"
                    style={{
                      top: `${index * 60 * PIXELS_PER_MINUTE}px`,
                      height: `${60 * PIXELS_PER_MINUTE}px`,
                    }}
                  >
                    <span className="relative -top-2 bg-[var(--cf-surface)] px-1">
                      {String(hour).padStart(2, '0')}:00
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute right-0 left-3 top-1/2 border-b border-dashed border-[var(--cf-border)]"
                    />
                  </div>
                ))}
              </div>

              {visibleSpecialists.map((spec) => {
                const specAppointments = filteredAppointments.filter(
                  (appt) => appt.specialistId === spec.id,
                );

                return (
                  <div key={spec.id} className="relative border-l border-[var(--cf-border)]">
                    {HOURS.slice(0, -1).map((hour, index) => (
                      <div
                        key={hour}
                        className="pointer-events-none absolute right-0 left-0 border-b border-[var(--cf-border)]"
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
                        38,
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
                          onClick={() => openAppointmentDrawer(appt)}
                          style={{
                            top: `${topPx}px`,
                            height: `${totalHeight}px`,
                            borderLeftColor: spec.colorHex,
                          }}
                          className={`absolute right-2 left-2 flex flex-col overflow-hidden rounded-xl border border-l-4 text-left transition ${
                            isSelected
                              ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)] ring-2 ring-[var(--cf-accent)]/35'
                              : 'border-[var(--cf-border-strong)] bg-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)] hover:border-[var(--cf-accent)]'
                          }`}
                        >
                          <div
                            className="flex min-h-0 flex-col justify-between px-3 py-1.5"
                            style={{ height: `${servicePercent}%` }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-[var(--cf-ink)]">
                                {appt.customer.fullName}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-[var(--cf-ink-2)] tabular-nums">
                                {formatTimeInZone(appt.startsAt, timezone)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-[11px] text-[var(--cf-ink-2)]">
                                {appt.service.name}
                              </span>
                              <span
                                className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-medium ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                          </div>

                          {bufferMinutes > 0 ? (
                            <div
                              className="cf-buffer-hatch flex items-center border-t border-dashed border-[var(--cf-border-strong)] px-3 font-mono text-[10px] font-medium text-[var(--cf-ink-3)] tabular-nums"
                              style={{ height: `${100 - servicePercent}%` }}
                            >
                              Preparación +{bufferMinutes}m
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

      <dialog
        ref={detailDialogRef}
        closedby="any"
        aria-labelledby="drawer-appointment-title"
        className="my-0 mr-0 ml-auto h-screen max-h-none w-full max-w-md overflow-y-auto border-l border-[var(--cf-border-strong)] p-6"
      >
        {selectedAppointment ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--cf-border)] pb-4">
              <div>
                <span className="cf-kicker">Detalle de cita</span>
                <h2
                  id="drawer-appointment-title"
                  className="mt-1.5 font-display text-xl font-semibold text-[var(--cf-ink)]"
                >
                  {selectedAppointment.customer.fullName}
                </h2>
                <p className="font-mono text-xs text-[var(--cf-ink-2)] tabular-nums">
                  {selectedAppointment.customer.phone}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar panel de cita"
                onClick={closeAppointmentDrawer}
                className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs font-medium ${APPOINTMENT_STATUS_META[selectedAppointment.status].badgeClass}`}
              >
                {APPOINTMENT_STATUS_META[selectedAppointment.status].label}
              </span>

              <button
                type="button"
                onClick={() => void copyManageLink(selectedAppointment.publicToken)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
              >
                {copiedManageLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                    <span>Enlace copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar enlace cliente</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Servicio</span>
                <span className="text-right font-semibold text-[var(--cf-ink)]">
                  {selectedAppointment.service.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Especialista</span>
                <span className="text-right font-semibold text-[var(--cf-ink)]">
                  {selectedAppointment.specialist.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Atención</span>
                <span className="font-mono font-semibold text-[var(--cf-ink)] tabular-nums">
                  {formatTimeInZone(selectedAppointment.startsAt, timezone)} –{' '}
                  {formatTimeInZone(selectedAppointment.endsAt, timezone)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Fin con preparación</span>
                <span className="font-mono text-[var(--cf-ink-2)] tabular-nums">
                  {formatTimeInZone(selectedAppointment.blockedEndsAt, timezone)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Tarifa</span>
                <span className="font-mono text-sm font-semibold text-[var(--cf-ink)] tabular-nums">
                  {formatCurrency(
                    selectedAppointment.priceCentsSnapshot,
                    selectedAppointment.currency,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[var(--cf-ink-2)]">Confiabilidad</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono font-semibold tabular-nums ${
                      selectedAppointment.customer.reliabilityScore < 60
                        ? 'border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]'
                        : 'border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]'
                    }`}
                  >
                    {selectedAppointment.customer.reliabilityScore}/100
                  </span>
                  {canManageAppointments ? (
                    <Link
                      href="/dashboard/customers"
                      className="font-mono text-[11px] text-[var(--cf-accent)] hover:underline"
                    >
                      Ficha
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>

            {selectedAppointment.customer.reliabilityScore < 60 ? (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-3 text-xs text-[var(--cf-ink)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
                <span>
                  Cliente con historial de ausencias. Recomendado solicitar confirmación previa o
                  abono.
                </span>
              </div>
            ) : null}

            {canManageAppointments ? (
              <div className="space-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
                <label
                  htmlFor="drawer-notes"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]"
                >
                  Notas de la cita
                </label>
                <textarea
                  id="drawer-notes"
                  rows={2}
                  maxLength={500}
                  value={notesDraft}
                  onChange={(event) => setNotesDraft(event.target.value)}
                  placeholder="Observaciones internas de recepción..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void handleSaveNotes()}
                  className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-1.5 text-xs font-medium text-[var(--cf-ink)] hover:bg-[var(--cf-surface)] disabled:opacity-60"
                >
                  {savingNotes ? 'Guardando...' : 'Guardar notas'}
                </button>
              </div>
            ) : selectedAppointment.notes ? (
              <div className="space-y-1 border-t border-dashed border-[var(--cf-border-strong)] pt-4 text-xs">
                <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  Notas de la cita
                </span>
                <p className="text-[var(--cf-ink-2)]">{selectedAppointment.notes}</p>
              </div>
            ) : null}

            {canManageAppointments &&
              (selectedAppointment.status === 'PENDING' ||
                selectedAppointment.status === 'CONFIRMED') && (
              <div className="space-y-3 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    Horario y especialista
                  </span>
                  <button
                    type="button"
                    onClick={() => setRescheduling((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] hover:underline"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>{rescheduling ? 'Cerrar reprogramación' : 'Reprogramar'}</span>
                  </button>
                </div>

                {rescheduling ? (
                  <div className="space-y-3 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                        Especialista
                      </label>
                      <select
                        value={rescheduleSpecId}
                        onChange={(event) => setRescheduleSpecId(event.target.value)}
                        className={INPUT_CLASS}
                      >
                        {eligibleRescheduleSpecialists.map((spec) => (
                          <option key={spec.id} value={spec.id}>
                            {spec.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                        Nueva fecha
                      </label>
                      <input
                        type="date"
                        min={todayInZone}
                        value={rescheduleDate}
                        onChange={(event) => setRescheduleDate(event.target.value)}
                        className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                        Horario libre
                      </label>
                      {loadingRescheduleSlots ? (
                        <p className="mt-1 font-mono text-xs text-[var(--cf-ink-2)]">
                          Buscando espacios...
                        </p>
                      ) : (
                        <select
                          value={rescheduleStartsAt}
                          onChange={(event) => setRescheduleStartsAt(event.target.value)}
                          className={`${INPUT_CLASS} font-mono text-xs tabular-nums`}
                        >
                          {(rescheduleAvailability?.specialists[0]?.slots ?? []).length === 0 ? (
                            <option value="">Sin horarios disponibles</option>
                          ) : (
                            (rescheduleAvailability?.specialists[0]?.slots ?? []).map((slot) => (
                              <option key={slot.startsAt} value={slot.startsAt}>
                                {formatTimeInZone(slot.startsAt, timezone)} –{' '}
                                {formatTimeInZone(slot.endsAt, timezone)}
                              </option>
                            ))
                          )}
                        </select>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={savingReschedule || !rescheduleStartsAt}
                      onClick={() => void handleConfirmReschedule()}
                      className="w-full rounded-full bg-[var(--cf-accent)] px-4 py-2 text-xs font-medium text-[var(--cf-accent-ink)] hover:brightness-110 disabled:opacity-60"
                    >
                      {savingReschedule ? 'Reprogramando...' : 'Guardar nuevo horario'}
                    </button>
                  </div>
                ) : null}
              </div>
            )}

            {actionError ? (
              <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                {actionError}
              </div>
            ) : null}

            <div className="space-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Cambiar estado
              </p>
              {ALLOWED_APPOINTMENT_TRANSITIONS[selectedAppointment.status].length === 0 ? (
                <p className="text-xs text-[var(--cf-ink-2)]">
                  Estado terminal sin acciones pendientes.
                </p>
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
                          className={`rounded-full px-4 py-2.5 text-xs font-medium transition disabled:opacity-60 ${meta.style}`}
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
        ) : null}
      </dialog>

      <dialog
        ref={createDialogRef}
        closedby="any"
        aria-labelledby="create-appointment-title"
        className="m-auto w-full max-w-lg rounded-[22px] border border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
          <h1
            id="create-appointment-title"
            className="font-display text-lg font-semibold text-[var(--cf-ink)]"
          >
            Agendar cita desde recepción
          </h1>
          <button
            type="button"
            aria-label="Cerrar diálogo"
            onClick={closeCreateModal}
            className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreateAppointment} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="modal-specialist"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Especialista
            </label>
            <select
              id="modal-specialist"
              value={newSpecId}
              onChange={(event) => setNewSpecId(event.target.value)}
              className={INPUT_CLASS}
            >
              {specialists.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="modal-service"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Servicio
            </label>
            <select
              id="modal-service"
              value={newServiceId}
              onChange={(event) => setNewServiceId(event.target.value)}
              className={INPUT_CLASS}
            >
              {modalEligibleServices.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} ({service.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="modal-customer"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Cliente
            </label>
            <select
              id="modal-customer"
              value={newCustomerId}
              onChange={(event) => setNewCustomerId(event.target.value)}
              className={INPUT_CLASS}
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.fullName} · {customer.phone} (Score {customer.reliabilityScore})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="modal-slot"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Horario disponible ({selectedDate})
            </label>
            {loadingModalSlots ? (
              <p className="mt-1.5 font-mono text-xs text-[var(--cf-ink-2)]">Buscando espacios...</p>
            ) : (
              <select
                id="modal-slot"
                required
                value={newStartsAt}
                onChange={(event) => setNewStartsAt(event.target.value)}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              >
                {(modalAvailability?.specialists[0]?.slots ?? []).length === 0 ? (
                  <option value="">
                    {selectedDate < todayInZone
                      ? 'Fecha pasada (selecciona hoy o futuro)'
                      : 'Sin horarios futuros disponibles este día'}
                  </option>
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
            <label
              htmlFor="modal-notes"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Notas (opcional)
            </label>
            <input
              id="modal-notes"
              type="text"
              value={newNotes}
              onChange={(event) => setNewNotes(event.target.value)}
              placeholder="Indicaciones de recepción..."
              className={INPUT_CLASS}
            />
          </div>

          {createError ? (
            <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
              {createError}
            </div>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeCreateModal}
              className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingAppt || !newStartsAt}
              className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              {creatingAppt ? 'Guardando...' : 'Agendar cita'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
