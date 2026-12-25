import { z } from 'zod';
import { isValidNormalizedPhone, normalizePhoneNumber } from '../domain/phone';
import { appointmentStatusSchema, waitlistEntryStatusSchema } from '../enums/domain.enums';
import { appLocaleSchema } from '../i18n/locales';
import { LOCAL_DATE_REGEX } from './availability.schema';
import { LOCAL_TIME_REGEX } from './catalog.schema';

const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().toLowerCase().email().optional(),
);

export const publicCustomerInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .min(5)
    .max(30)
    .transform(normalizePhoneNumber)
    .refine(
      isValidNormalizedPhone,
      'Invalid phone number with country code',
    ),
  email: optionalEmailSchema,
});

export type PublicCustomerInput = z.infer<typeof publicCustomerInputSchema>;

export const createPublicBookingSchema = z.object({
  specialistId: z.string().uuid(),
  serviceId: z.string().uuid(),
  startsAt: z.string().datetime(),
  notes: z.string().trim().max(500).optional(),
  customer: publicCustomerInputSchema,
});

export type CreatePublicBookingInput = z.infer<typeof createPublicBookingSchema>;

export const createWaitlistEntrySchema = z
  .object({
    serviceId: z.string().uuid(),
    preferredSpecialistId: z.string().uuid().nullable().optional(),
    preferredDate: z.string().regex(LOCAL_DATE_REGEX, 'Expected YYYY-MM-DD date format'),
    windowStartLocal: z.string().regex(LOCAL_TIME_REGEX, 'Expected HH:mm 24h format'),
    windowEndLocal: z.string().regex(LOCAL_TIME_REGEX, 'Expected HH:mm 24h format'),
    customer: publicCustomerInputSchema,
  })
  .refine((data) => data.windowStartLocal < data.windowEndLocal, {
    message: 'windowStartLocal must be earlier than windowEndLocal',
  });

export type CreateWaitlistEntryInput = z.infer<typeof createWaitlistEntrySchema>;

export const publicServiceItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  durationMinutes: z.number().int().positive(),
  bufferMinutes: z.number().int().nonnegative(),
  priceCents: z.number().int().nonnegative(),
  currency: z.string(),
});

export type PublicServiceItem = z.infer<typeof publicServiceItemSchema>;

export const publicSpecialistServiceSchema = z.object({
  serviceId: z.string().uuid(),
  durationMinutes: z.number().int().positive(),
  bufferMinutes: z.number().int().nonnegative(),
  priceCents: z.number().int().nonnegative(),
});

export const publicSpecialistItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  title: z.string().nullable(),
  colorHex: z.string(),
  services: z.array(publicSpecialistServiceSchema),
});

export type PublicSpecialistItem = z.infer<typeof publicSpecialistItemSchema>;

export const publicTenantProfileSchema = z.object({
  tenant: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    industry: z.string(),
    timezone: z.string(),
    currency: z.string(),
    locale: appLocaleSchema,
    slotGranularityMinutes: z.number().int().positive(),
    lateCancelHours: z.number().int().nonnegative(),
  }),
  services: z.array(publicServiceItemSchema),
  specialists: z.array(publicSpecialistItemSchema),
});

export type PublicTenantProfile = z.infer<typeof publicTenantProfileSchema>;

export const publicAppointmentViewSchema = z.object({
  id: z.string().uuid(),
  publicToken: z.string(),
  status: appointmentStatusSchema,
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  priceCentsSnapshot: z.number().int().nonnegative(),
  currency: z.string(),
  notes: z.string().nullable(),
  confirmedAt: z.string().datetime().nullable(),
  cancelledAt: z.string().datetime().nullable(),
  tenant: z.object({
    slug: z.string(),
    name: z.string(),
    timezone: z.string(),
    locale: appLocaleSchema,
    lateCancelHours: z.number().int().nonnegative(),
  }),
  service: z.object({
    id: z.string().uuid(),
    name: z.string(),
    durationMinutes: z.number().int().positive(),
  }),
  specialist: z.object({
    id: z.string().uuid(),
    name: z.string(),
    title: z.string().nullable(),
    colorHex: z.string(),
  }),
  customer: z.object({
    fullName: z.string(),
    phone: z.string(),
    reliabilityScore: z.number().int(),
    requiresDepositWarning: z.boolean(),
  }),
  telegramConnectUrl: z.string().url().nullable().optional(),
});

export type PublicAppointmentView = z.infer<typeof publicAppointmentViewSchema>;

export const waitlistEntryResponseSchema = z.object({
  id: z.string().uuid(),
  status: waitlistEntryStatusSchema,
  preferredDate: z.string(),
  windowStartLocal: z.string(),
  windowEndLocal: z.string(),
  priorityScore: z.number().int(),
  serviceName: z.string(),
  preferredSpecialistName: z.string().nullable(),
  telegramConnectUrl: z.string().url().nullable().optional(),
});

export type WaitlistEntryResponse = z.infer<typeof waitlistEntryResponseSchema>;
