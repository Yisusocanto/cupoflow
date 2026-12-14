import { z } from 'zod';
import { isValidNormalizedPhone, normalizePhoneNumber } from '../domain/phone';

const normalizedPhoneSchema = z
  .string()
  .trim()
  .min(5)
  .max(30)
  .transform(normalizePhoneNumber)
  .refine(
    isValidNormalizedPhone,
    'Ingresa un teléfono válido con código de país (ej. +58 412 5551234)',
  );

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: normalizedPhoneSchema,
  email: z.string().trim().toLowerCase().email().optional(),
  telegramChatId: z.string().trim().min(1).max(64).optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: normalizedPhoneSchema.optional(),
    email: z.string().trim().toLowerCase().email().nullable().optional(),
    telegramChatId: z.string().trim().min(1).max(64).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
