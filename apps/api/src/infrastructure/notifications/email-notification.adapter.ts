import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import type { EnvConfig } from '../../config/env.schema';
import type {
  NotificationDeliveryResult,
  NotificationMessage,
  NotificationTransport,
} from './notification-transport.port';

@Injectable()
export class EmailNotificationAdapter implements NotificationTransport {
  readonly channel = 'EMAIL' as const;
  private readonly transporter: Transporter;
  private readonly fromAddress: string;

  constructor(configService: ConfigService<EnvConfig, true>) {
    this.fromAddress = configService.get('SMTP_FROM', { infer: true });
    this.transporter = nodemailer.createTransport({
      host: configService.get('SMTP_HOST', { infer: true }),
      port: configService.get('SMTP_PORT', { infer: true }),
      secure: false,
    });
  }

  async send(message: NotificationMessage): Promise<NotificationDeliveryResult> {
    const info = await this.transporter.sendMail({
      from: this.fromAddress,
      to: message.recipient,
      subject: message.subject,
      text: message.textBody,
      html: message.htmlBody,
    });

    return { externalId: info.messageId };
  }
}
