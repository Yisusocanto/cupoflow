import { z } from 'zod';

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().toLowerCase().email().optional(),
  telegramChatId: z.string().trim().min(1).max(64).optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(5).max(30).optional(),
    email: z.string().trim().toLowerCase().email().nullable().optional(),
    telegramChatId: z.string().trim().min(1).max(64).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
