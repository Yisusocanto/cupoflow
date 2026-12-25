import { z } from 'zod';
import {
  notificationChannelSchema,
  waitlistEntryStatusSchema,
  waitlistOfferStatusSchema,
} from '../enums/domain.enums';
import { appLocaleSchema } from '../i18n/locales';

export const publicOfferViewSchema = z.object({
  id: z.string().uuid(),
  claimToken: z.string(),
  status: waitlistOfferStatusSchema,
  expiresAt: z.string().datetime(),
  respondedAt: z.string().datetime().nullable(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  priceCentsSnapshot: z.number().int().nonnegative(),
  currency: z.string(),
  appointmentPublicToken: z.string(),
  tenant: z.object({
    slug: z.string(),
    name: z.string(),
    timezone: z.string(),
    locale: appLocaleSchema,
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
  }),
});

export type PublicOfferView = z.infer<typeof publicOfferViewSchema>;

export const dashboardWaitlistEntrySchema = z.object({
  id: z.string().uuid(),
  status: waitlistEntryStatusSchema,
  preferredDate: z.string(),
  windowStartLocal: z.string(),
  windowEndLocal: z.string(),
  priorityScore: z.number().int(),
  createdAt: z.string().datetime(),
  serviceName: z.string(),
  preferredSpecialistName: z.string().nullable(),
  customerName: z.string(),
  customerPhone: z.string(),
});

export type DashboardWaitlistEntry = z.infer<typeof dashboardWaitlistEntrySchema>;

export const dashboardWaitlistOfferSchema = z.object({
  id: z.string().uuid(),
  claimToken: z.string(),
  status: waitlistOfferStatusSchema,
  expiresAt: z.string().datetime(),
  respondedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  priceCentsSnapshot: z.number().int().nonnegative(),
  currency: z.string(),
  serviceName: z.string(),
  specialistName: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
});

export type DashboardWaitlistOffer = z.infer<typeof dashboardWaitlistOfferSchema>;

export const dashboardNotificationLogSchema = z.object({
  id: z.string().uuid(),
  channel: notificationChannelSchema,
  recipient: z.string(),
  template: z.string(),
  status: z.enum(['PENDING', 'SENT', 'FAILED']),
  externalId: z.string().nullable(),
  errorMessage: z.string().nullable(),
  createdAt: z.string().datetime(),
  sentAt: z.string().datetime().nullable(),
});

export type DashboardNotificationLog = z.infer<typeof dashboardNotificationLogSchema>;

export const dashboardWaitlistSummarySchema = z.object({
  metrics: z.object({
    activeEntriesCount: z.number().int().nonnegative(),
    pendingOffersCount: z.number().int().nonnegative(),
    acceptedOffersCount: z.number().int().nonnegative(),
    recoveredCents: z.number().int().nonnegative(),
    currency: z.string(),
  }),
  entries: z.array(dashboardWaitlistEntrySchema),
  offers: z.array(dashboardWaitlistOfferSchema),
  notifications: z.array(dashboardNotificationLogSchema),
});

export type DashboardWaitlistSummary = z.infer<typeof dashboardWaitlistSummarySchema>;

export const createStaffWaitlistEntrySchema = z
  .object({
    customerId: z.string().uuid(),
    serviceId: z.string().uuid(),
    preferredSpecialistId: z.string().uuid().nullable().optional(),
    preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    windowStartLocal: z.string().regex(/^\d{2}:\d{2}$/),
    windowEndLocal: z.string().regex(/^\d{2}:\d{2}$/),
  })
  .refine((data) => data.windowStartLocal < data.windowEndLocal, {
    message: 'windowStartLocal must be earlier than windowEndLocal',
  });

export type CreateStaffWaitlistEntryInput = z.infer<typeof createStaffWaitlistEntrySchema>;
