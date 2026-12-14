import type { AppointmentStatus } from '../enums/domain.enums';

export const ACTIVE_BLOCKING_APPOINTMENT_STATUSES = [
  'HOLD',
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
] as const satisfies readonly AppointmentStatus[];

export const ALLOWED_APPOINTMENT_TRANSITIONS: Record<
  AppointmentStatus,
  readonly AppointmentStatus[]
> = {
  HOLD: ['CONFIRMED', 'EXPIRED'],
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
  EXPIRED: [],
};

export function canTransitionAppointmentStatus(
  from: AppointmentStatus,
  to: AppointmentStatus,
): boolean {
  return ALLOWED_APPOINTMENT_TRANSITIONS[from].includes(to);
}
