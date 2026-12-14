import type { AnalyticsOverviewResponse } from '@cupoflow/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DateTime } from 'luxon';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { computeAnalyticsOverview } from '../domain/analytics-calculator';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(
    tenantId: string,
    days: number,
    scopedSpecialistId?: string | null,
  ): Promise<AnalyticsOverviewResponse> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        timezone: true,
        currency: true,
        minReliabilityScore: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const toDateDt = DateTime.now().setZone(tenant.timezone).startOf('day');
    const fromDateDt = toDateDt.minus({ days: days - 1 });
    const fromDate = fromDateDt.toISODate();
    const toDate = toDateDt.toISODate();

    if (!fromDate || !toDate) {
      throw new Error(`Unable to resolve date bounds for timezone ${tenant.timezone}`);
    }

    if (scopedSpecialistId === null) {
      return computeAnalyticsOverview({
        days,
        fromDate,
        toDate,
        timezone: tenant.timezone,
        currency: tenant.currency,
        specialists: [],
        workingHours: [],
        timeOffBlocks: [],
        appointments: [],
        waitlistOffers: [],
        atRiskCustomersCount: 0,
      });
    }

    const rangeStartUtc = fromDateDt.toJSDate();
    const rangeEndExclusiveUtc = toDateDt.plus({ days: 1 }).toJSDate();
    const specialistScope = typeof scopedSpecialistId === 'string' ? scopedSpecialistId : undefined;

    const [
      specialists,
      workingHours,
      timeOffBlocks,
      appointments,
      waitlistOffers,
      atRiskCustomersCount,
    ] = await Promise.all([
      this.prisma.specialist.findMany({
        where: {
          tenantId,
          isActive: true,
          ...(specialistScope ? { id: specialistScope } : {}),
        },
        select: { id: true, name: true, title: true, colorHex: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.workingHour.findMany({
        where: {
          tenantId,
          ...(specialistScope ? { specialistId: specialistScope } : {}),
        },
        select: {
          specialistId: true,
          dayOfWeek: true,
          startLocalTime: true,
          endLocalTime: true,
        },
      }),
      this.prisma.timeOffBlock.findMany({
        where: {
          tenantId,
          startsAt: { lt: rangeEndExclusiveUtc },
          endsAt: { gt: rangeStartUtc },
          ...(specialistScope
            ? { OR: [{ specialistId: null }, { specialistId: specialistScope }] }
            : {}),
        },
        select: { specialistId: true, startsAt: true, endsAt: true },
      }),
      this.prisma.appointment.findMany({
        where: {
          tenantId,
          startsAt: { gte: rangeStartUtc, lt: rangeEndExclusiveUtc },
          ...(specialistScope ? { specialistId: specialistScope } : {}),
        },
        select: {
          id: true,
          specialistId: true,
          serviceId: true,
          startsAt: true,
          blockedEndsAt: true,
          status: true,
          priceCentsSnapshot: true,
          recoveredFromAppointmentId: true,
          service: { select: { name: true } },
        },
      }),
      this.prisma.waitlistOffer.findMany({
        where: {
          tenantId,
          createdAt: { gte: rangeStartUtc, lt: rangeEndExclusiveUtc },
          ...(specialistScope ? { holdAppointment: { specialistId: specialistScope } } : {}),
        },
        select: {
          status: true,
          createdAt: true,
          respondedAt: true,
        },
      }),
      specialistScope
        ? Promise.resolve(0)
        : this.prisma.customer.count({
            where: {
              tenantId,
              reliabilityScore: { lt: tenant.minReliabilityScore },
            },
          }),
    ]);

    return computeAnalyticsOverview({
      days,
      fromDate,
      toDate,
      timezone: tenant.timezone,
      currency: tenant.currency,
      specialists,
      workingHours,
      timeOffBlocks,
      appointments: appointments.map((item) => ({
        id: item.id,
        specialistId: item.specialistId,
        serviceId: item.serviceId,
        serviceName: item.service.name,
        startsAt: item.startsAt,
        blockedEndsAt: item.blockedEndsAt,
        status: item.status,
        priceCentsSnapshot: item.priceCentsSnapshot,
        recoveredFromAppointmentId: item.recoveredFromAppointmentId,
      })),
      waitlistOffers,
      atRiskCustomersCount,
    });
  }
}
