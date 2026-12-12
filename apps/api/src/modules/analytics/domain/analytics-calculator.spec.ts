import { DateTime } from 'luxon';
import { computeAnalyticsOverview } from './analytics-calculator';

describe('computeAnalyticsOverview', () => {
  const timezone = 'America/Caracas';
  const specAId = '11111111-1111-4111-8111-111111111111';
  const specBId = '22222222-2222-4222-8222-222222222222';
  const srvCleanId = '33333333-3333-4333-8333-333333333333';
  const srvWhiteningId = '44444444-4444-4444-8444-444444444444';

  function localDate(date: string, hour: number, minute = 0): Date {
    return DateTime.fromISO(date, { zone: timezone }).set({ hour, minute }).toJSDate();
  }

  it('excludes recovered cancellations from lost revenue and attributes recovered income properly', () => {
    const cancelledSourceId = 'aaaa1111-1111-4111-8111-111111111111';
    const unrecoveredCancelId = 'aaaa2222-2222-4222-8222-222222222222';

    const result = computeAnalyticsOverview({
      days: 7,
      fromDate: '2026-12-01',
      toDate: '2026-12-07',
      timezone,
      currency: 'USD',
      specialists: [
        { id: specAId, name: 'Dra. Sofia', title: 'Estetica', colorHex: '#0F766E' },
      ],
      workingHours: [
        { specialistId: specAId, dayOfWeek: 2, startLocalTime: '09:00', endLocalTime: '13:00' },
      ],
      timeOffBlocks: [],
      appointments: [
        {
          id: cancelledSourceId,
          specialistId: specAId,
          serviceId: srvCleanId,
          serviceName: 'Limpieza Dental',
          startsAt: localDate('2026-12-01', 9, 0),
          blockedEndsAt: localDate('2026-12-01', 10, 0),
          status: 'CANCELLED',
          priceCentsSnapshot: 6500,
          recoveredFromAppointmentId: null,
        },
        {
          id: 'bbbb1111-1111-4111-8111-111111111111',
          specialistId: specAId,
          serviceId: srvCleanId,
          serviceName: 'Limpieza Dental',
          startsAt: localDate('2026-12-01', 9, 0),
          blockedEndsAt: localDate('2026-12-01', 10, 0),
          status: 'COMPLETED',
          priceCentsSnapshot: 6500,
          recoveredFromAppointmentId: cancelledSourceId,
        },
        {
          id: unrecoveredCancelId,
          specialistId: specAId,
          serviceId: srvWhiteningId,
          serviceName: 'Blanqueamiento LED',
          startsAt: localDate('2026-12-01', 10, 0),
          blockedEndsAt: localDate('2026-12-01', 11, 15),
          status: 'CANCELLED',
          priceCentsSnapshot: 18000,
          recoveredFromAppointmentId: null,
        },
        {
          id: 'cccc1111-1111-4111-8111-111111111111',
          specialistId: specAId,
          serviceId: srvCleanId,
          serviceName: 'Limpieza Dental',
          startsAt: localDate('2026-12-01', 11, 30),
          blockedEndsAt: localDate('2026-12-01', 12, 30),
          status: 'NO_SHOW',
          priceCentsSnapshot: 6500,
          recoveredFromAppointmentId: null,
        },
      ],
      waitlistOffers: [
        {
          status: 'ACCEPTED',
          createdAt: localDate('2026-12-01', 8, 0),
          respondedAt: localDate('2026-12-01', 8, 5),
        },
        {
          status: 'EXPIRED',
          createdAt: localDate('2026-12-01', 8, 10),
          respondedAt: null,
        },
      ],
      atRiskCustomersCount: 2,
    });

    expect(result.summary.completedCount).toBe(1);
    expect(result.summary.recoveredCount).toBe(1);
    expect(result.summary.cancelledCount).toBe(2);
    expect(result.summary.noShowCount).toBe(1);
    expect(result.summary.completedRevenueCents).toBe(6500);
    expect(result.summary.recoveredRevenueCents).toBe(6500);
    expect(result.summary.lostRevenueCents).toBe(24500);
    expect(result.summary.lostHours).toBe(2.3);
    expect(result.summary.offersSentCount).toBe(2);
    expect(result.summary.offersAcceptedCount).toBe(1);
    expect(result.summary.offersExpiredCount).toBe(1);
    expect(result.summary.waitlistConversionRate).toBe(50);
    expect(result.summary.avgRecoveryMinutes).toBe(5);
    expect(result.summary.atRiskCustomersCount).toBe(2);
    expect(result.dailySeries).toHaveLength(7);
    expect(result.dailySeries[0]).toEqual({
      date: '2026-12-01',
      completedRevenueCents: 6500,
      recoveredRevenueCents: 6500,
      lostRevenueCents: 24500,
      completedCount: 1,
      recoveredCount: 1,
      cancelledOrNoShowCount: 2,
    });
    expect(result.dailySeries[6]?.completedRevenueCents).toBe(0);
  });

  it('subtracts tenant-wide and specialist time-off blocks when computing occupancy and handles zero availability', () => {
    const result = computeAnalyticsOverview({
      days: 7,
      fromDate: '2026-12-01',
      toDate: '2026-12-07',
      timezone,
      currency: 'USD',
      specialists: [
        { id: specAId, name: 'Dra. Sofia', title: 'Estetica', colorHex: '#0F766E' },
        { id: specBId, name: 'Dr. Mateo', title: null, colorHex: '#0369A1' },
      ],
      workingHours: [
        { specialistId: specAId, dayOfWeek: 2, startLocalTime: '09:00', endLocalTime: '13:00' },
      ],
      timeOffBlocks: [
        {
          specialistId: null,
          startsAt: localDate('2026-12-01', 12, 0),
          endsAt: localDate('2026-12-01', 13, 0),
        },
      ],
      appointments: [
        {
          id: 'dddd1111-1111-4111-8111-111111111111',
          specialistId: specAId,
          serviceId: srvCleanId,
          serviceName: 'Limpieza Dental',
          startsAt: localDate('2026-12-01', 9, 0),
          blockedEndsAt: localDate('2026-12-01', 10, 30),
          status: 'COMPLETED',
          priceCentsSnapshot: 6500,
          recoveredFromAppointmentId: null,
        },
      ],
      waitlistOffers: [],
      atRiskCustomersCount: 0,
    });

    const sofia = result.bySpecialist.find((item) => item.specialistId === specAId);
    const mateo = result.bySpecialist.find((item) => item.specialistId === specBId);

    expect(sofia?.availableMinutes).toBe(180);
    expect(sofia?.bookedMinutes).toBe(90);
    expect(sofia?.occupancyRate).toBe(50);

    expect(mateo?.availableMinutes).toBe(0);
    expect(mateo?.bookedMinutes).toBe(0);
    expect(mateo?.occupancyRate).toBe(0);

    expect(result.summary.occupancyRate).toBe(50);
    expect(result.summary.avgRecoveryMinutes).toBeNull();
  });
});
