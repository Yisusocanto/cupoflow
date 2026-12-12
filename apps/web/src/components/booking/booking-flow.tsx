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
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type {
  AvailabilityResponse,
  AvailableSlot,
  PublicAppointmentView,
  PublicTenantProfile,
  WaitlistEntryResponse,
} from '@cupoflow/shared';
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

export function BookingFlow({ profile }: { profile: PublicTenantProfile }) {
  const { tenant, services, specialists } = profile;
  const todayInZone = useMemo(() => getTodayDateInZone(tenant.timezone), [tenant.timezone]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id ?? '');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('any');
  const [selectedDate, setSelectedDate] = useState<string>(() => shiftLocalDate(todayInZone, 1));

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
          fullName,
          phone,
          email,
        },
      });
      setConfirmedBooking(booking);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setBookingError(
          'Este horario acaba de ser reservado por otro paciente. Selecciona otro turno disponible.',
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
          fullName,
          phone,
          email,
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
      <main className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Reserva registrada
              </p>
              <h1 className="text-2xl font-semibold text-slate-900">Tu turno quedó agendado</h1>
            </div>
          </div>

          <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500">Clínica</span>
              <span className="font-medium text-slate-900">{confirmedBooking.tenant.name}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500">Servicio</span>
              <span className="font-medium text-slate-900">{confirmedBooking.service.name}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500">Especialista</span>
              <span className="font-medium text-slate-900">{confirmedBooking.specialist.name}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500">Fecha y hora</span>
              <span className="font-medium capitalize text-slate-900 tabular-nums">
                {formatDateInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone)} ·{' '}
                {formatTimeInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500">Valor</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatCurrency(confirmedBooking.priceCentsSnapshot, confirmedBooking.currency)}
              </span>
            </div>
          </div>

          {confirmedBooking.customer.requiresDepositWarning ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Tu perfil tiene un puntaje de confiabilidad reducido (
              <span className="font-semibold tabular-nums">
                {confirmedBooking.customer.reliabilityScore}/100
              </span>
              ). La clínica puede solicitar confirmación anticipada o abono previo para mantener el
              cupo.
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`/manage/${confirmedBooking.publicToken}`}
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800"
            >
              Gestionar o confirmar cita
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setSelectedSlot(null);
                setNotes('');
                void loadAvailability();
              }}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Agendar otra cita
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-teal-700">
            <Sparkles className="h-3.5 w-3.5" />
            Agenda en línea
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {tenant.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Horarios mostrados en zona horaria {tenant.timezone}
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Volver a CupoFlow
        </Link>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">1. Elige el servicio</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {services.map((service) => {
                const isSelected = service.id === selectedServiceId;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleServiceSelect(service.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{service.name}</span>
                      <span className="shrink-0 text-sm font-semibold text-teal-800 tabular-nums">
                        {formatCurrency(service.priceCents, service.currency)}
                      </span>
                    </div>
                    {service.description ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    ) : null}
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes} min de atención
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">2. Especialista</h2>
                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSpecialistId('any')}
                    className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition ${
                      selectedSpecialistId === 'any'
                        ? 'border-teal-700 bg-teal-50/60 font-medium text-teal-900'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span>Cualquier especialista disponible</span>
                    <UserRound className="h-4 w-4 text-slate-400" />
                  </button>
                  {eligibleSpecialists.map((specialist) => {
                    const isSelected = specialist.id === selectedSpecialistId;
                    return (
                      <button
                        key={specialist.id}
                        type="button"
                        onClick={() => setSelectedSpecialistId(specialist.id)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition ${
                          isSelected
                            ? 'border-teal-700 bg-teal-50/60 font-medium text-teal-900'
                            : 'border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: specialist.colorHex }}
                          />
                          <span>
                            {specialist.name}
                            {specialist.title ? (
                              <span className="block text-xs font-normal text-slate-500">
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
                <label
                  htmlFor="booking-date"
                  className="block text-base font-semibold text-slate-900"
                >
                  3. Fecha deseada
                </label>
                <div className="mt-3">
                  <div className="relative">
                    <input
                      id="booking-date"
                      type="date"
                      min={todayInZone}
                      value={selectedDate}
                      onChange={(event) => setSelectedDate(event.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Puedes probar el próximo día hábil para ver los horarios de demostración.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CalendarDays className="h-4 w-4 text-teal-700" />
                  Horarios disponibles
                </h3>
                <button
                  type="button"
                  onClick={() => setShowWaitlistForm((prev) => !prev)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  {showWaitlistForm
                    ? 'Ocultar lista de espera'
                    : '¿Buscas otra franja? Únete a la lista de espera'}
                </button>
              </div>

              {loadingSlots ? (
                <p className="mt-4 text-sm text-slate-500">Calculando horarios disponibles...</p>
              ) : availabilityError ? (
                <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  {availabilityError}
                </p>
              ) : totalSlotsCount === 0 ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  No hay cupos libres para esta combinación en la fecha seleccionada. Puedes cambiar
                  de fecha o unirte a la lista de espera para recibir aviso automático si se libera
                  un espacio.
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  {availability?.specialists
                    .filter((item) => item.slots.length > 0)
                    .map((item) => (
                      <div key={item.specialistId}>
                        <div className="mb-2.5 flex items-center justify-between text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">{item.specialistName}</span>
                          <span className="tabular-nums">
                            {item.durationMinutes} min · {formatCurrency(item.priceCents, item.currency)}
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
                                className={`rounded-lg border px-3 py-2 text-sm font-medium tabular-nums transition ${
                                  isPicked
                                    ? 'border-teal-700 bg-teal-700 text-white'
                                    : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600 hover:bg-teal-50/40'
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
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">4. Tus datos de contacto</h2>
              <p className="mt-1 text-xs text-slate-500">
                No necesitas crear contraseña; recibirás un enlace directo para confirmar o cancelar.
              </p>

              <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs font-medium text-slate-700"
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
                      placeholder="Ej. Laura Jiménez"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Teléfono / WhatsApp
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      required
                      minLength={5}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+573001112233"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customer-email"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Correo electrónico (opcional)
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="paciente@correo.com"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booking-notes"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Notas para la clínica (opcional)
                    </label>
                    <input
                      id="booking-notes"
                      type="text"
                      maxLength={500}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Primera consulta, sensibilidad dental..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                </div>

                {bookingError ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    {bookingError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60 sm:w-auto"
                >
                  {submittingBooking ? 'Registrando reserva...' : 'Confirmar reserva'}
                </button>
              </form>
            </section>
          ) : null}

          {(!loadingSlots && totalSlotsCount === 0) || showWaitlistForm ? (
            <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-6">
              <div className="flex items-start gap-3">
                <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Lista de espera automática
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Si alguien cancela dentro de tu franja horaria, recibirás una oferta prioritaria
                    para reclamar el hueco.
                  </p>
                </div>
              </div>

              {waitlistConfirmation ? (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4 text-sm text-emerald-900">
                  Quedaste registrado en lista de espera para{' '}
                  <span className="font-semibold">{waitlistConfirmation.serviceName}</span> el{' '}
                  <span className="font-semibold tabular-nums">
                    {waitlistConfirmation.preferredDate}
                  </span>{' '}
                  entre{' '}
                  <span className="font-semibold tabular-nums">
                    {waitlistConfirmation.windowStartLocal} y {waitlistConfirmation.windowEndLocal}
                  </span>
                  .
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="waitlist-start"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Desde (hora local)
                      </label>
                      <input
                        id="waitlist-start"
                        type="time"
                        required
                        value={windowStartLocal}
                        onChange={(event) => setWindowStartLocal(event.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="waitlist-end"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Hasta (hora local)
                      </label>
                      <input
                        id="waitlist-end"
                        type="time"
                        required
                        value={windowEndLocal}
                        onChange={(event) => setWindowEndLocal(event.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder="Tu nombre completo"
                      aria-label="Nombre para lista de espera"
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      minLength={5}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Teléfono (+57...)"
                      aria-label="Teléfono para lista de espera"
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="Correo (opcional)"
                      aria-label="Correo para lista de espera"
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                  </div>

                  {waitlistError ? (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                      {waitlistError}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={submittingWaitlist}
                    className="inline-flex items-center justify-center rounded-lg border border-teal-700 bg-white px-4 py-2 text-sm font-medium text-teal-800 transition hover:bg-teal-50 disabled:opacity-60"
                  >
                    {submittingWaitlist ? 'Registrando...' : 'Unirme a la lista de espera'}
                  </button>
                </form>
              )}
            </section>
          ) : null}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Resumen de tu cita
          </h2>

          {selectedService && selectedSpecialistOverride ? (
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Servicio</p>
                <p className="font-semibold text-slate-900">{selectedService.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Especialista</p>
                <p className="font-medium text-slate-800">
                  {selectedSpecialistOverride.specialistName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Fecha y hora</p>
                <p className="font-medium text-slate-800 tabular-nums">
                  {selectedSlot
                    ? `${selectedDate} · ${formatTimeInZone(selectedSlot.slot.startsAt, tenant.timezone)}`
                    : `${selectedDate} · Elige un horario`}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-slate-600">
                  Duración ({selectedSpecialistOverride.durationMinutes} min)
                </span>
                <span className="text-base font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(
                    selectedSpecialistOverride.priceCents,
                    selectedSpecialistOverride.currency,
                  )}
                </span>
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>
              Cancelaciones sin penalización hasta{' '}
              <strong className="font-semibold text-slate-800">{tenant.lateCancelHours}h</strong>{' '}
              antes del inicio de tu turno.
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
