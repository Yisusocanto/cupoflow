import { z } from 'zod';

export const USER_ROLES = ['OWNER', 'ADMIN', 'SPECIALIST', 'RECEPTIONIST'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const userRoleSchema = z.enum(USER_ROLES);

export const APPOINTMENT_STATUSES = [
  'HOLD',
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
  'EXPIRED',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export const appointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);

export const WAITLIST_ENTRY_STATUSES = [
  'ACTIVE',
  'OFFERED',
  'CONVERTED',
  'EXPIRED',
  'CANCELLED',
] as const;
export type WaitlistEntryStatus = (typeof WAITLIST_ENTRY_STATUSES)[number];
export const waitlistEntryStatusSchema = z.enum(WAITLIST_ENTRY_STATUSES);

export const WAITLIST_OFFER_STATUSES = ['PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED'] as const;
export type WaitlistOfferStatus = (typeof WAITLIST_OFFER_STATUSES)[number];
export const waitlistOfferStatusSchema = z.enum(WAITLIST_OFFER_STATUSES);

export const NOTIFICATION_CHANNELS = ['TELEGRAM', 'EMAIL', 'WEB'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
