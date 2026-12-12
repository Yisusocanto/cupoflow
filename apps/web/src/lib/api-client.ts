import {
  availabilityResponseSchema,
  healthResponseSchema,
  publicAppointmentViewSchema,
  publicOfferViewSchema,
  publicTenantProfileSchema,
  waitlistEntryResponseSchema,
  type AvailabilityResponse,
  type CreatePublicBookingInput,
  type CreateWaitlistEntryInput,
  type HealthResponse,
  type PublicAppointmentView,
  type PublicOfferView,
  type PublicTenantProfile,
  type WaitlistEntryResponse,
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

export interface ApiFieldError {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface HealthFetchResult {
  health: HealthResponse | null;
  error: string | null;
}

async function parseErrorPayload(response: Response): Promise<ApiError> {
  try {
    const payload = (await response.json()) as {
      message?: string | string[];
      errors?: ApiFieldError[];
    };
    const rawMessage = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message;
    return new ApiError(
      response.status,
      rawMessage ?? `Error HTTP ${response.status}`,
      payload.errors ?? [],
    );
  } catch {
    return new ApiError(response.status, `Error HTTP ${response.status}`);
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
    throw new ApiError(502, 'La respuesta de la API no coincide con el contrato esperado.');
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
        error: 'La respuesta del endpoint /health no cumple con el contrato esperado.',
      };
    }

    return {
      health: parsed.data,
      error: response.ok ? null : 'Uno o más servicios dependientes están degradados.',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'No se pudo conectar con la API.';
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
