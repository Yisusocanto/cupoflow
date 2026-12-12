import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  canTransitionAppointmentStatus,
  computeNextReliabilityScore,
  isLateCancellation,
  type CreateAppointmentInput,
  type ListAppointmentsQueryInput,
  type UpdateAppointmentStatusInput,
} from '@cupoflow/shared';
import { DateTime } from 'luxon';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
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
}
