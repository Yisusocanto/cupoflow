import { resolveAppLocale } from '@cupoflow/shared';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getPrimaryWebUrl, type EnvConfig } from '../../config/env.schema';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { renderAppointmentReminderEmail } from '../../infrastructure/notifications/email-templates';
import {
  buildLocalizedWebUrl,
  formatNotificationDateTime,
  getAppointmentReminderMessages,
} from '../../infrastructure/notifications/i18n/notification-messages';
import type { ReminderStage } from '../../infrastructure/queues/queue.constants';
import { QueuesService } from '../../infrastructure/queues/queues.service';

@Injectable()
export class RemindersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queuesService: QueuesService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async processReminder(
    tenantId: string,
    appointmentId: string,
    stage: ReminderStage,
  ): Promise<void> {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        tenant: true,
        service: true,
        specialist: true,
        customer: true,
      },
    });

    if (
      !appointment ||
      (appointment.status !== 'PENDING' && appointment.status !== 'CONFIRMED')
    ) {
      return;
    }

    const locale = resolveAppLocale(appointment.tenant.locale);
    const webUrl = getPrimaryWebUrl(this.configService.get('WEB_URL', { infer: true }));
    const manageUrl = buildLocalizedWebUrl(webUrl, locale, `/manage/${appointment.publicToken}`);
    const localTime = formatNotificationDateTime(
      appointment.startsAt,
      appointment.tenant.timezone,
      locale,
    );

    const msg = getAppointmentReminderMessages(locale, {
      customerName: appointment.customer.fullName,
      tenantName: appointment.tenant.name,
      serviceName: appointment.service.name,
      specialistName: appointment.specialist.name,
      localTime,
      stage,
      manageUrl,
    });

    if (appointment.customer.email) {
      await this.queuesService.enqueueNotification({
        tenantId,
        channel: 'EMAIL',
        recipient: appointment.customer.email,
        template: `appointment_reminder_${stage}`,
        idempotencyKey: `reminder:${appointment.id}:${stage}:EMAIL`,
        subject: msg.subject,
        textBody: msg.textBody,
        htmlBody: renderAppointmentReminderEmail({
          locale,
          customerName: appointment.customer.fullName,
          tenantName: appointment.tenant.name,
          serviceName: appointment.service.name,
          specialistName: appointment.specialist.name,
          localTime,
          stage,
          manageUrl,
        }),
        payload: {
          appointmentId: appointment.id,
          stage,
          manageUrl,
        },
      });
    }

    if (appointment.customer.telegramChatId) {
      const hasHttpsUrl = /^https:\/\//i.test(manageUrl);
      await this.queuesService.enqueueNotification({
        tenantId,
        channel: 'TELEGRAM',
        recipient: appointment.customer.telegramChatId,
        template: `appointment_reminder_${stage}`,
        idempotencyKey: `reminder:${appointment.id}:${stage}:TELEGRAM`,
        subject: msg.telegramSubject,
        textBody: msg.textBody,
        payload: {
          appointmentId: appointment.id,
          stage,
          manageUrl,
        },
        ...(hasHttpsUrl ? { actions: [{ text: msg.manageButtonLabel, url: manageUrl }] } : {}),
      });
    }
  }
}
