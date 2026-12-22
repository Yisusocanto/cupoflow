import { z } from 'zod';

export const serviceStatusSchema = z.object({
  status: z.enum(['up', 'down']),
  latencyMs: z.number().nonnegative().optional(),
  error: z.string().optional(),
});

export type ServiceStatus = z.infer<typeof serviceStatusSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  timestamp: z.string(),
  uptimeSeconds: z.number().nonnegative(),
  services: z.object({
    database: serviceStatusSchema,
    redis: serviceStatusSchema,
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const livenessResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.string(),
  uptimeSeconds: z.number().nonnegative(),
});

export type LivenessResponse = z.infer<typeof livenessResponseSchema>;
