import { z } from 'zod';
import { appLocaleSchema } from '../i18n/locales';

export const tenantSettingsResponseSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  timezone: z.string(),
  currency: z.string(),
  locale: appLocaleSchema,
  slotGranularityMinutes: z.number().int(),
  waitlistOfferTtlMinutes: z.number().int(),
  lateCancelHours: z.number().int(),
  minReliabilityScore: z.number().int(),
});

export type TenantSettingsResponse = z.infer<typeof tenantSettingsResponseSchema>;

export const updateTenantSettingsSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    industry: z.string().trim().min(2).max(40).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    currency: z.string().trim().toUpperCase().length(3).optional(),
    locale: appLocaleSchema.optional(),
    slotGranularityMinutes: z
      .number()
      .int()
      .refine((v) => v === 10 || v === 15 || v === 30, 'Granularity must be 10, 15, or 30')
      .optional(),
    waitlistOfferTtlMinutes: z.number().int().min(5).max(60).optional(),
    lateCancelHours: z.number().int().min(1).max(72).optional(),
    minReliabilityScore: z.number().int().min(0).max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateTenantSettingsInput = z.infer<typeof updateTenantSettingsSchema>;
