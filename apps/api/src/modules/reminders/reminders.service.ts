import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DateTime } from 'luxon';
import { getPrimaryWebUrl, type EnvConfig } from '../../config/env.schema';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { renderAppointmentReminderEmail } from '../../infrastructure/notifications/email-templates';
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

    const webUrl = getPrimaryWebUrl(this.configService.get('WEB_URL', { infer: true }));
    const manageUrl = `${webUrl}/manage/${appointment.publicToken}`;
    const localTime = DateTime.fromJSDate(appointment.startsAt, {
      zone: appointment.tenant.timezone,
    }).toFormat('dd/MM/yyyy HH:mm');

    const textBody = `Recordatorio (${stage}): tienes una cita de ${appointment.service.name} con ${appointment.specialist.name} en ${appointment.tenant.name} el ${localTime}. Gestiona o confirma tu asistencia aquí: ${manageUrl}`;

    if (appointment.customer.email) {
      await this.queuesService.enqueueNotification({
        tenantId,
        channel: 'EMAIL',
        recipient: appointment.customer.email,
        template: `appointment_reminder_${stage}`,
        idempotencyKey: `reminder:${appointment.id}:${stage}:EMAIL`,
        subject: `Recordatorio de cita (${stage}) — ${appointment.tenant.name}`,
        textBody,
        htmlBody: renderAppointmentReminderEmail({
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
        subject: `Recordatorio de cita (${stage})`,
        textBody,
        payload: {
          appointmentId: appointment.id,
          stage,
          manageUrl,
        },
        ...(hasHttpsUrl ? { actions: [{ text: 'Gestionar cita', url: manageUrl }] } : {}),
      });
    }
  }
}
