import type {
  AnalyticsOverviewResponse,
  AppointmentStatus,
  DailyAnalyticsPoint,
  ServiceRecoveryBreakdown,
  SpecialistAnalytics,
  WaitlistOfferStatus,
} from '@cupoflow/shared';
import { DateTime } from 'luxon';
import {
  projectWorkingHoursToUtc,
  subtractIntervals,
  type TimeInterval,
} from '../../availability/domain/time-intervals';

export interface AnalyticsSpecialistInput {
  id: string;
  name: string;
  title: string | null;
  colorHex: string;
}

export interface AnalyticsWorkingHourInput {
  specialistId: string;
  dayOfWeek: number;
  startLocalTime: string;
  endLocalTime: string;
}

export interface AnalyticsTimeOffInput {
  specialistId: string | null;
  startsAt: Date;
  endsAt: Date;
}

export interface AnalyticsAppointmentInput {
  id: string;
  specialistId: string;
  serviceId: string;
  serviceName: string;
  startsAt: Date;
  blockedEndsAt: Date;
  status: AppointmentStatus;
  priceCentsSnapshot: number;
  recoveredFromAppointmentId: string | null;
}

export interface AnalyticsOfferInput {
  status: WaitlistOfferStatus;
  createdAt: Date;
  respondedAt: Date | null;
}

export interface ComputeAnalyticsOverviewInput {
  days: number;
  fromDate: string;
  toDate: string;
  timezone: string;
  currency: string;
  specialists: readonly AnalyticsSpecialistInput[];
  workingHours: readonly AnalyticsWorkingHourInput[];
  timeOffBlocks: readonly AnalyticsTimeOffInput[];
  appointments: readonly AnalyticsAppointmentInput[];
  waitlistOffers: readonly AnalyticsOfferInput[];
  atRiskCustomersCount: number;
}

const BOOKED_OCCUPANCY_STATUSES = new Set<AppointmentStatus>([
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
]);

const PIPELINE_STATUSES = new Set<AppointmentStatus>(['PENDING', 'CONFIRMED', 'IN_PROGRESS']);

const RECOVERED_ELIGIBLE_STATUSES = new Set<AppointmentStatus>([
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
]);

const EXCLUDED_TOTAL_STATUSES = new Set<AppointmentStatus>(['HOLD', 'EXPIRED']);

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function buildDateSequence(fromDate: string, toDate: string, timezone: string): DateTime[] {
  const start = DateTime.fromISO(fromDate, { zone: timezone }).startOf('day');
  const end = DateTime.fromISO(toDate, { zone: timezone }).startOf('day');
  if (!start.isValid || !end.isValid || start > end) {
    throw new Error(`Invalid analytics date range: ${fromDate}..${toDate} (${timezone})`);
  }

  const days: DateTime[] = [];
  let cursor = start;
  while (cursor <= end) {
    days.push(cursor);
    cursor = cursor.plus({ days: 1 });
  }
  return days;
}

function calculateSpecialistAvailableMinutes(
  specialistId: string,
  dates: readonly DateTime[],
  timezone: string,
  workingHours: readonly AnalyticsWorkingHourInput[],
  timeOffBlocks: readonly AnalyticsTimeOffInput[],
): number {
  const specialistHours = workingHours.filter((wh) => wh.specialistId === specialistId);
  if (specialistHours.length === 0) {
    return 0;
  }

  const applicableTimeOff: TimeInterval[] = timeOffBlocks
    .filter((block) => block.specialistId === null || block.specialistId === specialistId)
    .map((block) => ({
      startMs: block.startsAt.getTime(),
      endMs: block.endsAt.getTime(),
    }));

  let availableMs = 0;
  for (const dt of dates) {
    const isoDate = dt.toISODate();
    if (!isoDate) {
      continue;
    }
    const dayOfWeek = dt.weekday % 7;
    const dayBlocks = specialistHours.filter((wh) => wh.dayOfWeek === dayOfWeek);
    if (dayBlocks.length === 0) {
      continue;
    }
    const projected = projectWorkingHoursToUtc(isoDate, timezone, dayBlocks);
    const openWindows = subtractIntervals(projected, applicableTimeOff);
    for (const window of openWindows) {
      availableMs += Math.max(0, window.endMs - window.startMs);
    }
  }

  return Math.round(availableMs / 60_000);
}

export function computeAnalyticsOverview(
  input: ComputeAnalyticsOverviewInput,
): AnalyticsOverviewResponse {
  const dates = buildDateSequence(input.fromDate, input.toDate, input.timezone);
  const firstDay = dates[0];
  const lastDay = dates[dates.length - 1];
  if (!firstDay || !lastDay) {
    throw new Error('Analytics date range cannot be empty');
  }

  const rangeStartMs = firstDay.toMillis();
  const rangeEndMs = lastDay.plus({ days: 1 }).toMillis();

  const dailyMap = new Map<string, DailyAnalyticsPoint>();
  for (const dt of dates) {
    const isoDate = dt.toISODate();
    if (isoDate) {
      dailyMap.set(isoDate, {
        date: isoDate,
        completedRevenueCents: 0,
        recoveredRevenueCents: 0,
        lostRevenueCents: 0,
        completedCount: 0,
        recoveredCount: 0,
        cancelledOrNoShowCount: 0,
      });
    }
  }

  const specialistMap = new Map<
    string,
    {
      info: AnalyticsSpecialistInput;
      availableMinutes: number;
      bookedMs: number;
      completedCount: number;
      recoveredCount: number;
      cancelledCount: number;
      noShowCount: number;
      completedRevenueCents: number;
      recoveredRevenueCents: number;
    }
  >();

  for (const specialist of input.specialists) {
    const availableMinutes = calculateSpecialistAvailableMinutes(
      specialist.id,
      dates,
      input.timezone,
      input.workingHours,
      input.timeOffBlocks,
    );
    specialistMap.set(specialist.id, {
      info: specialist,
      availableMinutes,
      bookedMs: 0,
      completedCount: 0,
      recoveredCount: 0,
      cancelledCount: 0,
      noShowCount: 0,
      completedRevenueCents: 0,
      recoveredRevenueCents: 0,
    });
  }

  const recoveredSourceIds = new Set<string>();
  for (const appt of input.appointments) {
    if (
      appt.recoveredFromAppointmentId !== null &&
      RECOVERED_ELIGIBLE_STATUSES.has(appt.status)
    ) {
      recoveredSourceIds.add(appt.recoveredFromAppointmentId);
    }
  }

  const serviceMap = new Map<string, ServiceRecoveryBreakdown>();

  let totalAppointments = 0;
  let completedCount = 0;
  let upcomingConfirmedCount = 0;
  let cancelledCount = 0;
  let noShowCount = 0;
  let recoveredCount = 0;
  let completedRevenueCents = 0;
  let confirmedPipelineCents = 0;
  let recoveredRevenueCents = 0;
  let lostRevenueCents = 0;
  let lostMs = 0;

  for (const appt of input.appointments) {
    if (!EXCLUDED_TOTAL_STATUSES.has(appt.status)) {
      totalAppointments += 1;
    }

    const localDate = DateTime.fromJSDate(appt.startsAt, { zone: input.timezone }).toISODate();
    const dailyPoint = localDate ? dailyMap.get(localDate) : undefined;
    const specialistAcc = specialistMap.get(appt.specialistId);

    const startMs = appt.startsAt.getTime();
    const blockedEndMs = appt.blockedEndsAt.getTime();
    const clampedDurationMs = Math.max(
      0,
      Math.min(blockedEndMs, rangeEndMs) - Math.max(startMs, rangeStartMs),
    );
    const rawDurationMs = Math.max(0, blockedEndMs - startMs);

    if (BOOKED_OCCUPANCY_STATUSES.has(appt.status) && specialistAcc) {
      specialistAcc.bookedMs += clampedDurationMs;
    }

    const isRecovered =
      appt.recoveredFromAppointmentId !== null && RECOVERED_ELIGIBLE_STATUSES.has(appt.status);

    if (isRecovered) {
      recoveredCount += 1;
      recoveredRevenueCents += appt.priceCentsSnapshot;
      if (dailyPoint) {
        dailyPoint.recoveredCount += 1;
        dailyPoint.recoveredRevenueCents += appt.priceCentsSnapshot;
      }
      if (specialistAcc) {
        specialistAcc.recoveredCount += 1;
        specialistAcc.recoveredRevenueCents += appt.priceCentsSnapshot;
      }
    }

    if (appt.status === 'COMPLETED') {
      completedCount += 1;
      completedRevenueCents += appt.priceCentsSnapshot;
      if (dailyPoint) {
        dailyPoint.completedCount += 1;
        dailyPoint.completedRevenueCents += appt.priceCentsSnapshot;
      }
      if (specialistAcc) {
        specialistAcc.completedCount += 1;
        specialistAcc.completedRevenueCents += appt.priceCentsSnapshot;
      }
    } else if (PIPELINE_STATUSES.has(appt.status)) {
      upcomingConfirmedCount += 1;
      confirmedPipelineCents += appt.priceCentsSnapshot;
    } else if (appt.status === 'CANCELLED') {
      cancelledCount += 1;
      if (specialistAcc) {
        specialistAcc.cancelledCount += 1;
      }
      if (!recoveredSourceIds.has(appt.id)) {
        lostRevenueCents += appt.priceCentsSnapshot;
        lostMs += rawDurationMs;
        if (dailyPoint) {
          dailyPoint.lostRevenueCents += appt.priceCentsSnapshot;
          dailyPoint.cancelledOrNoShowCount += 1;
        }
      }
    } else if (appt.status === 'NO_SHOW') {
      noShowCount += 1;
      lostRevenueCents += appt.priceCentsSnapshot;
      lostMs += rawDurationMs;
      if (specialistAcc) {
        specialistAcc.noShowCount += 1;
      }
      if (dailyPoint) {
        dailyPoint.lostRevenueCents += appt.priceCentsSnapshot;
        dailyPoint.cancelledOrNoShowCount += 1;
      }
    }

    if (appt.status === 'COMPLETED' || isRecovered) {
      let serviceAcc = serviceMap.get(appt.serviceId);
      if (!serviceAcc) {
        serviceAcc = {
          serviceId: appt.serviceId,
          name: appt.serviceName,
          completedCount: 0,
          recoveredCount: 0,
          revenueCents: 0,
          recoveredRevenueCents: 0,
        };
        serviceMap.set(appt.serviceId, serviceAcc);
      }
      if (appt.status === 'COMPLETED') {
        serviceAcc.completedCount += 1;
        serviceAcc.revenueCents += appt.priceCentsSnapshot;
      }
      if (isRecovered) {
        serviceAcc.recoveredCount += 1;
        serviceAcc.recoveredRevenueCents += appt.priceCentsSnapshot;
      }
    }
  }

  let totalAvailableMinutes = 0;
  let totalBookedMinutes = 0;

  const bySpecialist: SpecialistAnalytics[] = [];
  for (const acc of specialistMap.values()) {
    const bookedMinutes = Math.round(acc.bookedMs / 60_000);
    const occupancyRate =
      acc.availableMinutes > 0
        ? round1(Math.min(100, (bookedMinutes / acc.availableMinutes) * 100))
        : 0;

    totalAvailableMinutes += acc.availableMinutes;
    totalBookedMinutes += bookedMinutes;

    bySpecialist.push({
      specialistId: acc.info.id,
      name: acc.info.name,
      title: acc.info.title,
      colorHex: acc.info.colorHex,
      availableMinutes: acc.availableMinutes,
      bookedMinutes,
      occupancyRate,
      completedCount: acc.completedCount,
      recoveredCount: acc.recoveredCount,
      cancelledCount: acc.cancelledCount,
      noShowCount: acc.noShowCount,
      completedRevenueCents: acc.completedRevenueCents,
      recoveredRevenueCents: acc.recoveredRevenueCents,
    });
  }

  bySpecialist.sort(
    (a, b) =>
      b.occupancyRate - a.occupancyRate ||
      b.completedRevenueCents - a.completedRevenueCents ||
      a.name.localeCompare(b.name),
  );

  const byService = Array.from(serviceMap.values()).sort(
    (a, b) =>
      b.revenueCents - a.revenueCents ||
      b.recoveredRevenueCents - a.recoveredRevenueCents ||
      a.name.localeCompare(b.name),
  );

  const offersSentCount = input.waitlistOffers.length;
  let offersAcceptedCount = 0;
  let offersExpiredCount = 0;
  let offersDeclinedCount = 0;
  let recoveryMinutesSum = 0;
  let recoveryMinutesCount = 0;

  for (const offer of input.waitlistOffers) {
    if (offer.status === 'ACCEPTED') {
      offersAcceptedCount += 1;
      if (offer.respondedAt !== null) {
        const elapsedMinutes = Math.max(
          0,
          (offer.respondedAt.getTime() - offer.createdAt.getTime()) / 60_000,
        );
        recoveryMinutesSum += elapsedMinutes;
        recoveryMinutesCount += 1;
      }
    } else if (offer.status === 'EXPIRED') {
      offersExpiredCount += 1;
    } else if (offer.status === 'DECLINED') {
      offersDeclinedCount += 1;
    }
  }

  const occupancyRate =
    totalAvailableMinutes > 0
      ? round1(Math.min(100, (totalBookedMinutes / totalAvailableMinutes) * 100))
      : 0;

  const waitlistConversionRate =
    offersSentCount > 0 ? round1((offersAcceptedCount / offersSentCount) * 100) : 0;

  const avgRecoveryMinutes =
    recoveryMinutesCount > 0 ? round1(recoveryMinutesSum / recoveryMinutesCount) : null;

  return {
    range: {
      days: input.days,
      fromDate: input.fromDate,
      toDate: input.toDate,
      timezone: input.timezone,
      currency: input.currency,
    },
    summary: {
      totalAppointments,
      completedCount,
      upcomingConfirmedCount,
      cancelledCount,
      noShowCount,
      recoveredCount,
      completedRevenueCents,
      confirmedPipelineCents,
      recoveredRevenueCents,
      lostRevenueCents,
      lostHours: round1(lostMs / 3_600_000),
      occupancyRate,
      waitlistConversionRate,
      offersSentCount,
      offersAcceptedCount,
      offersExpiredCount,
      offersDeclinedCount,
      avgRecoveryMinutes,
      atRiskCustomersCount: input.atRiskCustomersCount,
    },
    dailySeries: Array.from(dailyMap.values()),
    bySpecialist,
    byService,
  };
}
