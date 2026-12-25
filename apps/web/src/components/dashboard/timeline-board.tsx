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
import { useLocale, useTranslations } from 'next-intl';
import {
  ALLOWED_APPOINTMENT_TRANSITIONS,
  availabilityResponseSchema,
  getRolePermissions,
  resolveAppLocale,
  type AppointmentStatus,
  type AvailabilityResponse,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { OnboardingChecklist } from '@/components/dashboard/onboarding-checklist';
import { CfDatePicker } from '@/components/ui/cf-date-picker';
import { CfSelect } from '@/components/ui/cf-select';
import { SkeletonBox, TimelineSkeleton } from '@/components/ui/skeletons';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import {
  formatCurrency,
  formatTimeInZone,
  getAppointmentStatusMeta,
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

const TRANSITION_STYLES: Partial<Record<AppointmentStatus, { labelKey: 'actionConfirm' | 'actionComplete' | 'actionNoShow' | 'actionCancel'; style: string }>> = {
  CONFIRMED: {
    labelKey: 'actionConfirm',
    style:
      'bg-[var(--cf-emerald)] text-white hover:brightness-110 shadow-[var(--cf-shadow-rest)]',
  },
  COMPLETED: {
    labelKey: 'actionComplete',
    style:
      'bg-[var(--cf-ink)] text-[var(--cf-surface)] hover:opacity-90 shadow-[var(--cf-shadow-rest)]',
  },
  NO_SHOW: {
    labelKey: 'actionNoShow',
    style:
      'border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] hover:brightness-95',
  },
  CANCELLED: {
    labelKey: 'actionCancel',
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
  const t = useTranslations('dashboard.agenda');
  const locale = resolveAppLocale(useLocale());
  const { user, tenant, request } = useAuth();
  const permissions = getRolePermissions(user?.role);
  const isSpecialist = permissions.isSpecialistOnly;
  const canManageAppointments = permissions.canManageAppointments;
  const timezone = tenant?.timezone ?? 'America/New_York';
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
  const [createModalOpen, setCreateModalOpen] = useState(false);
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
    const interval = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(interval);
  }, [timezone]);

  const fetchBoard = useCallback(async () => {
    const fromIso = `${shiftLocalDate(selectedDate, -1)}T00:00:00.000Z`;
    const toIso = `${shiftLocalDate(selectedDate, 2)}T00:00:00.000Z`;
    const overdueFromIso = `${shiftLocalDate(todayInZone, -7)}T00:00:00.000Z`;
    const overdueToIso = `${shiftLocalDate(todayInZone, 1)}T00:00:00.000Z`;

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

    return {
      activeSpecialists: specsData.filter((item) => item.isActive),
      activeServices: servicesData.filter((item) => item.isActive),
      customersData,
      appointmentsData,
      unclosed,
    };
  }, [canManageAppointments, request, selectedDate, todayInZone]);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await fetchBoard();
      setSpecialists(result.activeSpecialists);
      setServices(result.activeServices);
      setCustomers(result.customersData);
      setAppointments(result.appointmentsData);
      setOverdueAppointments(result.unclosed);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : t('loadError'));
    } finally {
      setLoading(false);
    }
  }, [fetchBoard, t]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const result = await fetchBoard();
        if (!active) return;
        setSpecialists(result.activeSpecialists);
        setServices(result.activeServices);
        setCustomers(result.customersData);
        setAppointments(result.appointmentsData);
        setOverdueAppointments(result.unclosed);
        setLoadError(null);
      } catch (error) {
        if (!active) return;
        setLoadError(error instanceof ApiError ? error.message : t('loadError'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [fetchBoard, t]);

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
  }, [allDateAppointments, searchQuery, showCancelled, specialistFilter, statusFilter]);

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
      const prefix = tenant?.locale === 'es' ? '/es' : '';
      const url = `${window.location.origin}${prefix}/manage/${publicToken}`;
      await navigator.clipboard.writeText(url);
      setCopiedManageLink(true);
      window.setTimeout(() => setCopiedManageLink(false), 2200);
    } catch {
      setActionError(t('copyLinkError'));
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
      setActionError(error instanceof ApiError ? error.message : t('saveNotesError'));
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
    if (!rescheduling || !selectedAppointment || !rescheduleSpecId || !rescheduleDate) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const params = new URLSearchParams({
          date: rescheduleDate,
          serviceId: selectedAppointment.serviceId,
          specialistId: rescheduleSpecId,
        });
        const raw = await request<unknown>(`/availability?${params.toString()}`);
        const parsed = availabilityResponseSchema.safeParse(raw);
        if (!active) return;
        if (parsed.success) {
          setRescheduleAvailability(parsed.data);
          setRescheduleStartsAt(parsed.data.specialists[0]?.slots[0]?.startsAt ?? '');
        }
      } catch {
        if (!active) return;
        setRescheduleAvailability(null);
      } finally {
        if (active) setLoadingRescheduleSlots(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [request, rescheduleDate, rescheduleSpecId, rescheduling, selectedAppointment]);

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
      setActionError(error instanceof ApiError ? error.message : t('rescheduleError'));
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
      setActionError(error instanceof ApiError ? error.message : t('statusUpdateError'));
    } finally {
      setUpdatingStatus(null);
      setOverdueActionId(null);
    }
  };

  const openCreateModal = (preferredSpecId?: string) => {
    const targetSpec = specialists.find((s) => s.id === preferredSpecId) ?? specialists[0];
    const firstAssignedServiceId =
      targetSpec?.specialistServices[0]?.serviceId ?? services[0]?.id ?? '';
    setNewSpecId(targetSpec?.id ?? '');
    setNewServiceId(firstAssignedServiceId);
    setNewCustomerId(customers[0]?.id ?? '');
    setNewStartsAt('');
    setNewNotes('');
    setCreateError(null);
    setLoadingModalSlots(Boolean(targetSpec?.id && firstAssignedServiceId));
    setCreateModalOpen(true);
    createDialogRef.current?.showModal();
  };

  const closeCreateModal = () => {
    setCreateModalOpen(false);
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

  const effectiveNewServiceId = useMemo(() => {
    if (
      modalEligibleServices.length > 0 &&
      !modalEligibleServices.some((item) => item.id === newServiceId)
    ) {
      return modalEligibleServices[0]?.id ?? '';
    }
    return newServiceId;
  }, [modalEligibleServices, newServiceId]);

  const loadModalSlots = useCallback(async () => {
    if (!newSpecId || !effectiveNewServiceId || !selectedDate) {
      setModalAvailability(null);
      return;
    }

    setLoadingModalSlots(true);
    try {
      const params = new URLSearchParams({
        date: selectedDate,
        serviceId: effectiveNewServiceId,
        specialistId: newSpecId,
      });
      const raw = await request<unknown>(`/availability?${params.toString()}`);
      const parsed = availabilityResponseSchema.safeParse(raw);
      if (parsed.success) {
        setModalAvailability(parsed.data);
        setNewStartsAt(parsed.data.specialists[0]?.slots[0]?.startsAt ?? '');
      }
    } catch {
      setModalAvailability(null);
    } finally {
      setLoadingModalSlots(false);
    }
  }, [effectiveNewServiceId, newSpecId, request, selectedDate]);

  useEffect(() => {
    if (!createModalOpen || !newSpecId || !effectiveNewServiceId || !selectedDate) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const params = new URLSearchParams({
          date: selectedDate,
          serviceId: effectiveNewServiceId,
          specialistId: newSpecId,
        });
        const raw = await request<unknown>(`/availability?${params.toString()}`);
        const parsed = availabilityResponseSchema.safeParse(raw);
        if (!active) return;
        if (parsed.success) {
          setModalAvailability(parsed.data);
          setNewStartsAt(parsed.data.specialists[0]?.slots[0]?.startsAt ?? '');
        }
      } catch {
        if (!active) return;
        setModalAvailability(null);
      } finally {
        if (active) setLoadingModalSlots(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [createModalOpen, effectiveNewServiceId, newSpecId, request, selectedDate]);

  const handleCreateAppointment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newSpecId || !effectiveNewServiceId || !newCustomerId || !newStartsAt) {
      return;
    }

    setCreatingAppt(true);
    setCreateError(null);

    try {
      const created = await request<StaffAppointment>('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          specialistId: newSpecId,
          serviceId: effectiveNewServiceId,
          customerId: newCustomerId,
          startsAt: newStartsAt,
          notes: newNotes.trim() ? newNotes.trim() : undefined,
        }),
      });
      setAppointments((prev) => [...prev, created]);
      closeCreateModal();
      openAppointmentDrawer(created);
    } catch (error) {
      setCreateError(error instanceof ApiError ? error.message : t('createError'));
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
          <span className="cf-kicker">
            {isSpecialist ? t('kickerSpecialist') : t('kicker')}
          </span>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
            {isSpecialist ? t('titleSpecialist') : t('title')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
            {isSpecialist ? t('subtitleSpecialist') : t('subtitle')}
          </p>
        </div>

        {canManageAppointments ? (
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>{t('newAppointment')}</span>
          </button>
        ) : null}
      </div>

      <OnboardingChecklist services={services} specialists={specialists} loadingBoard={loading} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('dayCount')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {dayPulse.totalCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/50 p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-emerald)]">
            {t('confirmedOrDone')}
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
            {t('pendingCount')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {dayPulse.pendingCount}
          </p>
        </div>
        <div className="cf-card rounded-[20px] border border-[var(--cf-border)] p-4.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
            {t('estimatedRevenue')}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--cf-ink)] tabular-nums">
            {formatCurrency(dayPulse.revenueCents, currency, locale)}
          </p>
        </div>
      </div>

      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--cf-border)] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)]">
            <button
              type="button"
              aria-label={t('prevDay')}
              onClick={() => {
                setLoading(true);
                setSelectedDate((prev) => shiftLocalDate(prev, -1));
              }}
              className="p-2 text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <CfDatePicker
              variant="inline"
              ariaLabel={t('dateAria')}
              value={selectedDate}
              onChange={(next) => {
                setLoading(true);
                setSelectedDate(next);
              }}
              todayIso={todayInZone}
            />
            <button
              type="button"
              aria-label={t('nextDay')}
              onClick={() => {
                setLoading(true);
                setSelectedDate((prev) => shiftLocalDate(prev, 1));
              }}
              className="p-2 text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setSelectedDate(todayInZone);
            }}
            className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-border-strong)]"
          >
            {t('today')}
          </button>

          {canManageAppointments ? (
            <CfSelect
              variant="pill"
              ariaLabel={t('filterSpecialistAria')}
              value={specialistFilter}
              onChange={setSpecialistFilter}
              options={[
                { value: 'all', label: t('allSpecialists') },
                ...specialists.map((spec) => ({
                  value: spec.id,
                  label: spec.name,
                  dotColor: spec.colorHex,
                })),
              ]}
            />
          ) : null}

          <CfSelect
            variant="pill"
            ariaLabel={t('filterStatusAria')}
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: t('allStatuses') },
              { value: 'PENDING', label: t('statusPending'), dotColor: 'var(--cf-solar)' },
              { value: 'CONFIRMED', label: t('statusConfirmed'), dotColor: 'var(--cf-emerald)' },
              { value: 'COMPLETED', label: t('statusCompleted'), dotColor: 'var(--cf-ink-3)' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-48 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cf-ink-2)]">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(event) => setShowCancelled(event.target.checked)}
            />
            {t('showCancelled')}
          </label>

          <button
            type="button"
            onClick={() => void loadBoard()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cf-ink)] hover:bg-[var(--cf-surface-2)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t('refresh')}</span>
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
                  {overdueAppointments.length === 1
                    ? t('unclosedTitleOne', { count: overdueAppointments.length })
                    : t('unclosedTitleMany', { count: overdueAppointments.length })}
                </p>
                <p className="mt-0.5 text-xs text-[var(--cf-ink-2)]">{t('unclosedSubtitle')}</p>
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
                    {formatTimeInZone(appt.startsAt, timezone, locale)} · {appt.specialist.name}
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
                        {t('markCompleted')}
                      </button>
                      {appt.status === 'CONFIRMED' ? (
                        <button
                          type="button"
                          disabled={overdueActionId === appt.id}
                          onClick={() => void handleStatusChange(appt.id, 'NO_SHOW')}
                          className="rounded-full border border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-solar)] disabled:opacity-60"
                        >
                          {t('markNoShow')}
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
                      {t('markConfirmed')}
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
            {t('noSpecialists')}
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
                {t('timeColumn')}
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
                          title={t('bookWithAria', { name: spec.name })}
                          aria-label={t('bookWithAria', { name: spec.name })}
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
                      const statusMeta = getAppointmentStatusMeta(appt.status, locale);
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
                                {formatTimeInZone(appt.startsAt, timezone, locale)}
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
                              {t('bufferLabel', { minutes: bufferMinutes })}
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
                <span className="cf-kicker">{t('detailKicker')}</span>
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
                aria-label={t('closePanelAria')}
                onClick={closeAppointmentDrawer}
                className="rounded-full p-1.5 text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs font-medium ${getAppointmentStatusMeta(selectedAppointment.status, locale).badgeClass}`}
              >
                {getAppointmentStatusMeta(selectedAppointment.status, locale).label}
              </span>

              <button
                type="button"
                onClick={() => void copyManageLink(selectedAppointment.publicToken)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
              >
                {copiedManageLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                    <span>{t('linkCopied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('copyClientLink')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">{t('serviceRow')}</span>
                <span className="text-right font-semibold text-[var(--cf-ink)]">
                  {selectedAppointment.service.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">{t('specialistRow')}</span>
                <span className="text-right font-semibold text-[var(--cf-ink)]">
                  {selectedAppointment.specialist.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">{t('durationRow')}</span>
                <span className="font-mono font-semibold text-[var(--cf-ink)] tabular-nums">
                  {formatTimeInZone(selectedAppointment.startsAt, timezone, locale)} –{' '}
                  {formatTimeInZone(selectedAppointment.endsAt, timezone, locale)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">{t('blockedEndRow')}</span>
                <span className="font-mono text-[var(--cf-ink-2)] tabular-nums">
                  {formatTimeInZone(selectedAppointment.blockedEndsAt, timezone, locale)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">{t('priceRow')}</span>
                <span className="font-mono text-sm font-semibold text-[var(--cf-ink)] tabular-nums">
                  {formatCurrency(
                    selectedAppointment.priceCentsSnapshot,
                    selectedAppointment.currency,
                    locale,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[var(--cf-ink-2)]">{t('reliabilityRow')}</span>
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
                      {t('profileLink')}
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>

            {selectedAppointment.customer.reliabilityScore < 60 ? (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-3 text-xs text-[var(--cf-ink)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
                <span>{t('lowScoreWarning')}</span>
              </div>
            ) : null}

            {canManageAppointments ? (
              <div className="space-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
                <label
                  htmlFor="drawer-notes"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]"
                >
                  {t('notes')}
                </label>
                <textarea
                  id="drawer-notes"
                  rows={2}
                  maxLength={500}
                  value={notesDraft}
                  onChange={(event) => setNotesDraft(event.target.value)}
                  placeholder={t('notesPlaceholder')}
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void handleSaveNotes()}
                  className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-1.5 text-xs font-medium text-[var(--cf-ink)] hover:bg-[var(--cf-surface)] disabled:opacity-60"
                >
                  {savingNotes ? t('savingNotes') : t('saveNotes')}
                </button>
              </div>
            ) : selectedAppointment.notes ? (
              <div className="space-y-1 border-t border-dashed border-[var(--cf-border-strong)] pt-4 text-xs">
                <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('notes')}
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
                      {t('scheduleSection')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduling((prev) => {
                          const next = !prev;
                          if (next) {
                            setLoadingRescheduleSlots(true);
                          }
                          return next;
                        });
                      }}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--cf-accent)] hover:underline"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>{rescheduling ? t('closeReschedule') : t('reschedule')}</span>
                    </button>
                  </div>

                  {rescheduling ? (
                    <div className="space-y-3 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5">
                      <div>
                        <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                          {t('specialistLabel')}
                        </label>
                        <CfSelect
                          ariaLabel={t('rescheduleSpecialistAria')}
                          value={rescheduleSpecId}
                          onChange={(next) => {
                            setLoadingRescheduleSlots(true);
                            setRescheduleSpecId(next);
                          }}
                          options={eligibleRescheduleSpecialists.map((spec) => ({
                            value: spec.id,
                            label: spec.name,
                            dotColor: spec.colorHex,
                          }))}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                          {t('newDate')}
                        </label>
                        <CfDatePicker
                          ariaLabel={t('newDateAria')}
                          min={todayInZone}
                          todayIso={todayInZone}
                          value={rescheduleDate}
                          onChange={(next) => {
                            setLoadingRescheduleSlots(true);
                            setRescheduleDate(next);
                          }}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--cf-ink-2)]">
                          {t('openSlot')}
                        </label>
                        {loadingRescheduleSlots ? (
                          <p className="mt-1 font-mono text-xs text-[var(--cf-ink-2)]">
                            {t('searchingSlots')}
                          </p>
                        ) : (
                          <CfSelect
                            ariaLabel={t('openSlotAria')}
                            value={rescheduleStartsAt}
                            onChange={setRescheduleStartsAt}
                            monospace
                            placeholder={t('noSlots')}
                            disabled={
                              (rescheduleAvailability?.specialists[0]?.slots ?? []).length === 0
                            }
                            options={(rescheduleAvailability?.specialists[0]?.slots ?? []).map(
                              (slot) => ({
                                value: slot.startsAt,
                                label: `${formatTimeInZone(slot.startsAt, timezone, locale)} – ${formatTimeInZone(slot.endsAt, timezone, locale)}`,
                              }),
                            )}
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={savingReschedule || !rescheduleStartsAt}
                        onClick={() => void handleConfirmReschedule()}
                        className="w-full rounded-full bg-[var(--cf-accent)] px-4 py-2 text-xs font-medium text-[var(--cf-accent-ink)] hover:brightness-110 disabled:opacity-60"
                      >
                        {savingReschedule ? t('rescheduling') : t('saveNewTime')}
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
                {t('changeStatus')}
              </p>
              {ALLOWED_APPOINTMENT_TRANSITIONS[selectedAppointment.status].length === 0 ? (
                <p className="text-xs text-[var(--cf-ink-2)]">{t('terminalStatus')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {ALLOWED_APPOINTMENT_TRANSITIONS[selectedAppointment.status].map(
                    (nextStatus) => {
                      const meta = TRANSITION_STYLES[nextStatus];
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
                          {updatingStatus === nextStatus
                            ? t('updatingStatus')
                            : t(meta.labelKey)}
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
        onClose={() => setCreateModalOpen(false)}
        className="m-auto w-full max-w-lg rounded-[22px] border border-[var(--cf-border-strong)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
          <h1
            id="create-appointment-title"
            className="font-display text-lg font-semibold text-[var(--cf-ink)]"
          >
            {t('createModalTitle')}
          </h1>
          <button
            type="button"
            aria-label={t('closeDialogAria')}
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
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('specialistLabel')}
            </label>
            <CfSelect
              id="modal-specialist"
              ariaLabel={t('specialistLabel')}
              value={newSpecId}
              onChange={(next) => {
                setLoadingModalSlots(true);
                setNewSpecId(next);
              }}
              options={specialists.map((spec) => ({
                value: spec.id,
                label: spec.name,
                description: spec.title ?? undefined,
                dotColor: spec.colorHex,
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="modal-service"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('serviceLabel')}
            </label>
            <CfSelect
              id="modal-service"
              ariaLabel={t('serviceLabel')}
              value={effectiveNewServiceId}
              onChange={(next) => {
                setLoadingModalSlots(true);
                setNewServiceId(next);
              }}
              options={modalEligibleServices.map((service) => ({
                value: service.id,
                label: service.name,
                description: t('durationMin', { minutes: service.durationMinutes }),
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="modal-customer"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('clientLabel')}
            </label>
            <CfSelect
              id="modal-customer"
              ariaLabel={t('clientLabel')}
              searchable
              searchPlaceholder={t('clientSearchPlaceholder')}
              value={newCustomerId}
              onChange={setNewCustomerId}
              options={customers.map((customer) => ({
                value: customer.id,
                label: customer.fullName,
                description: t('clientOptionDesc', {
                  phone: customer.phone,
                  score: customer.reliabilityScore,
                }),
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="modal-slot"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('slotLabel', { date: selectedDate })}
            </label>
            {loadingModalSlots ? (
              <p className="mt-1.5 font-mono text-xs text-[var(--cf-ink-2)]">
                {t('searchingSlots')}
              </p>
            ) : (
              <CfSelect
                id="modal-slot"
                ariaLabel={t('slotAria')}
                value={newStartsAt}
                onChange={setNewStartsAt}
                monospace
                disabled={(modalAvailability?.specialists[0]?.slots ?? []).length === 0}
                placeholder={
                  selectedDate < todayInZone
                    ? t('pastDatePlaceholder')
                    : t('noFutureSlotsPlaceholder')
                }
                options={(modalAvailability?.specialists[0]?.slots ?? []).map((slot) => ({
                  value: slot.startsAt,
                  label: `${formatTimeInZone(slot.startsAt, timezone, locale)} – ${formatTimeInZone(slot.endsAt, timezone, locale)}`,
                }))}
              />
            )}
          </div>

          <div>
            <label
              htmlFor="modal-notes"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              {t('notesLabel')}
            </label>
            <input
              id="modal-notes"
              type="text"
              value={newNotes}
              onChange={(event) => setNewNotes(event.target.value)}
              placeholder={t('createNotesPlaceholder')}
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
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={creatingAppt || !newStartsAt}
              className="rounded-full bg-[var(--cf-accent)] px-5 py-2 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              {creatingAppt ? t('saving') : t('bookButton')}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
