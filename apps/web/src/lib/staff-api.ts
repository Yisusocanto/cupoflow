import {
  authMessageResponseSchema,
  authResponseSchema,
  type AppointmentStatus,
  type AuthMessageResponse,
  type AuthResponse,
  type AuthTenant,
  type AuthUser,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterTenantInput,
  type ResetPasswordInput,
  type ScheduleTemplateItem,
  type StaffUserItem,
  type WaitlistEntryStatus,
} from '@cupoflow/shared';
import { API_BASE_URL, ApiError, getClientLocale, parseErrorPayload } from '@/lib/api-client';

export type { ScheduleTemplateItem, StaffUserItem };

export interface StaffService {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
  currency: string;
  isActive: boolean;
}

export interface StaffSpecialistServiceLink {
  specialistId: string;
  serviceId: string;
  customDurationMinutes: number | null;
  customBufferMinutes: number | null;
  customPriceCents: number | null;
  service: StaffService;
}

export interface StaffSpecialist {
  id: string;
  name: string;
  title: string | null;
  colorHex: string;
  isActive: boolean;
  specialistServices: StaffSpecialistServiceLink[];
  user?: {
    id: string;
    email: string;
    isActive: boolean;
  } | null;
}

export interface StaffWorkingHour {
  id: string;
  specialistId: string;
  dayOfWeek: number;
  startLocalTime: string;
  endLocalTime: string;
}

export interface StaffTimeOffBlock {
  id: string;
  specialistId: string | null;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface StaffCustomer {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  telegramChatId: string | null;
  reliabilityScore: number;
  completedCount: number;
  noShowCount: number;
  lateCancelCount: number;
  createdAt: string;
}

export interface StaffCustomerAppointmentItem {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  priceCentsSnapshot: number;
  currency: string;
  notes: string | null;
  publicToken: string;
  specialist: {
    id: string;
    name: string;
    colorHex: string;
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
  };
}

export interface StaffCustomerWaitlistItem {
  id: string;
  preferredDate: string;
  windowStartLocal: string;
  windowEndLocal: string;
  status: WaitlistEntryStatus;
  service: { id: string; name: string };
  preferredSpecialist: { id: string; name: string } | null;
}

export interface StaffCustomerDetail extends StaffCustomer {
  appointments: StaffCustomerAppointmentItem[];
  waitlistEntries: StaffCustomerWaitlistItem[];
}

export interface StaffAppointment {
  id: string;
  specialistId: string;
  serviceId: string;
  customerId: string;
  startsAt: string;
  endsAt: string;
  blockedEndsAt: string;
  status: AppointmentStatus;
  priceCentsSnapshot: number;
  currency: string;
  publicToken: string;
  notes: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  specialist: {
    id: string;
    name: string;
    colorHex: string;
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
    bufferMinutes: number;
  };
  customer: {
    id: string;
    fullName: string;
    phone: string;
    reliabilityScore: number;
  };
}

export interface SessionState {
  accessToken: string;
  user: AuthUser;
  tenant: AuthTenant;
}

async function parseStaffError(response: Response): Promise<ApiError> {
  return parseErrorPayload(response);
}

export async function loginRequest(input: LoginInput): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  const payload: unknown = await response.json();
  const parsed = authResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      502,
      getClientLocale() === 'es'
        ? 'Respuesta de autenticación inválida.'
        : 'Invalid authentication response.',
    );
  }
  return parsed.data;
}

export async function registerTenantRequest(input: RegisterTenantInput): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register-tenant`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  const payload: unknown = await response.json();
  const parsed = authResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      502,
      getClientLocale() === 'es'
        ? 'Respuesta de registro inválida.'
        : 'Invalid registration response.',
    );
  }
  return parsed.data;
}

export async function refreshSessionRequest(): Promise<AuthResponse | null> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  const payload: unknown = await response.json();
  const parsed = authResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return null;
  }
  return parsed.data;
}

export async function logoutRequest(): Promise<void> {
  await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

export async function forgotPasswordRequest(
  input: ForgotPasswordInput,
): Promise<AuthMessageResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  const payload: unknown = await response.json();
  const parsed = authMessageResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      502,
      getClientLocale() === 'es'
        ? 'Respuesta inesperada al solicitar recuperación.'
        : 'Unexpected response while requesting password reset.',
    );
  }
  return parsed.data;
}

export async function resetPasswordRequest(
  input: ResetPasswordInput,
): Promise<AuthMessageResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  const payload: unknown = await response.json();
  const parsed = authMessageResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      502,
      getClientLocale() === 'es'
        ? 'Respuesta inesperada al actualizar contraseña.'
        : 'Unexpected response while updating password.',
    );
  }
  return parsed.data;
}

export async function staffFetchJson<T>(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw await parseStaffError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
