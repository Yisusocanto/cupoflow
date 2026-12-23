import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import {
  EMAIL_TRANSPORT,
  TELEGRAM_TRANSPORT,
  type NotificationTransport,
} from './notification-transport.port';
import { NotificationsWorker } from './notifications.worker';
import { ResendEmailAdapter } from './resend-email.adapter';
import { SmtpEmailAdapter } from './smtp-email.adapter';
import { TelegramNotificationAdapter } from './telegram-notification.adapter';
import { TelegramWebhookBootstrap } from './telegram-webhook.bootstrap';

@Global()
@Module({
  providers: [
    TelegramNotificationAdapter,
    {
      provide: EMAIL_TRANSPORT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvConfig, true>): NotificationTransport => {
        const provider = configService.get('EMAIL_PROVIDER', { infer: true });
        switch (provider) {
          case 'resend':
            return new ResendEmailAdapter(configService);
          case 'smtp':
            return new SmtpEmailAdapter(configService);
          default: {
            const exhaustive: never = provider;
            throw new Error(`Unsupported EMAIL_PROVIDER: ${String(exhaustive)}`);
          }
        }
      },
    },
    {
      provide: TELEGRAM_TRANSPORT,
      useExisting: TelegramNotificationAdapter,
    },
    NotificationDispatcherService,
    NotificationsWorker,
    TelegramWebhookBootstrap,
  ],
  exports: [NotificationDispatcherService, TelegramNotificationAdapter],
})
export class NotificationsModule {}
