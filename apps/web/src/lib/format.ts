import type { AppointmentStatus } from '@cupoflow/shared';

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  HOLD: {
    label: 'En reserva temporal',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  PENDING: {
    label: 'Pendiente por confirmar',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  CONFIRMED: {
    label: 'Confirmada',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  IN_PROGRESS: {
    label: 'En atención',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  COMPLETED: {
    label: 'Completada',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  CANCELLED: {
    label: 'Cancelada',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  NO_SHOW: {
    label: 'No asistió',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  EXPIRED: {
    label: 'Expirada',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
  },
};

export function formatCurrency(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    minimumFractionDigits: priceCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceCents / 100);
}

export function formatTimeInZone(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString));
}

export function formatDateInZone(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('es-CO', {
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
