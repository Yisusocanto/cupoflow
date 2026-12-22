import type { DispatchNotificationJobData } from '../queues/queue.constants';

export type NotificationMessage = DispatchNotificationJobData;

export interface NotificationDeliveryResult {
  externalId?: string;
}

export interface NotificationTransport {
  readonly channel: 'EMAIL' | 'TELEGRAM';
  send(message: NotificationMessage): Promise<NotificationDeliveryResult>;
}

export const EMAIL_TRANSPORT = Symbol('EMAIL_TRANSPORT');
export const TELEGRAM_TRANSPORT = Symbol('TELEGRAM_TRANSPORT');
