import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  canTransitionAppointmentStatus,
  computeNextReliabilityScore,
  isLateCancellation,
  resolveAppLocale,
  type CreateAppointmentInput,
  type ListAppointmentsQueryInput,
  type UpdateAppointmentInput,
  type UpdateAppointmentStatusInput,
} from '@cupoflow/shared';
import { DateTime } from 'luxon';
import { getPrimaryWebUrl, type EnvConfig } from '../../../config/env.schema';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { renderBookingConfirmationEmail } from '../../../infrastructure/notifications/email-templates';
import {
  buildLocalizedWebUrl,
  formatNotificationDateTime,
  getBookingConfirmationMessages,
} from '../../../infrastructure/notifications/i18n/notification-messages';
import { QueuesService } from '../../../infrastructure/queues/queues.service';
import {
  getDayOfWeekInTimezone,
  isIntervalWithinFreeWindows,
  projectWorkingHoursToUtc,
} from '../../availability/domain/time-intervals';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queuesService: QueuesService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async create(tenantId: string, input: CreateAppointmentInput) {
    const [tenant, specialist, service, specialistService, customer] = await Promise.all([
      this.prisma.tenant.findFirst({ where: { id: tenantId, isActive: true } }),
      this.prisma.specialist.findFirst({
        where: { id: input.specialistId, tenantId, isActive: true },
      }),
      this.prisma.service.findFirst({
        where: { id: input.serviceId, tenantId, isActive: true },
      }),
      this.prisma.specialistService.findFirst({
        where: {
          tenantId,
          specialistId: input.specialistId,
          serviceId: input.serviceId,
        },
      }),
      this.prisma.customer.findFirst({
        where: { id: input.customerId, tenantId },
      }),
    ]);

    if (!tenant) {
      throw new NotFoundException('Active tenant not found');
    }
    if (!specialist) {
      throw new NotFoundException('Active specialist not found');
    }
    if (!service) {
      throw new NotFoundException('Active service not found');
    }
    if (!specialistService) {
      throw new BadRequestException('Specialist is not assigned to the requested service');
    }
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const durationMinutes = specialistService.customDurationMinutes ?? service.durationMinutes;
    const bufferMinutes = specialistService.customBufferMinutes ?? service.bufferMinutes;
    const priceCentsSnapshot = specialistService.customPriceCents ?? service.priceCents;

    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) {
      throw new BadRequestException('No se pueden agendar citas en una hora que ya pasó');
    }
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
    const blockedEndsAt = new Date(endsAt.getTime() + bufferMinutes * 60_000);

    const localStart = DateTime.fromJSDate(startsAt, { zone: tenant.timezone });
    const localDate = localStart.toISODate();
    if (!localStart.isValid || !localDate) {
      throw new BadRequestException('Invalid appointment start timestamp');
    }

    const dayOfWeek = getDayOfWeekInTimezone(localDate, tenant.timezone);
    const [workingHours, timeOffBlocks] = await Promise.all([
      this.prisma.workingHour.findMany({
        where: {
          tenantId,
          specialistId: specialist.id,
          dayOfWeek,
        },
        orderBy: { startLocalTime: 'asc' },
      }),
      this.prisma.timeOffBlock.findMany({
        where: {
          tenantId,
          startsAt: { lt: blockedEndsAt },
          endsAt: { gt: startsAt },
          OR: [{ specialistId: null }, { specialistId: specialist.id }],
        },
      }),
    ]);

    const workingWindows = projectWorkingHoursToUtc(localDate, tenant.timezone, workingHours);
    const timeOffIntervals = timeOffBlocks.map((block) => ({
      startMs: block.startsAt.getTime(),
      endMs: block.endsAt.getTime(),
    }));

    const fitsSchedule = isIntervalWithinFreeWindows(
      startsAt.getTime(),
      blockedEndsAt.getTime(),
      workingWindows,
      timeOffIntervals,
    );

    if (!fitsSchedule) {
      throw new BadRequestException(
        'Requested slot is outside working hours or overlaps a time-off block',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tenantId}), hashtext(${specialist.id}))`;

      return tx.appointment.create({
        data: {
          tenantId,
          specialistId: specialist.id,
          serviceId: service.id,
          customerId: customer.id,
          startsAt,
          endsAt,
          blockedEndsAt,
          status: 'PENDING',
          priceCentsSnapshot,
          currency: service.currency,
          notes: input.notes,
        },
        include: {
          specialist: { select: { id: true, name: true, colorHex: true } },
          service: { select: { id: true, name: true, durationMinutes: true, bufferMinutes: true } },
          customer: { select: { id: true, fullName: true, phone: true, reliabilityScore: true } },
        },
      });
    });

    await this.queuesService.scheduleAppointmentReminders(tenantId, created.id, created.startsAt);

    if (customer.email) {
      const locale = resolveAppLocale(tenant.locale);
      const webUrl = getPrimaryWebUrl(this.configService.get('WEB_URL', { infer: true }));
      const manageUrl = buildLocalizedWebUrl(webUrl, locale, `/manage/${created.publicToken}`);
      const localTime = formatNotificationDateTime(created.startsAt, tenant.timezone, locale);
      const priceLabel = `${(priceCentsSnapshot / 100).toFixed(2)} ${service.currency}`;
      const msg = getBookingConfirmationMessages(locale, {
        customerName: customer.fullName,
        tenantName: tenant.name,
        serviceName: service.name,
        specialistName: specialist.name,
        localTime,
        durationMinutes,
        priceLabel,
        manageUrl,
      });

      await this.queuesService.enqueueNotification({
        tenantId,
        channel: 'EMAIL',
        recipient: customer.email,
        template: 'booking_confirmed',
        idempotencyKey: `booking-created:${created.id}:EMAIL`,
        subject: msg.subject,
        textBody: msg.textBody,
        htmlBody: renderBookingConfirmationEmail({
          locale,
          customerName: customer.fullName,
          tenantName: tenant.name,
          serviceName: service.name,
          specialistName: specialist.name,
          localTime,
          durationMinutes,
          priceLabel,
          manageUrl,
        }),
        payload: {
          appointmentId: created.id,
          manageUrl,
        },
      });
    }

    return created;
  }

  async list(tenantId: string, query: ListAppointmentsQueryInput) {
    const startsAtFilter: { gte?: Date; lte?: Date } = {};
    if (query.from) {
      startsAtFilter.gte = new Date(query.from);
    }
    if (query.to) {
      startsAtFilter.lte = new Date(query.to);
    }

    return this.prisma.appointment.findMany({
      where: {
        tenantId,
        ...(query.specialistId ? { specialistId: query.specialistId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.from || query.to ? { startsAt: startsAtFilter } : {}),
      },
      orderBy: { startsAt: 'asc' },
      include: {
        specialist: { select: { id: true, name: true, colorHex: true } },
        service: { select: { id: true, name: true, durationMinutes: true, bufferMinutes: true } },
        customer: { select: { id: true, fullName: true, phone: true, reliabilityScore: true } },
      },
    });
  }

  async updateStatus(
    tenantId: string,
    appointmentId: string,
    input: UpdateAppointmentStatusInput,
    scopedSpecialistId?: string | null,
  ) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findFirst({
        where: { id: appointmentId, tenantId },
        include: {
          tenant: { select: { lateCancelHours: true } },
          customer: { select: { id: true, reliabilityScore: true } },
        },
      });

      if (!existing) {
        throw new NotFoundException('Appointment not found');
      }

      if (scopedSpecialistId !== undefined && existing.specialistId !== scopedSpecialistId) {
        throw new ForbiddenException('Solo puedes actualizar citas asignadas a tu agenda');
      }

      if (!canTransitionAppointmentStatus(existing.status, input.status)) {
        throw new BadRequestException(
          `Invalid appointment transition from ${existing.status} to ${input.status}`,
        );
      }

      const now = new Date();
      if (input.status === 'COMPLETED') {
        await tx.customer.update({
          where: { id: existing.customer.id },
          data: {
            completedCount: { increment: 1 },
            reliabilityScore: computeNextReliabilityScore(
              existing.customer.reliabilityScore,
              'COMPLETED',
            ),
          },
        });
      } else if (input.status === 'NO_SHOW') {
        await tx.customer.update({
          where: { id: existing.customer.id },
          data: {
            noShowCount: { increment: 1 },
            reliabilityScore: computeNextReliabilityScore(
              existing.customer.reliabilityScore,
              'NO_SHOW',
            ),
          },
        });
      } else if (
        input.status === 'CANCELLED' &&
        isLateCancellation(existing.startsAt, now, existing.tenant.lateCancelHours)
      ) {
        await tx.customer.update({
          where: { id: existing.customer.id },
          data: {
            lateCancelCount: { increment: 1 },
            reliabilityScore: computeNextReliabilityScore(
              existing.customer.reliabilityScore,
              'LATE_CANCEL',
            ),
          },
        });
      }

      return tx.appointment.update({
        where: { id: existing.id },
        data: {
          status: input.status,
          ...(input.status === 'CONFIRMED' && !existing.confirmedAt ? { confirmedAt: now } : {}),
          ...(input.status === 'CANCELLED' && !existing.cancelledAt ? { cancelledAt: now } : {}),
        },
        include: {
          specialist: { select: { id: true, name: true, colorHex: true } },
          service: { select: { id: true, name: true, durationMinutes: true, bufferMinutes: true } },
          customer: { select: { id: true, fullName: true, phone: true, reliabilityScore: true } },
        },
      });
    });

    if (input.status === 'CANCELLED') {
      await this.queuesService.cancelAppointmentReminders(updated.id);
      if (updated.startsAt.getTime() > Date.now()) {
        await this.queuesService.enqueueEvaluateGap(tenantId, updated.id);
      }
    } else if (input.status === 'COMPLETED' || input.status === 'NO_SHOW') {
      await this.queuesService.cancelAppointmentReminders(updated.id);
    }

    return updated;
  }

  async update(
    tenantId: string,
    appointmentId: string,
    input: UpdateAppointmentInput,
  ) {
    const existing = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        tenant: true,
        service: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Appointment not found');
    }

    const isRescheduling = input.startsAt !== undefined || input.specialistId !== undefined;
    if (!isRescheduling) {
      return this.prisma.appointment.update({
        where: { id: existing.id },
        data: {
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: {
          specialist: { select: { id: true, name: true, colorHex: true } },
          service: { select: { id: true, name: true, durationMinutes: true, bufferMinutes: true } },
          customer: { select: { id: true, fullName: true, phone: true, reliabilityScore: true } },
        },
      });
    }

    if (existing.status !== 'PENDING' && existing.status !== 'CONFIRMED') {
      throw new BadRequestException(
        'Only PENDING or CONFIRMED appointments can be rescheduled',
      );
    }

    const targetSpecialistId = input.specialistId ?? existing.specialistId;
    const targetStartsAt = input.startsAt ? new Date(input.startsAt) : existing.startsAt;
    if (
      input.startsAt !== undefined &&
      (Number.isNaN(targetStartsAt.getTime()) || targetStartsAt.getTime() < Date.now())
    ) {
      throw new BadRequestException('No se pueden reprogramar citas hacia una hora que ya pasó');
    }

    const [specialist, specialistService] = await Promise.all([
      this.prisma.specialist.findFirst({
        where: { id: targetSpecialistId, tenantId, isActive: true },
      }),
      this.prisma.specialistService.findFirst({
        where: {
          tenantId,
          specialistId: targetSpecialistId,
          serviceId: existing.serviceId,
        },
      }),
    ]);

    if (!specialist) {
      throw new NotFoundException('Active specialist not found');
    }
    if (!specialistService) {
      throw new BadRequestException('Specialist is not assigned to the appointment service');
    }

    const durationMinutes =
      specialistService.customDurationMinutes ?? existing.service.durationMinutes;
    const bufferMinutes = specialistService.customBufferMinutes ?? existing.service.bufferMinutes;
    const targetEndsAt = new Date(targetStartsAt.getTime() + durationMinutes * 60_000);
    const targetBlockedEndsAt = new Date(targetEndsAt.getTime() + bufferMinutes * 60_000);

    const localStart = DateTime.fromJSDate(targetStartsAt, { zone: existing.tenant.timezone });
    const localDate = localStart.toISODate();
    if (!localStart.isValid || !localDate) {
      throw new BadRequestException('Invalid appointment start timestamp');
    }

    const dayOfWeek = getDayOfWeekInTimezone(localDate, existing.tenant.timezone);
    const [workingHours, timeOffBlocks] = await Promise.all([
      this.prisma.workingHour.findMany({
        where: {
          tenantId,
          specialistId: specialist.id,
          dayOfWeek,
        },
        orderBy: { startLocalTime: 'asc' },
      }),
      this.prisma.timeOffBlock.findMany({
        where: {
          tenantId,
          startsAt: { lt: targetBlockedEndsAt },
          endsAt: { gt: targetStartsAt },
          OR: [{ specialistId: null }, { specialistId: specialist.id }],
        },
      }),
    ]);

    const workingWindows = projectWorkingHoursToUtc(
      localDate,
      existing.tenant.timezone,
      workingHours,
    );
    const timeOffIntervals = timeOffBlocks.map((block) => ({
      startMs: block.startsAt.getTime(),
      endMs: block.endsAt.getTime(),
    }));

    const fitsSchedule = isIntervalWithinFreeWindows(
      targetStartsAt.getTime(),
      targetBlockedEndsAt.getTime(),
      workingWindows,
      timeOffIntervals,
    );

    if (!fitsSchedule) {
      throw new BadRequestException(
        'Requested slot is outside working hours or overlaps a time-off block',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tenantId}), hashtext(${specialist.id}))`;

      return tx.appointment.update({
        where: { id: existing.id },
        data: {
          specialistId: specialist.id,
          startsAt: targetStartsAt,
          endsAt: targetEndsAt,
          blockedEndsAt: targetBlockedEndsAt,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: {
          specialist: { select: { id: true, name: true, colorHex: true } },
          service: { select: { id: true, name: true, durationMinutes: true, bufferMinutes: true } },
          customer: { select: { id: true, fullName: true, phone: true, reliabilityScore: true } },
        },
      });
    });

    if (targetStartsAt.getTime() !== existing.startsAt.getTime()) {
      await this.queuesService.cancelAppointmentReminders(updated.id);
      await this.queuesService.scheduleAppointmentReminders(
        tenantId,
        updated.id,
        updated.startsAt,
      );
    }

    return updated;
  }
}
