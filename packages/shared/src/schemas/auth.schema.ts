import { z } from 'zod';
import { userRoleSchema } from '../enums/domain.enums';
import { appLocaleSchema } from '../i18n/locales';

export const TENANT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const registerTenantSchema = z.object({
  tenantName: z.string().trim().min(2).max(120),
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(TENANT_SLUG_REGEX, 'Slug must use lowercase letters, numbers, and hyphens only'),
  timezone: z.string().trim().min(1).max(64).default('America/Caracas'),
  industry: z.string().trim().min(2).max(40).default('clinic'),
  locale: appLocaleSchema.default('en'),
  ownerFullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
});

export type RegisterTenantInput = z.infer<typeof registerTenantSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(TENANT_SLUG_REGEX, 'Invalid tenant slug')
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const authUserSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  role: userRoleSchema,
  specialistId: z.string().uuid().nullable().optional(),
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const authTenantSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  timezone: z.string(),
  currency: z.string(),
  locale: appLocaleSchema,
});

export type AuthTenant = z.infer<typeof authTenantSchema>;

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: authUserSchema,
  tenant: authTenantSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;

export const workspaceChoiceSchema = z.object({
  slug: z.string(),
  name: z.string(),
  role: userRoleSchema,
});

export type WorkspaceChoice = z.infer<typeof workspaceChoiceSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(TENANT_SLUG_REGEX, 'Invalid tenant slug')
    .optional(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(32).max(256),
  password: z.string().min(8).max(128),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const authMessageResponseSchema = z.object({
  message: z.string(),
});

export type AuthMessageResponse = z.infer<typeof authMessageResponseSchema>;
