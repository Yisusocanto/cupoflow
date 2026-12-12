import type { DispatchNotificationJobData } from '../queues/queue.constants';

export type NotificationMessage = DispatchNotificationJobData;

export interface NotificationDeliveryResult {
  externalId?: string;
}

export interface NotificationTransport {
  readonly channel: 'EMAIL' | 'TELEGRAM';
  send(message: NotificationMessage): Promise<NotificationDeliveryResult>;
}
