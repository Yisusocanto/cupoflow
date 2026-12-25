import type { AppLocale, AppointmentStatus } from '@cupoflow/shared';

export function toIntlLocale(locale: AppLocale = 'en'): string {
  return locale === 'es' ? 'es-ES' : 'en-US';
}

export const APPOINTMENT_STATUS_BADGE: Record<AppointmentStatus, string> = {
  HOLD: 'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  PENDING: 'bg-[var(--cf-accent-soft)] text-[var(--cf-accent)] border-[var(--cf-accent)]/30',
  CONFIRMED: 'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/30',
  IN_PROGRESS: 'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/40',
  COMPLETED: 'bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] border-[var(--cf-border-strong)]',
  CANCELLED: 'bg-[var(--cf-danger-soft)] text-[var(--cf-danger)] border-[var(--cf-danger)]/30',
  NO_SHOW: 'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  EXPIRED: 'bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)] border-[var(--cf-border)]',
};

const FALLBACK_LABELS_EN: Record<AppointmentStatus, string> = {
  HOLD: 'HOLD slot',
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No-show',
  EXPIRED: 'Expired',
};

const FALLBACK_LABELS_ES: Record<AppointmentStatus, string> = {
  HOLD: 'Reserva HOLD',
  PENDING: 'Por confirmar',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'En atención',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
  EXPIRED: 'Expirada',
};

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = (Object.keys(APPOINTMENT_STATUS_BADGE) as AppointmentStatus[]).reduce(
  (acc, status) => {
    acc[status] = {
      label: FALLBACK_LABELS_EN[status],
      badgeClass: APPOINTMENT_STATUS_BADGE[status],
    };
    return acc;
  },
  {} as Record<AppointmentStatus, { label: string; badgeClass: string }>,
);

export function getAppointmentStatusMeta(status: AppointmentStatus, locale: AppLocale = 'en') {
  return {
    label: locale === 'es' ? FALLBACK_LABELS_ES[status] : FALLBACK_LABELS_EN[status],
    badgeClass: APPOINTMENT_STATUS_BADGE[status],
  };
}

export function formatCurrency(
  priceCents: number,
  currency = 'USD',
  locale: AppLocale = 'en',
): string {
  return new Intl.NumberFormat(toIntlLocale(locale), {
    style: 'currency',
    currency,
    minimumFractionDigits: priceCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceCents / 100);
}

export function formatTimeInZone(
  isoString: string,
  timezone: string,
  locale: AppLocale = 'en',
): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: locale === 'en',
  }).format(new Date(isoString));
}

export function formatDateInZone(
  isoString: string,
  timezone: string,
  locale: AppLocale = 'en',
): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(isoString));
}

export function getTodayDateInZone(timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === 'year')?.value ?? '2026';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getMinutesInZone(isoString: string, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(isoString));

  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
  return (hour % 24) * 60 + minute;
}

export function shiftLocalDate(dateStr: string, deltaDays: number): string {
  const [yearPart, monthPart, dayPart] = dateStr.split('-').map(Number);
  const utc = Date.UTC(yearPart ?? 2026, (monthPart ?? 1) - 1, (dayPart ?? 1) + deltaDays);
  return new Date(utc).toISOString().slice(0, 10);
}
