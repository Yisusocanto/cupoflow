import { z } from 'zod';

export const LOCAL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const availabilityQuerySchema = z.object({
  date: z.string().regex(LOCAL_DATE_REGEX, 'Expected YYYY-MM-DD date format'),
  serviceId: z.string().uuid(),
  specialistId: z.string().uuid().optional(),
});

export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;

export const availableSlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  blockedEndsAt: z.string().datetime(),
});

export type AvailableSlot = z.infer<typeof availableSlotSchema>;

export const specialistAvailabilitySchema = z.object({
  specialistId: z.string().uuid(),
  specialistName: z.string(),
  colorHex: z.string(),
  durationMinutes: z.number().int().positive(),
  bufferMinutes: z.number().int().nonnegative(),
  priceCents: z.number().int().nonnegative(),
  currency: z.string(),
  slots: z.array(availableSlotSchema),
});

export type SpecialistAvailability = z.infer<typeof specialistAvailabilitySchema>;

export const availabilityResponseSchema = z.object({
  date: z.string(),
  timezone: z.string(),
  serviceId: z.string().uuid(),
  specialists: z.array(specialistAvailabilitySchema),
});

export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>;
