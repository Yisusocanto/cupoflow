import { describe, expect, it } from 'vitest';
import { formatRoleLabel, getRolePermissions } from './role-permissions';

describe('role permissions domain', () => {
  it('returns all-false safe defaults when role is missing', () => {
    for (const missing of [null, undefined]) {
      const permissions = getRolePermissions(missing);
      expect(Object.values(permissions).every((value) => value === false)).toBe(true);
    }
  });

  it('grants full operational and administrative permissions to OWNER and ADMIN', () => {
    for (const role of ['OWNER', 'ADMIN'] as const) {
      const permissions = getRolePermissions(role);
      expect(permissions.isSpecialistOnly).toBe(false);
      expect(permissions.canManageAppointments).toBe(true);
      expect(permissions.canUpdateAppointmentStatus).toBe(true);
      expect(permissions.canManageWaitlist).toBe(true);
      expect(permissions.canManageCustomers).toBe(true);
      expect(permissions.canViewServices).toBe(true);
      expect(permissions.canManageServices).toBe(true);
      expect(permissions.canViewSpecialists).toBe(true);
      expect(permissions.canManageSpecialists).toBe(true);
      expect(permissions.canManageSchedules).toBe(true);
      expect(permissions.canManageTimeOff).toBe(true);
      expect(permissions.canManageTeam).toBe(true);
      expect(permissions.canViewSettings).toBe(true);
      expect(permissions.canManageSettings).toBe(true);
      expect(permissions.canViewAllAnalytics).toBe(true);
    }
  });

  it('scopes RECEPTIONIST to day-to-day operations and read-only catalog/settings', () => {
    const permissions = getRolePermissions('RECEPTIONIST');
    expect(permissions.isSpecialistOnly).toBe(false);
    expect(permissions.canManageAppointments).toBe(true);
    expect(permissions.canUpdateAppointmentStatus).toBe(true);
    expect(permissions.canManageWaitlist).toBe(true);
    expect(permissions.canManageCustomers).toBe(true);
    expect(permissions.canViewServices).toBe(true);
    expect(permissions.canViewSpecialists).toBe(true);
    expect(permissions.canViewSettings).toBe(true);
    expect(permissions.canViewAllAnalytics).toBe(true);

    expect(permissions.canManageServices).toBe(false);
    expect(permissions.canManageSpecialists).toBe(false);
    expect(permissions.canManageSchedules).toBe(false);
    expect(permissions.canManageTimeOff).toBe(false);
    expect(permissions.canManageTeam).toBe(false);
    expect(permissions.canManageSettings).toBe(false);
  });

  it('restricts SPECIALIST strictly to personal schedule and appointment status updates', () => {
    const permissions = getRolePermissions('SPECIALIST');
    expect(permissions.isSpecialistOnly).toBe(true);
    expect(permissions.canUpdateAppointmentStatus).toBe(true);

    expect(permissions.canManageAppointments).toBe(false);
    expect(permissions.canManageWaitlist).toBe(false);
    expect(permissions.canManageCustomers).toBe(false);
    expect(permissions.canViewServices).toBe(false);
    expect(permissions.canManageServices).toBe(false);
    expect(permissions.canViewSpecialists).toBe(false);
    expect(permissions.canManageSpecialists).toBe(false);
    expect(permissions.canManageSchedules).toBe(false);
    expect(permissions.canManageTimeOff).toBe(false);
    expect(permissions.canManageTeam).toBe(false);
    expect(permissions.canViewSettings).toBe(false);
    expect(permissions.canManageSettings).toBe(false);
    expect(permissions.canViewAllAnalytics).toBe(false);
  });

  it('formats localized role labels in Spanish', () => {
    expect(formatRoleLabel('OWNER')).toBe('Propietario');
    expect(formatRoleLabel('ADMIN')).toBe('Administrador');
    expect(formatRoleLabel('RECEPTIONIST')).toBe('Recepción');
    expect(formatRoleLabel('SPECIALIST')).toBe('Especialista');
  });
});
