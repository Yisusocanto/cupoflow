import type { UserRole } from '../enums/domain.enums';

export interface RolePermissions {
  isSpecialistOnly: boolean;
  canManageAppointments: boolean;
  canUpdateAppointmentStatus: boolean;
  canManageWaitlist: boolean;
  canManageCustomers: boolean;
  canViewServices: boolean;
  canManageServices: boolean;
  canViewSpecialists: boolean;
  canManageSpecialists: boolean;
  canManageSchedules: boolean;
  canManageTimeOff: boolean;
  canManageTeam: boolean;
  canViewSettings: boolean;
  canManageSettings: boolean;
  canViewAllAnalytics: boolean;
}

const NO_PERMISSIONS: RolePermissions = {
  isSpecialistOnly: false,
  canManageAppointments: false,
  canUpdateAppointmentStatus: false,
  canManageWaitlist: false,
  canManageCustomers: false,
  canViewServices: false,
  canManageServices: false,
  canViewSpecialists: false,
  canManageSpecialists: false,
  canManageSchedules: false,
  canManageTimeOff: false,
  canManageTeam: false,
  canViewSettings: false,
  canManageSettings: false,
  canViewAllAnalytics: false,
};

const ROLE_PERMISSIONS_MAP: Record<UserRole, RolePermissions> = {
  OWNER: {
    isSpecialistOnly: false,
    canManageAppointments: true,
    canUpdateAppointmentStatus: true,
    canManageWaitlist: true,
    canManageCustomers: true,
    canViewServices: true,
    canManageServices: true,
    canViewSpecialists: true,
    canManageSpecialists: true,
    canManageSchedules: true,
    canManageTimeOff: true,
    canManageTeam: true,
    canViewSettings: true,
    canManageSettings: true,
    canViewAllAnalytics: true,
  },
  ADMIN: {
    isSpecialistOnly: false,
    canManageAppointments: true,
    canUpdateAppointmentStatus: true,
    canManageWaitlist: true,
    canManageCustomers: true,
    canViewServices: true,
    canManageServices: true,
    canViewSpecialists: true,
    canManageSpecialists: true,
    canManageSchedules: true,
    canManageTimeOff: true,
    canManageTeam: true,
    canViewSettings: true,
    canManageSettings: true,
    canViewAllAnalytics: true,
  },
  RECEPTIONIST: {
    isSpecialistOnly: false,
    canManageAppointments: true,
    canUpdateAppointmentStatus: true,
    canManageWaitlist: true,
    canManageCustomers: true,
    canViewServices: true,
    canManageServices: false,
    canViewSpecialists: true,
    canManageSpecialists: false,
    canManageSchedules: false,
    canManageTimeOff: false,
    canManageTeam: false,
    canViewSettings: true,
    canManageSettings: false,
    canViewAllAnalytics: true,
  },
  SPECIALIST: {
    isSpecialistOnly: true,
    canManageAppointments: false,
    canUpdateAppointmentStatus: true,
    canManageWaitlist: false,
    canManageCustomers: false,
    canViewServices: false,
    canManageServices: false,
    canViewSpecialists: false,
    canManageSpecialists: false,
    canManageSchedules: false,
    canManageTimeOff: false,
    canManageTeam: false,
    canViewSettings: false,
    canManageSettings: false,
    canViewAllAnalytics: false,
  },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  OWNER: 'Propietario',
  ADMIN: 'Administrador',
  RECEPTIONIST: 'Recepción',
  SPECIALIST: 'Especialista',
};

export function getRolePermissions(role: UserRole | null | undefined): RolePermissions {
  if (!role) {
    return NO_PERMISSIONS;
  }
  return ROLE_PERMISSIONS_MAP[role];
}

export function formatRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}
