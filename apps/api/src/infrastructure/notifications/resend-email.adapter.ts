import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import type {
  NotificationDeliveryResult,
  NotificationMessage,
  NotificationTransport,
} from './notification-transport.port';

const RESEND_API_URL = 'https://api.resend.com/emails';

@Injectable()
export class ResendEmailAdapter implements NotificationTransport {
  readonly channel = 'EMAIL' as const;
  private readonly apiKey: string;
  private readonly fromAddress: string;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const apiKey = configService.get('RESEND_API_KEY', { infer: true });
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is required when EMAIL_PROVIDER=resend');
    }
    this.apiKey = apiKey;
    this.fromAddress =
      configService.get('EMAIL_FROM', { infer: true }) ??
      configService.get('SMTP_FROM', { infer: true });
  }

  async send(message: NotificationMessage): Promise<NotificationDeliveryResult> {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': message.idempotencyKey,
      },
      body: JSON.stringify({
        from: this.fromAddress,
        to: [message.recipient],
        subject: message.subject,
        text: message.textBody,
        ...(message.htmlBody ? { html: message.htmlBody } : {}),
      }),
    });

    const rawBody = await response.text();
    if (!response.ok) {
      throw new Error(`Resend API error (${response.status}): ${rawBody || response.statusText}`);
    }

    try {
      const parsed = JSON.parse(rawBody) as { id?: unknown };
      return {
        externalId: typeof parsed.id === 'string' ? parsed.id : undefined,
      };
    } catch {
      return {};
    }
  }
}
