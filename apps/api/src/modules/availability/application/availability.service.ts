import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ACTIVE_BLOCKING_APPOINTMENT_STATUSES,
  type AvailabilityQueryInput,
  type AvailabilityResponse,
  type SpecialistAvailability,
} from '@cupoflow/shared';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import {
  calculateAvailableSlots,
  getDayOfWeekInTimezone,
  getUtcBoundsForLocalDate,
  projectWorkingHoursToUtc,
  type TimeInterval,
} from '../domain/time-intervals';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailability(
    tenantId: string,
    query: AvailabilityQueryInput,
    options?: { minStartUtcMs?: number },
  ): Promise<AvailabilityResponse> {
    const [tenant, service] = await Promise.all([
      this.prisma.tenant.findFirst({
        where: { id: tenantId, isActive: true },
      }),
      this.prisma.service.findFirst({
        where: { id: query.serviceId, tenantId, isActive: true },
      }),
    ]);

    if (!tenant) {
      throw new NotFoundException('Active tenant not found');
    }
    if (!service) {
      throw new NotFoundException('Active service not found');
    }

    let dayOfWeek: number;
    let dayBounds: TimeInterval;
    try {
      dayOfWeek = getDayOfWeekInTimezone(query.date, tenant.timezone);
      dayBounds = getUtcBoundsForLocalDate(query.date, tenant.timezone);
    } catch {
      throw new BadRequestException('Invalid date or tenant timezone');
    }

    const assignments = await this.prisma.specialistService.findMany({
      where: {
        tenantId,
        serviceId: service.id,
        specialist: {
          isActive: true,
          ...(query.specialistId ? { id: query.specialistId } : {}),
        },
      },
      include: {
        specialist: true,
      },
      orderBy: {
        specialist: { name: 'asc' },
      },
    });

    if (query.specialistId && assignments.length === 0) {
      throw new NotFoundException('Active specialist is not assigned to this service');
    }

    if (assignments.length === 0) {
      return {
        date: query.date,
        timezone: tenant.timezone,
        serviceId: service.id,
        specialists: [],
      };
    }

    const specialistIds = assignments.map((item) => item.specialistId);
    const dayStart = new Date(dayBounds.startMs);
    const dayEnd = new Date(dayBounds.endMs);

    const [workingHours, timeOffBlocks, blockingAppointments] = await Promise.all([
      this.prisma.workingHour.findMany({
        where: {
          tenantId,
          specialistId: { in: specialistIds },
          dayOfWeek,
        },
        orderBy: { startLocalTime: 'asc' },
      }),
      this.prisma.timeOffBlock.findMany({
        where: {
          tenantId,
          startsAt: { lt: dayEnd },
          endsAt: { gt: dayStart },
          OR: [{ specialistId: null }, { specialistId: { in: specialistIds } }],
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          tenantId,
          specialistId: { in: specialistIds },
          status: { in: [...ACTIVE_BLOCKING_APPOINTMENT_STATUSES] },
          startsAt: { lt: dayEnd },
          blockedEndsAt: { gt: dayStart },
        },
        select: {
          specialistId: true,
          startsAt: true,
          blockedEndsAt: true,
        },
      }),
    ]);

    const globalTimeOff: TimeInterval[] = timeOffBlocks
      .filter((block) => block.specialistId === null)
      .map((block) => ({
        startMs: block.startsAt.getTime(),
        endMs: block.endsAt.getTime(),
      }));

    const specialists: SpecialistAvailability[] = assignments.map((assignment) => {
      const specialistBlocks = workingHours.filter(
        (wh) => wh.specialistId === assignment.specialistId,
      );
      const workingWindows = projectWorkingHoursToUtc(
        query.date,
        tenant.timezone,
        specialistBlocks,
      );

      const specialistTimeOff: TimeInterval[] = timeOffBlocks
        .filter((block) => block.specialistId === assignment.specialistId)
        .map((block) => ({
          startMs: block.startsAt.getTime(),
          endMs: block.endsAt.getTime(),
        }));

      const appointmentBusy: TimeInterval[] = blockingAppointments
        .filter((appt) => appt.specialistId === assignment.specialistId)
        .map((appt) => ({
          startMs: appt.startsAt.getTime(),
          endMs: appt.blockedEndsAt.getTime(),
        }));

      const durationMinutes = assignment.customDurationMinutes ?? service.durationMinutes;
      const bufferMinutes = assignment.customBufferMinutes ?? service.bufferMinutes;
      const priceCents = assignment.customPriceCents ?? service.priceCents;

      const slots = calculateAvailableSlots({
        workingWindows,
        busyIntervals: [...globalTimeOff, ...specialistTimeOff, ...appointmentBusy],
        durationMinutes,
        bufferMinutes,
        granularityMinutes: tenant.slotGranularityMinutes,
        minStartUtcMs: options?.minStartUtcMs,
      });

      return {
        specialistId: assignment.specialist.id,
        specialistName: assignment.specialist.name,
        colorHex: assignment.specialist.colorHex,
        durationMinutes,
        bufferMinutes,
        priceCents,
        currency: service.currency,
        slots,
      };
    });

    return {
      date: query.date,
      timezone: tenant.timezone,
      serviceId: service.id,
      specialists,
    };
  }
}
