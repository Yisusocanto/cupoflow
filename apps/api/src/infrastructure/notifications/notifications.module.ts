import { Global, Module } from '@nestjs/common';
import { EmailNotificationAdapter } from './email-notification.adapter';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import { NotificationsWorker } from './notifications.worker';
import { TelegramNotificationAdapter } from './telegram-notification.adapter';

@Global()
@Module({
  providers: [
    EmailNotificationAdapter,
    TelegramNotificationAdapter,
    NotificationDispatcherService,
    NotificationsWorker,
  ],
  exports: [NotificationDispatcherService, TelegramNotificationAdapter],
})
export class NotificationsModule {}
