import type { ConnectionOptions } from 'bullmq';

export const WAITLIST_QUEUE = 'cupoflow-waitlist';
export const REMINDERS_QUEUE = 'cupoflow-reminders';
export const NOTIFICATIONS_QUEUE = 'cupoflow-notifications';
export const DEMO_RESET_QUEUE = 'cupoflow-demo-reset';

export const WAITLIST_JOB_EVALUATE_GAP = 'evaluate-gap';
export const WAITLIST_JOB_EXPIRE_OFFER = 'expire-offer';
export const REMINDER_JOB_SEND = 'send-reminder';
export const NOTIFICATION_JOB_DISPATCH = 'dispatch-notification';
export const DEMO_RESET_JOB_RUN = 'reset-demo-tenant';
export const DEMO_RESET_SCHEDULER_ID = 'demo-tenant-daily-reset';

export type ReminderStage = '24h' | '3h';

export interface EvaluateGapJobData {
  tenantId: string;
  cancelledAppointmentId: string;
}

export interface ExpireOfferJobData {
  tenantId: string;
  offerId: string;
}

export interface SendReminderJobData {
  tenantId: string;
  appointmentId: string;
  stage: ReminderStage;
}

export interface NotificationActionButton {
  text: string;
  callbackData?: string;
  url?: string;
}

export interface DispatchNotificationJobData {
  tenantId: string;
  channel: 'TELEGRAM' | 'EMAIL' | 'WEB';
  recipient: string;
  template: string;
  idempotencyKey: string;
  subject: string;
  textBody: string;
  htmlBody?: string;
  payload: Record<string, unknown>;
  actions?: NotificationActionButton[];
}

export interface ResetDemoTenantJobData {
  tenantSlug: string;
}

export function createBullConnectionOptions(
  redisUrl: string,
  options?: { rejectUnauthorized?: boolean },
): ConnectionOptions {
  const parsed = new URL(redisUrl);
  const dbPath = parsed.pathname.replace('/', '').trim();
  const dbNumber = dbPath.length > 0 ? Number(dbPath) : undefined;
  const isTls = parsed.protocol === 'rediss:';

  return {
    host: parsed.hostname || 'localhost',
    port: parsed.port ? Number(parsed.port) : 6379,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(dbNumber !== undefined && !Number.isNaN(dbNumber) ? { db: dbNumber } : {}),
    ...(isTls ? { tls: { rejectUnauthorized: options?.rejectUnauthorized ?? false } } : {}),
    maxRetriesPerRequest: null,
  };
}
