import { healthResponseSchema, type HealthResponse } from '@cupoflow/shared';

const DEFAULT_API_URL = 'http://localhost:3001/api/v1';

export interface HealthFetchResult {
  health: HealthResponse | null;
  error: string | null;
}

export async function fetchHealthStatus(): Promise<HealthFetchResult> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;

  try {
    const response = await fetch(`${apiUrl}/health`, {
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
