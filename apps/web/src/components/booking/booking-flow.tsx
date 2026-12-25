'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
import { useLocale, useTranslations } from 'next-intl';
import type {
  AppLocale,
  AvailabilityResponse,
  AvailableSlot,
  PublicAppointmentView,
  PublicTenantProfile,
  WaitlistEntryResponse,
} from '@cupoflow/shared';
import { PoweredByFooter } from '@/components/booking/powered-by-footer';
import { CfDatePicker } from '@/components/ui/cf-date-picker';
import { CfTimePicker } from '@/components/ui/cf-time-picker';
import { PublicHeader } from '@/components/ui/public-header';
import { Link } from '@/i18n/navigation';
import {
  ApiError,
  createPublicBooking,
  fetchPublicAvailability,
  joinPublicWaitlist,
} from '@/lib/api-client';
import { getIndustryMeta } from '@/lib/booking-seo';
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
  const locale = useLocale() as AppLocale;
  const t = useTranslations('booking.flow');
  const tPage = useTranslations('booking.bookPage');
  const { tenant, services, specialists } = profile;
  const industryMeta = getIndustryMeta(tenant.industry, locale);
  const todayInZone = useMemo(() => getTodayDateInZone(tenant.timezone), [tenant.timezone]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id ?? '');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('any');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDefaultBookingDate(tenant.timezone),
  );
  const [refreshCounter, setRefreshCounter] = useState(0);

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(Boolean(services[0]?.id));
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

  useEffect(() => {
    if (!selectedServiceId || !selectedDate) {
      return;
    }

    let active = true;
    const run = async () => {
      try {
        const response = await fetchPublicAvailability(tenant.slug, {
          date: selectedDate,
          serviceId: selectedServiceId,
          specialistId: selectedSpecialistId === 'any' ? undefined : selectedSpecialistId,
        });
        if (!active) return;
        setAvailability(response);
        setAvailabilityError(null);
      } catch (error) {
        if (!active) return;
        setAvailabilityError(
          error instanceof ApiError ? error.message : t('loadAvailabilityError'),
        );
        setAvailability(null);
      } finally {
        if (active) {
          setLoadingSlots(false);
        }
      }
    };
    void run();

    return () => {
      active = false;
    };
  }, [refreshCounter, selectedDate, selectedServiceId, selectedSpecialistId, t, tenant.slug]);

  const resetSelectionState = () => {
    setSelectedSlot(null);
    setBookingError(null);
    setWaitlistConfirmation(null);
    setWaitlistError(null);
    setLoadingSlots(true);
    setAvailabilityError(null);
  };

  const handleServiceSelect = (serviceId: string) => {
    resetSelectionState();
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

  const handleSpecialistSelect = (specialistId: string) => {
    resetSelectionState();
    setSelectedSpecialistId(specialistId);
  };

  const handleDateChange = (nextDate: string) => {
    resetSelectionState();
    setSelectedDate(nextDate);
  };

  const totalSlotsCount = useMemo(() => {
    if (!availability) {
      return 0;
    }
    return availability.specialists.reduce((acc, item) => acc + item.slots.length, 0);
  }, [availability]);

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
        notes: notes.trim() || undefined,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
        },
      });
      setConfirmedBooking(booking);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setBookingError(t('bookingConflictError'));
        setSelectedSlot(null);
        setLoadingSlots(true);
        setRefreshCounter((prev) => prev + 1);
      } else {
        setBookingError(error instanceof ApiError ? error.message : t('bookingErrorFallback'));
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
      const entry = await joinPublicWaitlist(tenant.slug, {
        serviceId: selectedService.id,
        preferredSpecialistId: selectedSpecialistId === 'any' ? null : selectedSpecialistId,
        preferredDate: selectedDate,
        windowStartLocal,
        windowEndLocal,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
        },
      });
      setWaitlistConfirmation(entry);
    } catch (error) {
      setWaitlistError(error instanceof ApiError ? error.message : t('waitlistErrorFallback'));
    } finally {
      setSubmittingWaitlist(false);
    }
  };

  const handleStartOver = () => {
    setConfirmedBooking(null);
    setWaitlistConfirmation(null);
    setSelectedSlot(null);
    setShowWaitlistForm(false);
    setNotes('');
    setLoadingSlots(true);
    setRefreshCounter((prev) => prev + 1);
  };

  if (confirmedBooking) {
    return (
      <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
        <PublicHeader businessName={tenant.name} />
        <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
          <div className="cf-plate space-y-6 rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[var(--cf-ink)]">
                  {t('successBookingTitle')}
                </h1>
                <p className="mt-1 text-sm text-[var(--cf-ink-2)]">
                  {t('successBookingBody', { business: tenant.name })}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('specialistLabel')}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--cf-ink)]">
                  {confirmedBooking.specialist.name}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                  {t('dateLabel')}
                </dt>
                <dd className="mt-1 text-sm font-semibold capitalize text-[var(--cf-ink)]">
                  {formatDateInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone, locale)}
                  {' · '}
                  {formatTimeInZone(confirmedBooking.startsAt, confirmedBooking.tenant.timezone, locale)}
                </dd>
              </div>
            </dl>

            {confirmedBooking.telegramConnectUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] p-4">
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                    <Send className="h-4 w-4 text-[var(--cf-accent)]" />
                    <span>{t('telegramTitle')}</span>
                  </p>
                  <p className="text-xs text-[var(--cf-ink-2)]">{t('telegramBody')}</p>
                </div>
                <a
                  href={confirmedBooking.telegramConnectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full bg-[var(--cf-accent)] px-4 py-2 text-xs font-semibold text-[var(--cf-accent-ink)] transition hover:brightness-110"
                >
                  {t('telegramCta')}
                </a>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <Link
                href={{
                  pathname: '/manage/[token]',
                  params: { token: confirmedBooking.publicToken },
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-5 py-2.5 text-sm font-medium text-[var(--cf-surface)] transition hover:opacity-90"
              >
                <span>{t('manageButton')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleStartOver}
                className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
              >
                {t('bookAnother')}
              </button>
            </div>
          </div>
          <PoweredByFooter source="booking_page" tenantSlug={tenant.slug} />
        </main>
      </div>
    );
  }

  if (waitlistConfirmation) {
    return (
      <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
        <PublicHeader businessName={tenant.name} />
        <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
          <div className="cf-plate space-y-6 rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--cf-solar-soft)] text-[var(--cf-solar)]">
                <BellRing className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[var(--cf-ink)]">
                  {t('successWaitlistTitle')}
                </h1>
                <p className="mt-1 text-sm text-[var(--cf-ink-2)]">
                  {t('successWaitlistBody', {
                    service: waitlistConfirmation.serviceName,
                    date: waitlistConfirmation.preferredDate,
                    start: waitlistConfirmation.windowStartLocal,
                    end: waitlistConfirmation.windowEndLocal,
                  })}
                </p>
              </div>
            </div>

            {waitlistConfirmation.telegramConnectUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] p-4">
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                    <Send className="h-4 w-4 text-[var(--cf-accent)]" />
                    <span>{t('telegramTitle')}</span>
                  </p>
                  <p className="text-xs text-[var(--cf-ink-2)]">{t('telegramBody')}</p>
                </div>
                <a
                  href={waitlistConfirmation.telegramConnectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full bg-[var(--cf-accent)] px-4 py-2 text-xs font-semibold text-[var(--cf-accent-ink)] transition hover:brightness-110"
                >
                  {t('telegramCta')}
                </a>
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleStartOver}
              className="inline-flex w-full items-center justify-center rounded-full bg-[var(--cf-ink)] px-5 py-2.5 text-sm font-medium text-[var(--cf-surface)] transition hover:opacity-90"
            >
              {t('bookAnother')}
            </button>
          </div>
          <PoweredByFooter source="booking_page" tenantSlug={tenant.slug} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader businessName={tenant.name} />

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
        <section className="mb-8 max-w-2xl space-y-3">
          <span className="cf-kicker">
            {tPage('heroEyebrow', { industry: industryMeta.label })}
          </span>
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.032em] text-[var(--cf-ink)]">
            {tenant.name}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
            {tPage('heroLead')}
          </p>
          <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px] text-[var(--cf-ink-2)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--cf-accent)]" />
              {tPage('statNoAccount')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1">
              <Clock className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
              {tPage('statBuffers')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3 py-1">
              <BellRing className="h-3.5 w-3.5 text-[var(--cf-solar)]" />
              {tPage('statWaitlist')}
            </span>
          </div>
        </section>

        <div className="space-y-6">
          <section className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
              {t('step1Title')}
            </h2>
            {services.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--cf-ink-2)]">{t('step1Empty')}</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {services.map((service) => {
                  const active = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => handleServiceSelect(service.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)]'
                          : 'border-[var(--cf-border)] bg-[var(--cf-surface)] hover:border-[var(--cf-border-strong)]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--cf-ink)]">{service.name}</p>
                        {service.description ? (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                            {service.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="mt-3 flex items-center justify-between font-mono text-xs">
                        <span className="text-[var(--cf-ink-2)]">
                          {t('minutesLabel', { minutes: service.durationMinutes })}
                        </span>
                        <span className="font-semibold text-[var(--cf-ink)] tabular-nums">
                          {formatCurrency(service.priceCents, service.currency, locale)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {selectedService ? (
            <section className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                {t('step2Title')}
              </h2>

              <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
                <div>
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    <UserRound className="h-3.5 w-3.5" />
                    <span>{t('specialistLabel')}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSpecialistSelect('any')}
                      className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${
                        selectedSpecialistId === 'any'
                          ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                          : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                      }`}
                    >
                      {t('anySpecialist')}
                    </button>
                    {eligibleSpecialists.map((spec) => (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => handleSpecialistSelect(spec.id)}
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                          selectedSpecialistId === spec.id
                            ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
                            : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: spec.colorHex }}
                        />
                        <span>{spec.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>{t('dateLabel')}</span>
                  </p>
                  <CfDatePicker
                    value={selectedDate}
                    minDate={todayInZone}
                    onChange={handleDateChange}
                  />
                </div>
              </div>

              <div className="mt-6 border-t border-[var(--cf-border)] pt-5">
                {loadingSlots ? (
                  <p className="font-mono text-xs text-[var(--cf-ink-3)]">{t('loadingSlots')}</p>
                ) : availabilityError ? (
                  <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                    {availabilityError}
                  </div>
                ) : totalSlotsCount === 0 ? (
                  <div className="space-y-3 rounded-2xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-5">
                    <p className="text-sm font-semibold text-[var(--cf-ink)]">{t('noSlotsTitle')}</p>
                    <p className="text-xs text-[var(--cf-ink-2)]">{t('noSlotsBody')}</p>
                    <button
                      type="button"
                      onClick={() => setShowWaitlistForm(true)}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--cf-solar)] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      <span>{t('joinWaitlistCta')}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                        {t('availableSlotsTitle')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlot(null);
                          setShowWaitlistForm((prev) => !prev);
                        }}
                        className="font-mono text-[11px] text-[var(--cf-accent)] hover:underline"
                      >
                        {t('joinWaitlistCta')}
                      </button>
                    </div>

                    {availability?.specialists
                      .filter((group) => group.slots.length > 0)
                      .map((group) => {
                        const specMeta = specialists.find((s) => s.id === group.specialistId);
                        const link = specMeta?.services.find(
                          (item) => item.serviceId === selectedService.id,
                        );
                        const priceCents = link?.priceCents ?? selectedService.priceCents;
                        const durationMinutes =
                          link?.durationMinutes ?? selectedService.durationMinutes;

                        return (
                          <div key={group.specialistId} className="space-y-2">
                            <p className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-ink)]">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: specMeta?.colorHex ?? '#1D5BF5' }}
                              />
                              <span>{group.specialistName}</span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {group.slots.map((slot) => {
                                const isSelected =
                                  selectedSlot?.specialistId === group.specialistId &&
                                  selectedSlot?.slot.startsAt === slot.startsAt;
                                return (
                                  <button
                                    key={slot.startsAt}
                                    type="button"
                                    onClick={() => {
                                      setShowWaitlistForm(false);
                                      setSelectedSlot({
                                        specialistId: group.specialistId,
                                        specialistName: group.specialistName,
                                        slot,
                                        priceCents,
                                        durationMinutes,
                                        currency: selectedService.currency,
                                      });
                                    }}
                                    className={`rounded-full px-3.5 py-2 font-mono text-xs tabular-nums transition ${
                                      isSelected
                                        ? 'bg-[var(--cf-accent)] text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)]'
                                        : 'border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink)] hover:border-[var(--cf-accent)]'
                                    }`}
                                  >
                                    {formatTimeInZone(slot.startsAt, tenant.timezone, locale)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {selectedSlot && selectedService && !showWaitlistForm ? (
            <section className="cf-plate rounded-[22px] border-2 border-[var(--cf-accent)]/40 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                {t('step3Title')}
              </h2>
              <p className="mt-1 font-mono text-xs text-[var(--cf-accent)]">
                {t('selectedSummary', {
                  service: selectedService.name,
                  specialist: selectedSlot.specialistName,
                  date: formatDateInZone(selectedSlot.slot.startsAt, tenant.timezone, locale),
                  time: formatTimeInZone(selectedSlot.slot.startsAt, tenant.timezone, locale),
                })}
              </p>

              <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="book-name"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      {t('fullNameLabel')}
                    </label>
                    <input
                      id="book-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder={t('fullNamePlaceholder')}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="book-phone"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      {t('phoneLabel')}
                    </label>
                    <input
                      id="book-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder={t('phonePlaceholder')}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="book-email"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('emailLabel')}
                  </label>
                  <input
                    id="book-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t('emailPlaceholder')}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label
                    htmlFor="book-notes"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('notesLabel')}
                  </label>
                  <textarea
                    id="book-notes"
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder={t('notesPlaceholder')}
                    className={INPUT_CLASS}
                  />
                </div>

                {bookingError ? (
                  <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                    {bookingError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-6 py-3 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  <span>{submittingBooking ? t('confirming') : t('confirmBooking')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>
          ) : null}

          {showWaitlistForm && selectedService ? (
            <section className="cf-plate rounded-[22px] border-2 border-[var(--cf-solar)]/40 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-[var(--cf-ink)]">
                {t('waitlistHeading')}
              </h2>
              <p className="mt-1 text-xs text-[var(--cf-ink-2)]">{t('waitlistLead')}</p>

              <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                      {t('windowStartLabel')}
                    </p>
                    <CfTimePicker value={windowStartLocal} onChange={setWindowStartLocal} />
                  </div>
                  <div>
                    <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                      {t('windowEndLabel')}
                    </p>
                    <CfTimePicker value={windowEndLocal} onChange={setWindowEndLocal} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wl-name"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      {t('fullNameLabel')}
                    </label>
                    <input
                      id="wl-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder={t('fullNamePlaceholder')}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wl-phone"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                    >
                      {t('phoneLabel')}
                    </label>
                    <input
                      id="wl-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder={t('phonePlaceholder')}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wl-email"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    {t('emailLabel')}
                  </label>
                  <input
                    id="wl-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t('emailPlaceholder')}
                    className={INPUT_CLASS}
                  />
                </div>

                {waitlistError ? (
                  <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                    {waitlistError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submittingWaitlist}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-solar)] px-6 py-3 text-sm font-medium text-white shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  <BellRing className="h-4 w-4" />
                  <span>{submittingWaitlist ? t('joiningWaitlist') : t('joinWaitlistSubmit')}</span>
                </button>
              </form>
            </section>
          ) : null}
        </div>

        <PoweredByFooter source="booking_page" tenantSlug={tenant.slug} />
      </main>
    </div>
  );
}
