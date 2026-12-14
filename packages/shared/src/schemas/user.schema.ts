import { z } from 'zod';

export const staffAssignableRoleSchema = z.enum(['ADMIN', 'RECEPTIONIST', 'SPECIALIST']);

export type StaffAssignableRole = z.infer<typeof staffAssignableRoleSchema>;

export const createStaffUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  role: staffAssignableRoleSchema,
  specialistId: z.string().uuid().nullable().optional(),
});

export type CreateStaffUserInput = z.infer<typeof createStaffUserSchema>;

export const updateStaffUserSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    role: staffAssignableRoleSchema.optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).max(128).optional(),
    specialistId: z.string().uuid().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateStaffUserInput = z.infer<typeof updateStaffUserSchema>;

export const staffUserItemSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  role: z.enum(['OWNER', 'ADMIN', 'SPECIALIST', 'RECEPTIONIST']),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  specialist: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
    })
    .nullable(),
});

export type StaffUserItem = z.infer<typeof staffUserItemSchema>;
