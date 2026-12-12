import { z } from 'zod';
import { appointmentStatusSchema } from '../enums/domain.enums';

export const createAppointmentSchema = z.object({
  specialistId: z.string().uuid(),
  serviceId: z.string().uuid(),
  customerId: z.string().uuid(),
  startsAt: z.string().datetime(),
  notes: z.string().trim().max(500).optional(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const listAppointmentsQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  specialistId: z.string().uuid().optional(),
  status: appointmentStatusSchema.optional(),
});

export type ListAppointmentsQueryInput = z.infer<typeof listAppointmentsQuerySchema>;

export const updateAppointmentStatusSchema = z.object({
  status: appointmentStatusSchema,
});

export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>;

export const updateAppointmentSchema = z
  .object({
    specialistId: z.string().uuid().optional(),
    startsAt: z.string().datetime().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
