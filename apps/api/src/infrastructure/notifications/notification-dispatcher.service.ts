import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DemoPolicyService } from '../database/demo-policy.service';
import { PrismaService } from '../database/prisma.service';
import { EmailNotificationAdapter } from './email-notification.adapter';
import type { NotificationMessage } from './notification-transport.port';
import { TelegramNotificationAdapter } from './telegram-notification.adapter';

@Injectable()
export class NotificationDispatcherService {
  private readonly logger = new Logger(NotificationDispatcherService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly demoPolicy: DemoPolicyService,
    private readonly emailAdapter: EmailNotificationAdapter,
    private readonly telegramAdapter: TelegramNotificationAdapter,
  ) {}

  async dispatch(message: NotificationMessage): Promise<{ skipped: boolean }> {
    const existing = await this.prisma.notificationLog.findUnique({
      where: { idempotencyKey: message.idempotencyKey },
    });

    if (existing?.status === 'SENT') {
      return { skipped: true };
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: message.tenantId },
      select: { id: true, slug: true },
    });
    if (!tenant) {
      return { skipped: true };
    }

    const logEntry = existing
      ? await this.prisma.notificationLog.update({
          where: { id: existing.id },
          data: { status: 'PENDING', errorMessage: null },
        })
      : await this.prisma.notificationLog.create({
          data: {
            tenantId: message.tenantId,
            channel: message.channel,
            recipient: message.recipient,
            template: message.template,
            status: 'PENDING',
            idempotencyKey: message.idempotencyKey,
            payload: message.payload as Prisma.InputJsonValue,
          },
        });

    if (message.channel === 'WEB') {
      await this.prisma.notificationLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'SENT',
          externalId: 'web-offer',
          sentAt: new Date(),
        },
      });
      return { skipped: false };
    }

    if (this.demoPolicy.isDemoSlug(tenant.slug)) {
      this.logger.log(
        `Suppressed outbound ${message.channel} notification for demo tenant "${tenant.slug}" (${message.template})`,
      );
      await this.prisma.notificationLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'SENT',
          externalId: 'demo-suppressed',
          sentAt: new Date(),
        },
      });
      return { skipped: false };
    }

    try {
      const transport =
        message.channel === 'EMAIL' ? this.emailAdapter : this.telegramAdapter;
      const result = await transport.send(message);

      await this.prisma.notificationLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'SENT',
          externalId: result.externalId ?? null,
          sentAt: new Date(),
        },
      });

      return { skipped: false };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Notification transport failed';

      await this.prisma.notificationLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'FAILED',
          errorMessage,
        },
      });

      throw error;
    }
  }
}
