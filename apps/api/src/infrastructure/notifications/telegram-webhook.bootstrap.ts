import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolveTelegramWebhookUrl, type EnvConfig } from '../../config/env.schema';
import { TelegramNotificationAdapter } from './telegram-notification.adapter';

const TELEGRAM_SECRET_TOKEN_REGEX = /^[A-Za-z0-9_-]{1,256}$/;

@Injectable()
export class TelegramWebhookBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger(TelegramWebhookBootstrap.name);

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly telegramAdapter: TelegramNotificationAdapter,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (
      this.configService.get('NODE_ENV', { infer: true }) === 'test' ||
      Boolean(process.env.JEST_WORKER_ID)
    ) {
      return;
    }

    try {
      await this.syncWebhook();
    } catch (error) {
      this.logger.error(
        `Unexpected error registering Telegram webhook: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async syncWebhook(): Promise<'skipped' | 'registered' | 'failed'> {
    const botToken = this.configService.get('TELEGRAM_BOT_TOKEN', { infer: true });
    if (!botToken) {
      return 'skipped';
    }

    const webhookUrl = resolveTelegramWebhookUrl(this.configService);
    if (!webhookUrl) {
      this.logger.warn(
        'TELEGRAM_BOT_TOKEN is configured, but neither TELEGRAM_WEBHOOK_URL nor API_PUBLIC_URL is set; Telegram webhook was not registered automatically.',
      );
      return 'skipped';
    }

    if (!/^https:\/\//i.test(webhookUrl)) {
      this.logger.warn(
        'Skipping automatic Telegram webhook registration because the webhook URL must use HTTPS.',
      );
      return 'skipped';
    }

    const secretToken = this.configService.get('TELEGRAM_WEBHOOK_SECRET', { infer: true });
    if (secretToken && !TELEGRAM_SECRET_TOKEN_REGEX.test(secretToken)) {
      this.logger.error(
        'TELEGRAM_WEBHOOK_SECRET contains characters not accepted by Telegram (allowed: A-Z, a-z, 0-9, _, -).',
      );
      return 'failed';
    }

    try {
      await this.telegramAdapter.setWebhook(webhookUrl, secretToken);
      this.logger.log(`Registered Telegram webhook at ${webhookUrl}`);
      return 'registered';
    } catch (error) {
      this.logger.error(
        `Failed to register Telegram webhook: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      return 'failed';
    }
  }
}
