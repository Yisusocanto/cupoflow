import {
  availabilityResponseSchema,
  healthResponseSchema,
  publicAppointmentViewSchema,
  publicOfferViewSchema,
  publicTenantProfileSchema,
  resolveAppLocale,
  waitlistEntryResponseSchema,
  workspaceChoiceSchema,
  type AppLocale,
  type AvailabilityResponse,
  type CreatePublicBookingInput,
  type CreateWaitlistEntryInput,
  type HealthResponse,
  type PublicAppointmentView,
  type PublicOfferView,
  type PublicTenantProfile,
  type WaitlistEntryResponse,
  type WorkspaceChoice,
} from '@cupoflow/shared';

interface SafeParseSchema<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false };
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

function getRequestBaseUrl(): string {
  if (typeof window === 'undefined' && process.env.API_INTERNAL_URL) {
    return process.env.API_INTERNAL_URL;
  }
  return API_BASE_URL;
}

export function getClientLocale(): AppLocale {
  if (typeof document !== 'undefined') {
    return resolveAppLocale(document.documentElement.lang, 'en');
  }
  return 'en';
}

export interface ApiFieldError {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: ApiFieldError[] = [],
    public readonly code?: string,
    public readonly workspaces?: WorkspaceChoice[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface HealthFetchResult {
  health: HealthResponse | null;
  error: string | null;
}

const FIELD_LABELS: Record<AppLocale, Record<string, string>> = {
  en: {
    'customer.phone': 'Phone',
    phone: 'Phone',
    'customer.fullName': 'Full name',
    fullName: 'Full name',
    'customer.email': 'Email',
    email: 'Email',
    startsAt: 'Time slot',
    specialistId: 'Specialist',
    serviceId: 'Service',
    customerId: 'Client',
    notes: 'Notes',
    preferredDate: 'Date',
    windowStartLocal: 'Time window',
    windowEndLocal: 'Time window',
    password: 'Password',
  },
  es: {
    'customer.phone': 'Teléfono',
    phone: 'Teléfono',
    'customer.fullName': 'Nombre completo',
    fullName: 'Nombre completo',
    'customer.email': 'Correo electrónico',
    email: 'Correo electrónico',
    startsAt: 'Horario',
    specialistId: 'Especialista',
    serviceId: 'Servicio',
    customerId: 'Cliente',
    notes: 'Notas',
    preferredDate: 'Fecha',
    windowStartLocal: 'Franja horaria',
    windowEndLocal: 'Franja horaria',
    password: 'Contraseña',
  },
};

function translateValidationMessage(message: string, locale: AppLocale): string {
  if (locale === 'en') {
    if (message === 'Invalid phone number with country code') {
      return 'Enter a valid phone number with country code (e.g. +1 212 5550199)';
    }
    return message;
  }

  if (message === 'Invalid phone number with country code') {
    return 'Ingresa un teléfono válido con código de país (ej. +58 412 5551234)';
  }
  if (message === 'Invalid email') {
    return 'Correo electrónico inválido';
  }
  if (message === 'Invalid uuid') {
    return 'Selección inválida';
  }
  if (message === 'Invalid datetime') {
    return 'Fecha u hora inválida';
  }
  if (message === 'Required') {
    return 'Campo obligatorio';
  }
  if (message === 'windowStartLocal must be earlier than windowEndLocal') {
    return 'La hora de inicio debe ser anterior a la hora de fin';
  }
  const minMatch = /^String must contain at least (\d+) character\(s\)$/.exec(message);
  if (minMatch) {
    return `Debe tener al menos ${minMatch[1]} caracteres`;
  }
  return message;
}

function formatValidationErrors(errors: ApiFieldError[], locale: AppLocale): string {
  const labels = FIELD_LABELS[locale];
  return errors
    .map((issue) => {
      const label = labels[issue.path];
      const text = translateValidationMessage(issue.message, locale);
      return label ? `${label}: ${text}` : text;
    })
    .join('. ');
}

export async function parseErrorPayload(response: Response): Promise<ApiError> {
  const locale = getClientLocale();
  try {
    const payload = (await response.json()) as {
      message?: string | string[];
      errors?: ApiFieldError[];
      code?: string;
      workspaces?: unknown;
    };
    const fieldErrors = payload.errors ?? [];
    const rawMessage = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message;
    const resolvedMessage =
      fieldErrors.length > 0 && (!rawMessage || rawMessage === 'Validation failed')
        ? formatValidationErrors(fieldErrors, locale)
        : (rawMessage ?? `HTTP error ${response.status}`);
    const parsedWorkspaces = payload.workspaces
      ? workspaceChoiceSchema.array().safeParse(payload.workspaces)
      : null;
    return new ApiError(
      response.status,
      resolvedMessage,
      fieldErrors,
      typeof payload.code === 'string' ? payload.code : undefined,
      parsedWorkspaces?.success ? parsedWorkspaces.data : undefined,
    );
  } catch {
    return new ApiError(response.status, `HTTP error ${response.status}`);
  }
}

async function requestAndParse<T>(
  url: string,
  schema: SafeParseSchema<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw await parseErrorPayload(response);
  }

  const payload: unknown = await response.json();
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const locale = getClientLocale();
    throw new ApiError(
      502,
      locale === 'es'
        ? 'La respuesta de la API no coincide con el contrato esperado.'
        : 'The API response did not match the expected contract.',
    );
  }
  return parsed.data;
}

export async function fetchHealthStatus(): Promise<HealthFetchResult> {
  try {
    const response = await fetch(`${getRequestBaseUrl()}/health`, {
      cache: 'no-store',
    });

    const payload: unknown = await response.json();
    const parsed = healthResponseSchema.safeParse(payload);

    if (!parsed.success) {
      return {
        health: null,
        error: 'The /health response did not match the expected contract.',
      };
    }

    return {
      health: parsed.data,
      error: response.ok ? null : 'One or more dependent services are degraded.',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach the API.';
    return {
      health: null,
      error: message,
    };
  }
}

export async function fetchPublicTenantProfile(
  slug: string,
): Promise<PublicTenantProfile | null> {
  try {
    return await requestAndParse(
      `${getRequestBaseUrl()}/public/tenants/${encodeURIComponent(slug)}`,
      publicTenantProfileSchema,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function fetchPublicAvailability(
  slug: string,
  query: { date: string; serviceId: string; specialistId?: string },
): Promise<AvailabilityResponse> {
  const params = new URLSearchParams({
    date: query.date,
    serviceId: query.serviceId,
  });
  if (query.specialistId) {
    params.set('specialistId', query.specialistId);
  }

  return requestAndParse(
    `${getRequestBaseUrl()}/public/tenants/${encodeURIComponent(slug)}/availability?${params.toString()}`,
    availabilityResponseSchema,
  );
}

export async function createPublicBooking(
  slug: string,
  input: CreatePublicBookingInput,
): Promise<PublicAppointmentView> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/tenants/${encodeURIComponent(slug)}/bookings`,
    publicAppointmentViewSchema,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
}

export async function joinPublicWaitlist(
  slug: string,
  input: CreateWaitlistEntryInput,
): Promise<WaitlistEntryResponse> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/tenants/${encodeURIComponent(slug)}/waitlist`,
    waitlistEntryResponseSchema,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
}

export async function fetchPublicAppointment(
  token: string,
): Promise<PublicAppointmentView | null> {
  try {
    return await requestAndParse(
      `${getRequestBaseUrl()}/public/appointments/${encodeURIComponent(token)}`,
      publicAppointmentViewSchema,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function confirmPublicAppointment(token: string): Promise<PublicAppointmentView> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/appointments/${encodeURIComponent(token)}/confirm`,
    publicAppointmentViewSchema,
    { method: 'POST' },
  );
}

export async function cancelPublicAppointment(token: string): Promise<PublicAppointmentView> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/appointments/${encodeURIComponent(token)}/cancel`,
    publicAppointmentViewSchema,
    { method: 'POST' },
  );
}

export async function fetchPublicOffer(token: string): Promise<PublicOfferView | null> {
  try {
    return await requestAndParse(
      `${getRequestBaseUrl()}/public/offers/${encodeURIComponent(token)}`,
      publicOfferViewSchema,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function claimPublicOffer(token: string): Promise<PublicOfferView> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/offers/${encodeURIComponent(token)}/claim`,
    publicOfferViewSchema,
    { method: 'POST' },
  );
}

export async function declinePublicOffer(token: string): Promise<PublicOfferView> {
  return requestAndParse(
    `${getRequestBaseUrl()}/public/offers/${encodeURIComponent(token)}/decline`,
    publicOfferViewSchema,
    { method: 'POST' },
  );
}
