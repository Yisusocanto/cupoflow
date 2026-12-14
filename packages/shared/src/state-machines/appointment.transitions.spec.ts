import { describe, expect, it } from 'vitest';
import {
  ACTIVE_BLOCKING_APPOINTMENT_STATUSES,
  canTransitionAppointmentStatus,
} from './appointment.transitions';

describe('appointment state machine', () => {
  it('allows valid lifecycle transitions', () => {
    expect(canTransitionAppointmentStatus('HOLD', 'CONFIRMED')).toBe(true);
    expect(canTransitionAppointmentStatus('HOLD', 'EXPIRED')).toBe(true);
    expect(canTransitionAppointmentStatus('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransitionAppointmentStatus('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'COMPLETED')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'IN_PROGRESS')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'NO_SHOW')).toBe(true);
    expect(canTransitionAppointmentStatus('IN_PROGRESS', 'COMPLETED')).toBe(true);
  });

  it('rejects invalid or terminal transitions', () => {
    expect(canTransitionAppointmentStatus('HOLD', 'CANCELLED')).toBe(false);
    expect(canTransitionAppointmentStatus('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransitionAppointmentStatus('CANCELLED', 'CONFIRMED')).toBe(false);
    expect(canTransitionAppointmentStatus('EXPIRED', 'CONFIRMED')).toBe(false);
    expect(canTransitionAppointmentStatus('NO_SHOW', 'COMPLETED')).toBe(false);
    expect(canTransitionAppointmentStatus('PENDING', 'COMPLETED')).toBe(false);
  });

  it('defines active blocking statuses matching the exclusion index', () => {
    expect(ACTIVE_BLOCKING_APPOINTMENT_STATUSES).toEqual([
      'HOLD',
      'PENDING',
      'CONFIRMED',
      'IN_PROGRESS',
    ]);
  });
});
