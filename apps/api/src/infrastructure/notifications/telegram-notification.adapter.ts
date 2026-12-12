import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import type {
  NotificationDeliveryResult,
  NotificationMessage,
  NotificationTransport,
} from './notification-transport.port';

@Injectable()
export class TelegramNotificationAdapter implements NotificationTransport {
  readonly channel = 'TELEGRAM' as const;
  private readonly logger = new Logger(TelegramNotificationAdapter.name);
  private readonly botToken: string | undefined;

  constructor(configService: ConfigService<EnvConfig, true>) {
    this.botToken = configService.get('TELEGRAM_BOT_TOKEN', { infer: true });
  }

  async send(message: NotificationMessage): Promise<NotificationDeliveryResult> {
    if (!this.botToken) {
      this.logger.warn(
        `TELEGRAM_BOT_TOKEN not configured; skipped external send for ${message.idempotencyKey}`,
      );
      return { externalId: 'telegram-disabled' };
    }

    const inlineButtons = (message.actions ?? []).map((action) =>
      action.callbackData
        ? { text: action.text, callback_data: action.callbackData }
        : { text: action.text, url: action.url },
    );

    const response = await fetch(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: message.recipient,
        text: message.textBody,
        ...(inlineButtons.length > 0
          ? { reply_markup: { inline_keyboard: [inlineButtons] } }
          : {}),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Telegram API responded ${response.status}: ${errorText}`);
    }

    const body = (await response.json()) as { result?: { message_id?: number } };
    const messageId = body.result?.message_id;
    return { externalId: messageId !== undefined ? String(messageId) : undefined };
  }
}
