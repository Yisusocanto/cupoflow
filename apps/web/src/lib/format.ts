import type { AppointmentStatus } from '@cupoflow/shared';

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  HOLD: {
    label: 'Reserva HOLD',
    badgeClass:
      'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  },
  PENDING: {
    label: 'Por confirmar',
    badgeClass:
      'bg-[var(--cf-accent-soft)] text-[var(--cf-accent)] border-[var(--cf-accent)]/30',
  },
  CONFIRMED: {
    label: 'Confirmada',
    badgeClass:
      'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/30',
  },
  IN_PROGRESS: {
    label: 'En atención',
    badgeClass:
      'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/40',
  },
  COMPLETED: {
    label: 'Completada',
    badgeClass:
      'bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] border-[var(--cf-border-strong)]',
  },
  CANCELLED: {
    label: 'Cancelada',
    badgeClass:
      'bg-[var(--cf-danger-soft)] text-[var(--cf-danger)] border-[var(--cf-danger)]/30',
  },
  NO_SHOW: {
    label: 'No asistió',
    badgeClass:
      'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  },
  EXPIRED: {
    label: 'Expirada',
    badgeClass:
      'bg-[var(--cf-surface-2)] text-[var(--cf-ink-3)] border-[var(--cf-border)]',
  },
};

export function formatCurrency(priceCents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: priceCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceCents / 100);
}

export function formatTimeInZone(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString));
}

export function formatDateInZone(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('es-VE', {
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
