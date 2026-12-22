'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  Send,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type {
  AvailabilityResponse,
  AvailableSlot,
  PublicAppointmentView,
  PublicTenantProfile,
  WaitlistEntryResponse,
} from '@cupoflow/shared';
import { CfDatePicker } from '@/components/ui/cf-date-picker';
import { CfTimePicker } from '@/components/ui/cf-time-picker';
import { PublicHeader } from '@/components/ui/public-header';
import {
  ApiError,
  createPublicBooking,
  fetchPublicAvailability,
  joinPublicWaitlist,
} from '@/lib/api-client';
import {
  formatCurrency,
  formatDateInZone,
  formatTimeInZone,
  getTodayDateInZone,
  shiftLocalDate,
} from '@/lib/format';

interface SelectedSlotState {
  specialistId: string;
  specialistName: string;
  slot: AvailableSlot;
  priceCents: number;
  durationMinutes: number;
  currency: string;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

function getDefaultBookingDate(timezone: string): string {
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

export function BookingFlow({ profile }: { profile: PublicTenantProfile }) {
  const { tenant, services, specialists } = profile;
  const todayInZone = useMemo(() => getTodayDateInZone(tenant.timezone), [tenant.timezone]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id ?? '');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('any');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDefaultBookingDate(tenant.timezone),
  );

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotState | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<PublicAppointmentView | null>(null);

  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const [windowStartLocal, setWindowStartLocal] = useState('14:00');
  const [windowEndLocal, setWindowEndLocal] = useState('18:00');
  const [submittingWaitlist, setSubmittingWaitlist] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);
  const [waitlistConfirmation, setWaitlistConfirmation] = useState<WaitlistEntryResponse | null>(
    null,
  );

  const selectedService = useMemo(
    () => services.find((item) => item.id === selectedServiceId) ?? null,
    [services, selectedServiceId],
  );

  const eligibleSpecialists = useMemo(
    () =>
      specialists.filter((specialist) =>
        specialist.services.some((link) => link.serviceId === selectedServiceId),
      ),
    [specialists, selectedServiceId],
  );

  const loadAvailability = useCallback(async () => {
    if (!selectedServiceId || !selectedDate) {
      return;
    }

    setLoadingSlots(true);
    setAvailabilityError(null);

    try {
      const response = await fetchPublicAvailability(tenant.slug, {
        date: selectedDate,
        serviceId: selectedServiceId,
        specialistId: selectedSpecialistId === 'any' ? undefined : selectedSpecialistId,
      });
      setAvailability(response);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'No pudimos consultar la disponibilidad en este momento.';
      setAvailabilityError(message);
      setAvailability(null);
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDate, selectedServiceId, selectedSpecialistId, tenant.slug]);

  useEffect(() => {
    setSelectedSlot(null);
    setBookingError(null);
    setWaitlistConfirmation(null);
    void loadAvailability();
  }, [loadAvailability]);

  const handleServiceSelect = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    const stillEligible = specialists.some(
      (specialist) =>
        specialist.id === selectedSpecialistId &&
        specialist.services.some((link) => link.serviceId === serviceId),
    );
    if (!stillEligible) {
      setSelectedSpecialistId('any');
    }
  };

  const totalSlotsCount = useMemo(() => {
    if (!availability) {
      return 0;
    }
    return availability.specialists.reduce((acc, item) => acc + item.slots.length, 0);
  }, [availability]);

  const selectedSpecialistOverride = useMemo(() => {
    if (!selectedService) {
      return null;
    }
    if (selectedSlot) {
      return {
        durationMinutes: selectedSlot.durationMinutes,
        priceCents: selectedSlot.priceCents,
        currency: selectedSlot.currency,
        specialistName: selectedSlot.specialistName,
      };
    }
    if (selectedSpecialistId !== 'any') {
      const spec = eligibleSpecialists.find((item) => item.id === selectedSpecialistId);
      const link = spec?.services.find((item) => item.serviceId === selectedService.id);
      if (spec && link) {
        return {
          durationMinutes: link.durationMinutes,
          priceCents: link.priceCents,
          currency: selectedService.currency,
          specialistName: spec.name,
        };
      }
    }
    return {
      durationMinutes: selectedService.durationMinutes,
      priceCents: selectedService.priceCents,
      currency: selectedService.currency,
      specialistName: 'Cualquier especialista disponible',
    };
  }, [eligibleSpecialists, selectedService, selectedSlot, selectedSpecialistId]);

  const handleBookingSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSlot || !selectedService) {
      return;
    }

    setSubmittingBooking(true);
    setBookingError(null);

    try {
      const booking = await createPublicBooking(tenant.slug, {
        specialistId: selectedSlot.specialistId,
        serviceId: selectedService.id,
        startsAt: selectedSlot.slot.startsAt,
        notes: notes.trim() ? notes.trim() : undefined,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() ? email.trim() : undefined,
        },
      });
      setConfirmedBooking(booking);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setBookingError(
          'Este horario acaba de ser reservado por otro cliente. Selecciona otro turno disponible.',
        );
        setSelectedSlot(null);
        void loadAvailability();
      } else {
        setBookingError(
          error instanceof ApiError
            ? error.message
            : 'No pudimos completar tu reserva. Intenta nuevamente.',
        );
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleWaitlistSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedService) {
      return;
    }

    setSubmittingWaitlist(true);
    setWaitlistError(null);

    try {
      const created = await joinPublicWaitlist(tenant.slug, {
        serviceId: selectedService.id,
        preferredSpecialistId: selectedSpecialistId === 'any' ? null : selectedSpecialistId,
        preferredDate: selectedDate,
        windowStartLocal,
        windowEndLocal,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() ? email.trim() : undefined,
        },
      });
      setWaitlistConfirmation(created);
    } catch (error) {
      setWaitlistError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos registrarte en la lista de espera.',
      );
    } finally {
      setSubmittingWaitlist(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
        <PublicHeader businessName={tenant.name} />
        <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
          <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <span className="cf-kicker">Reserva confirmada en sistema</span>
                <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                  Tu turno quedó agendado
                </h1>
              </div>
            </div>

            <div className="mt-6 space-y-3.5 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-5 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Negocio</span>
                <span className="font-medium text-[var(--cf-ink)]">
                  {confirmedBooking.tenant.name}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Servicio</span>
                <span className="font-medium text-[var(--cf-ink)]">
                  {confirmedBooking.service.name}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Especialista</span>
                <span className="font-medium text-[var(--cf-ink)]">
                  {confirmedBooking.specialist.name}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[var(--cf-ink-2)]">Fecha y hora</span>
                <span className="font-mono text-xs font-medium capitalize text-[var(--cf-ink)] tabular-nums">
                  {formatDateInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone)} ·{' '}
                  {formatTimeInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone)}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-dashed border-[var(--cf-border-strong)] pt-3">
                <span className="text-[var(--cf-ink-2)]">Valor</span>
                <span className="font-display text-lg font-semibold text-[var(--cf-ink)] tabular-nums">
                  {formatCurrency(confirmedBooking.priceCentsSnapshot, confirmedBooking.currency)}
                </span>
              </div>
            </div>

            {confirmedBooking.customer.requiresDepositWarning ? (
              <div className="mt-5 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-4 text-sm text-[var(--cf-ink)]">
                Tu perfil tiene un puntaje de confiabilidad reducido (
                <span className="font-mono font-semibold tabular-nums">
                  {confirmedBooking.customer.reliabilityScore}/100
                </span>
                ). El negocio puede solicitar confirmación anticipada o abono previo para mantener
                el cupo.
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`/manage/${confirmedBooking.publicToken}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
              >
                <span>Gestionar o confirmar cita</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {confirmedBooking.telegramConnectUrl ? (
                <a
                  href={confirmedBooking.telegramConnectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent)] transition hover:brightness-95"
                >
                  <Send className="h-4 w-4" />
                  <span>Activar avisos por Telegram</span>
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setSelectedSlot(null);
                  setNotes('');
                  void loadAvailability();
                }}
                className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
              >
                Agendar otra cita
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader businessName={tenant.name} />

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-dashed border-[var(--cf-border-strong)] pb-6">
          <div>
            <span className="cf-kicker">Agenda pública en tiempo real</span>
            <h1 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-[var(--cf-ink)]">
              {tenant.name}
            </h1>
            <p className="mt-1.5 font-mono text-xs text-[var(--cf-ink-2)]">
              Zona horaria: {tenant.timezone} · Precios en {tenant.currency}
            </p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-6">
            <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
              <span className="cf-kicker">01 · Elige el servicio</span>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {services.map((service) => {
                  const isSelected = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => handleServiceSelect(service.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)] shadow-[var(--cf-shadow-rest)]'
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 hover:border-[var(--cf-border-strong)] hover:bg-[var(--cf-surface)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--cf-ink)]">
                          {service.name}
                        </span>
                        <span className="shrink-0 font-mono text-sm font-semibold text-[var(--cf-accent)] tabular-nums">
                          {formatCurrency(service.priceCents, service.currency)}
                        </span>
                      </div>
                      {service.description ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                          {service.description}
                        </p>
                      ) : null}
                      <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-[var(--cf-ink-3)] tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{service.durationMinutes} min de atención</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <span className="cf-kicker">02 · Especialista</span>
                  <div className="mt-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSpecialistId('any')}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        selectedSpecialistId === 'any'
                          ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)] font-semibold text-[var(--cf-ink)]'
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 text-[var(--cf-ink-2)] hover:border-[var(--cf-border-strong)]'
                      }`}
                    >
                      <span>Cualquier especialista disponible</span>
                      <UserRound className="h-4 w-4 opacity-70" />
                    </button>

                    {eligibleSpecialists.map((specialist) => {
                      const isSelected = specialist.id === selectedSpecialistId;
                      return (
                        <button
                          key={specialist.id}
                          type="button"
                          onClick={() => setSelectedSpecialistId(specialist.id)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                            isSelected
                              ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)] font-semibold text-[var(--cf-ink)]'
                              : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60 text-[var(--cf-ink-2)] hover:border-[var(--cf-border-strong)]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: specialist.colorHex }}
                            />
                            <span>
                              <span className="block text-[var(--cf-ink)]">{specialist.name}</span>
                              {specialist.title ? (
                                <span className="block font-mono text-[11px] font-normal text-[var(--cf-ink-3)]">
                                  {specialist.title}
                                </span>
                              ) : null}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="booking-date" className="cf-kicker">
                    03 · Fecha deseada
                  </label>
                  <div className="mt-3.5">
                    <CfDatePicker
                      id="booking-date"
                      ariaLabel="Fecha deseada"
                      min={todayInZone}
                      todayIso={todayInZone}
                      value={selectedDate}
                      onChange={setSelectedDate}
                      showQuickActions={false}
                    />
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(todayInZone)}
                        className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                      >
                        Hoy
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(shiftLocalDate(todayInZone, 1))}
                        className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                      >
                        Mañana
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-dashed border-[var(--cf-border-strong)] pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-ink)]">
                    <CalendarDays className="h-4 w-4 text-[var(--cf-accent)]" />
                    <span>Horarios calculados en vivo</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowWaitlistForm((prev) => !prev)}
                    className="font-mono text-xs font-medium text-[var(--cf-accent)] hover:underline"
                  >
                    {showWaitlistForm
                      ? 'Ocultar lista de espera'
                      : '¿Prefieres otra franja? Unirse a lista de espera'}
                  </button>
                </div>

                {loadingSlots ? (
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {Array.from({ length: 10 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-10 animate-pulse rounded-xl bg-[var(--cf-surface-2)]"
                      />
                    ))}
                  </div>
                ) : availabilityError ? (
                  <div className="mt-4 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3.5 text-sm text-[var(--cf-danger)]">
                    {availabilityError}
                  </div>
                ) : totalSlotsCount === 0 ? (
                  <div className="mt-4 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-4 text-sm text-[var(--cf-ink)]">
                    No hay cupos libres para esta combinación en la fecha seleccionada. Cambia de
                    día o regístrate abajo en la lista de espera automática.
                  </div>
                ) : (
                  <div className="mt-4 space-y-5">
                    {availability?.specialists
                      .filter((item) => item.slots.length > 0)
                      .map((item) => (
                        <div key={item.specialistId}>
                          <div className="mb-2.5 flex items-center justify-between text-xs text-[var(--cf-ink-2)]">
                            <span className="font-semibold text-[var(--cf-ink)]">
                              {item.specialistName}
                            </span>
                            <span className="font-mono tabular-nums">
                              {item.durationMinutes} min ·{' '}
                              {formatCurrency(item.priceCents, item.currency)}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                            {item.slots.map((slot) => {
                              const isPicked =
                                selectedSlot?.specialistId === item.specialistId &&
                                selectedSlot.slot.startsAt === slot.startsAt;
                              return (
                                <button
                                  key={`${item.specialistId}-${slot.startsAt}`}
                                  type="button"
                                  onClick={() =>
                                    setSelectedSlot({
                                      specialistId: item.specialistId,
                                      specialistName: item.specialistName,
                                      slot,
                                      priceCents: item.priceCents,
                                      durationMinutes: item.durationMinutes,
                                      currency: item.currency,
                                    })
                                  }
                                  className={`rounded-xl border px-3 py-2 font-mono text-xs font-medium tabular-nums transition ${
                                    isPicked
                                      ? 'border-[var(--cf-accent)] bg-[var(--cf-accent)] text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)]'
                                      : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/70 text-[var(--cf-ink)] hover:border-[var(--cf-accent)] hover:bg-[var(--cf-surface)]'
                                  }`}
                                >
                                  {formatTimeInZone(slot.startsAt, tenant.timezone)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </section>

            {selectedSlot ? (
              <section className="cf-card rounded-[20px] border border-[var(--cf-border)] p-6">
                <span className="cf-kicker">04 · Tus datos de contacto</span>
                <p className="mt-2 text-xs text-[var(--cf-ink-2)]">
                  Sin contraseñas. Recibirás un enlace seguro para confirmar o cancelar en un clic.
                </p>

                <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="customer-name"
                        className="block text-xs font-medium text-[var(--cf-ink-2)]"
                      >
                        Nombre completo
                      </label>
                      <input
                        id="customer-name"
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Ej. Mariana Mendoza"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="customer-phone"
                        className="block text-xs font-medium text-[var(--cf-ink-2)]"
                      >
                        Teléfono / WhatsApp
                      </label>
                      <input
                        id="customer-phone"
                        type="tel"
                        required
                        minLength={7}
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+58 412 5551234"
                        className={INPUT_CLASS}
                      />
                      <p className="mt-1 text-[11px] text-[var(--cf-ink-3)]">
                        Formato recomendado: +58 412 5551234 (incluye el código de país con +)
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="customer-email"
                        className="block text-xs font-medium text-[var(--cf-ink-2)]"
                      >
                        Correo electrónico (opcional)
                      </label>
                      <input
                        id="customer-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="correo@ejemplo.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-medium text-[var(--cf-ink-2)]"
                      >
                        Notas para el negocio (opcional)
                      </label>
                      <input
                        id="booking-notes"
                        type="text"
                        maxLength={500}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="Comentarios o preferencia para tu cita..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  {bookingError ? (
                    <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-sm text-[var(--cf-danger)]">
                      {bookingError}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={submittingBooking}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 py-3 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
                  >
                    <span>{submittingBooking ? 'Registrando reserva...' : 'Confirmar reserva'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="text-[11px] leading-relaxed text-[var(--cf-ink-3)]">
                    Tus datos se comparten con{' '}
                    <span className="font-medium text-[var(--cf-ink-2)]">{tenant.name}</span> para
                    gestionar tu cita y recordatorios. Evita incluir datos médicos sensibles en las
                    notas.{' '}
                    <Link
                      href="/privacidad"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--cf-accent)] hover:underline"
                    >
                      Política de Privacidad
                    </Link>
                    .
                  </p>
                </form>
              </section>
            ) : null}

            {(!loadingSlots && totalSlotsCount === 0) || showWaitlistForm ? (
              <section className="cf-card rounded-[20px] border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)]/50 p-6">
                <div className="flex items-start gap-3">
                  <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-solar)]" />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                      Lista de espera automática
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                      Si alguien cancela dentro de tu franja horaria, recibirás una oferta exclusiva
                      de 15 minutos para reclamar el hueco.
                    </p>
                  </div>
                </div>

                {waitlistConfirmation ? (
                  <div className="mt-4 space-y-3 rounded-xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-surface)] p-4 text-sm text-[var(--cf-ink)]">
                    <p>
                      Quedaste registrado en lista de espera para{' '}
                      <span className="font-semibold">{waitlistConfirmation.serviceName}</span> el{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {waitlistConfirmation.preferredDate}
                      </span>{' '}
                      entre{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {waitlistConfirmation.windowStartLocal} y {waitlistConfirmation.windowEndLocal}
                      </span>
                      .
                    </p>
                    {waitlistConfirmation.telegramConnectUrl ? (
                      <div>
                        <a
                          href={waitlistConfirmation.telegramConnectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)] px-4 py-1.5 text-xs font-medium text-[var(--cf-accent)] transition hover:brightness-95"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Activar avisos por Telegram</span>
                        </a>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="waitlist-start"
                          className="mb-1.5 block text-xs font-medium text-[var(--cf-ink-2)]"
                        >
                          Desde (hora local)
                        </label>
                        <CfTimePicker
                          id="waitlist-start"
                          ariaLabel="Hora de inicio deseada"
                          value={windowStartLocal}
                          onChange={setWindowStartLocal}
                          stepMinutes={15}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="waitlist-end"
                          className="mb-1.5 block text-xs font-medium text-[var(--cf-ink-2)]"
                        >
                          Hasta (hora local)
                        </label>
                        <CfTimePicker
                          id="waitlist-end"
                          ariaLabel="Hora de fin deseada"
                          value={windowEndLocal}
                          onChange={setWindowEndLocal}
                          stepMinutes={15}
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Tu nombre completo"
                        aria-label="Nombre para lista de espera"
                        className={INPUT_CLASS}
                      />
                      <div>
                        <input
                          type="tel"
                          required
                          minLength={7}
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="+58 412 5551234"
                          aria-label="Teléfono para lista de espera"
                          className={INPUT_CLASS}
                        />
                        <p className="mt-1 text-[11px] text-[var(--cf-ink-3)]">
                          Incluye el código de país con +, ej. +58 412 5551234
                        </p>
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="Correo (opcional)"
                        aria-label="Correo para lista de espera"
                        className={INPUT_CLASS}
                      />
                    </div>

                    {waitlistError ? (
                      <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-sm text-[var(--cf-danger)]">
                        {waitlistError}
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={submittingWaitlist}
                      className="inline-flex items-center justify-center rounded-full bg-[var(--cf-ink)] px-5 py-2.5 text-xs font-medium text-[var(--cf-surface)] transition hover:opacity-90 disabled:opacity-60"
                    >
                      {submittingWaitlist ? 'Registrando...' : 'Unirme a la lista de espera'}
                    </button>
                    <p className="text-[11px] leading-relaxed text-[var(--cf-ink-3)]">
                      Tus datos se utilizan solo para avisarte si se libera un turno en{' '}
                      <span className="font-medium text-[var(--cf-ink-2)]">{tenant.name}</span>. Ver{' '}
                      <Link
                        href="/privacidad"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--cf-accent)] hover:underline"
                      >
                        Política de Privacidad
                      </Link>
                      .
                    </p>
                  </form>
                )}
              </section>
            ) : null}
          </div>

          <aside className="cf-plate h-fit rounded-[22px] border border-[var(--cf-border)] p-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-[var(--cf-border)] pb-4">
              <span className="cf-kicker">Pase de tu cita</span>
              <span className="font-mono text-[11px] text-[var(--cf-ink-3)]">{tenant.currency}</span>
            </div>

            {selectedService && selectedSpecialistOverride ? (
              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    Servicio
                  </p>
                  <p className="mt-0.5 font-semibold text-[var(--cf-ink)]">
                    {selectedService.name}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    Especialista
                  </p>
                  <p className="mt-0.5 font-medium text-[var(--cf-ink)]">
                    {selectedSpecialistOverride.specialistName}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    Fecha y hora
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-[var(--cf-ink)] tabular-nums">
                    {selectedSlot
                      ? `${selectedDate} · ${formatTimeInZone(selectedSlot.slot.startsAt, tenant.timezone)}`
                      : `${selectedDate} · Selecciona un horario`}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-[var(--cf-border-strong)] pt-4">
                  <span className="font-mono text-xs text-[var(--cf-ink-2)]">
                    Duración ({selectedSpecialistOverride.durationMinutes} min)
                  </span>
                  <span className="font-display text-xl font-semibold text-[var(--cf-ink)] tabular-nums">
                    {formatCurrency(
                      selectedSpecialistOverride.priceCents,
                      selectedSpecialistOverride.currency,
                    )}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-3.5 text-xs leading-relaxed text-[var(--cf-ink-2)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
              <span>
                Tu espacio queda reservado al instante y recibirás un enlace directo para confirmar
                o gestionar tu cita.
              </span>
            </div>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-dashed border-[var(--cf-border-strong)] pt-6 text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
          <span>Reservas en línea impulsadas por CupoFlow</span>
          <span aria-hidden="true">·</span>
          <Link href="/privacidad" className="hover:text-[var(--cf-ink)]">
            Privacidad
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/terminos" className="hover:text-[var(--cf-ink)]">
            Términos
          </Link>
        </footer>
      </main>
    </div>
  );
}
