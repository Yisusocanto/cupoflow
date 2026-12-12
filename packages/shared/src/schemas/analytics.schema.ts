import { z } from 'zod';

export const analyticsOverviewQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(90).default(30),
});

export type AnalyticsOverviewQuery = z.infer<typeof analyticsOverviewQuerySchema>;

export const specialistAnalyticsSchema = z.object({
  specialistId: z.string().uuid(),
  name: z.string(),
  title: z.string().nullable(),
  colorHex: z.string(),
  availableMinutes: z.number().int().nonnegative(),
  bookedMinutes: z.number().int().nonnegative(),
  occupancyRate: z.number().min(0).max(100),
  completedCount: z.number().int().nonnegative(),
  recoveredCount: z.number().int().nonnegative(),
  cancelledCount: z.number().int().nonnegative(),
  noShowCount: z.number().int().nonnegative(),
  completedRevenueCents: z.number().int().nonnegative(),
  recoveredRevenueCents: z.number().int().nonnegative(),
});

export type SpecialistAnalytics = z.infer<typeof specialistAnalyticsSchema>;

export const dailyAnalyticsPointSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completedRevenueCents: z.number().int().nonnegative(),
  recoveredRevenueCents: z.number().int().nonnegative(),
  lostRevenueCents: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative(),
  recoveredCount: z.number().int().nonnegative(),
  cancelledOrNoShowCount: z.number().int().nonnegative(),
});

export type DailyAnalyticsPoint = z.infer<typeof dailyAnalyticsPointSchema>;

export const serviceRecoveryBreakdownSchema = z.object({
  serviceId: z.string().uuid(),
  name: z.string(),
  completedCount: z.number().int().nonnegative(),
  recoveredCount: z.number().int().nonnegative(),
  revenueCents: z.number().int().nonnegative(),
  recoveredRevenueCents: z.number().int().nonnegative(),
});

export type ServiceRecoveryBreakdown = z.infer<typeof serviceRecoveryBreakdownSchema>;

export const analyticsOverviewResponseSchema = z.object({
  range: z.object({
    days: z.number().int().min(7).max(90),
    fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timezone: z.string(),
    currency: z.string(),
  }),
  summary: z.object({
    totalAppointments: z.number().int().nonnegative(),
    completedCount: z.number().int().nonnegative(),
    upcomingConfirmedCount: z.number().int().nonnegative(),
    cancelledCount: z.number().int().nonnegative(),
    noShowCount: z.number().int().nonnegative(),
    recoveredCount: z.number().int().nonnegative(),
    completedRevenueCents: z.number().int().nonnegative(),
    confirmedPipelineCents: z.number().int().nonnegative(),
    recoveredRevenueCents: z.number().int().nonnegative(),
    lostRevenueCents: z.number().int().nonnegative(),
    lostHours: z.number().nonnegative(),
    occupancyRate: z.number().min(0).max(100),
    waitlistConversionRate: z.number().min(0).max(100),
    offersSentCount: z.number().int().nonnegative(),
    offersAcceptedCount: z.number().int().nonnegative(),
    offersExpiredCount: z.number().int().nonnegative(),
    offersDeclinedCount: z.number().int().nonnegative(),
    avgRecoveryMinutes: z.number().nonnegative().nullable(),
    atRiskCustomersCount: z.number().int().nonnegative(),
  }),
  dailySeries: z.array(dailyAnalyticsPointSchema),
  bySpecialist: z.array(specialistAnalyticsSchema),
  byService: z.array(serviceRecoveryBreakdownSchema),
});

export type AnalyticsOverviewResponse = z.infer<typeof analyticsOverviewResponseSchema>;
