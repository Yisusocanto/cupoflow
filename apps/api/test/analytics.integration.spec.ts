import { analyticsOverviewResponseSchema } from '@cupoflow/shared';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';

describe('AnalyticsModule (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma && createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('computes tenant-isolated financial metrics, recovery rate, and rejects unauthorized or invalid queries', async () => {
    const suffix = randomUUID().slice(0, 8);
    const timezone = 'America/Caracas';

    const tenantARes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Analytics Clinic A ${suffix}`,
        tenantSlug: `analytics-a-${suffix}`,
        timezone,
        industry: 'clinic',
        ownerFullName: 'Dra. Sofia',
        email: `owner-a-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);

    const tenantAId = tenantARes.body.tenant.id as string;
    const tokenA = tenantARes.body.accessToken as string;
    createdTenantIds.push(tenantAId);

    const tenantBRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Analytics Clinic B ${suffix}`,
        tenantSlug: `analytics-b-${suffix}`,
        timezone,
        industry: 'clinic',
        ownerFullName: 'Dr. Luis',
        email: `owner-b-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);

    const tenantBId = tenantBRes.body.tenant.id as string;
    createdTenantIds.push(tenantBId);

    const [specA, srvClean, srvWhitening, customerA, specB, srvB, customerB] = await Promise.all([
      prisma.specialist.create({
        data: { tenantId: tenantAId, name: 'Dra. Sofia Morales', title: 'Estetica' },
      }),
      prisma.service.create({
        data: {
          tenantId: tenantAId,
          name: `Limpieza ${suffix}`,
          durationMinutes: 45,
          bufferMinutes: 15,
          priceCents: 6500,
        },
      }),
      prisma.service.create({
        data: {
          tenantId: tenantAId,
          name: `Blanqueamiento ${suffix}`,
          durationMinutes: 60,
          bufferMinutes: 15,
          priceCents: 18000,
        },
      }),
      prisma.customer.create({
        data: {
          tenantId: tenantAId,
          fullName: 'Andrea Mendoza',
          phone: `+58414${suffix}`,
          reliabilityScore: 40,
        },
      }),
      prisma.specialist.create({
        data: { tenantId: tenantBId, name: 'Dr. B', title: 'General' },
      }),
      prisma.service.create({
        data: {
          tenantId: tenantBId,
          name: `Servicio B ${suffix}`,
          durationMinutes: 60,
          bufferMinutes: 0,
          priceCents: 50000,
        },
      }),
      prisma.customer.create({
        data: {
          tenantId: tenantBId,
          fullName: 'Cliente B',
          phone: `+58412${suffix}`,
        },
      }),
    ]);

    const todayLocal = DateTime.now().setZone(timezone).startOf('day');
    const dayYesterday = todayLocal.minus({ days: 1 });
    const dayTwoAgo = todayLocal.minus({ days: 2 });

    await prisma.workingHour.create({
      data: {
        tenantId: tenantAId,
        specialistId: specA.id,
        dayOfWeek: dayYesterday.weekday % 7,
        startLocalTime: '08:00',
        endLocalTime: '18:00',
      },
    });

    await prisma.appointment.createMany({
      data: [
        {
          tenantId: tenantAId,
          specialistId: specA.id,
          serviceId: srvClean.id,
          customerId: customerA.id,
          startsAt: dayTwoAgo.set({ hour: 9, minute: 0 }).toJSDate(),
          endsAt: dayTwoAgo.set({ hour: 9, minute: 45 }).toJSDate(),
          blockedEndsAt: dayTwoAgo.set({ hour: 10, minute: 0 }).toJSDate(),
          status: 'COMPLETED',
          priceCentsSnapshot: 6500,
        },
        {
          tenantId: tenantAId,
          specialistId: specA.id,
          serviceId: srvWhitening.id,
          customerId: customerA.id,
          startsAt: dayTwoAgo.set({ hour: 10, minute: 30 }).toJSDate(),
          endsAt: dayTwoAgo.set({ hour: 11, minute: 30 }).toJSDate(),
          blockedEndsAt: dayTwoAgo.set({ hour: 11, minute: 45 }).toJSDate(),
          status: 'COMPLETED',
          priceCentsSnapshot: 18000,
        },
        {
          tenantId: tenantAId,
          specialistId: specA.id,
          serviceId: srvClean.id,
          customerId: customerA.id,
          startsAt: dayYesterday.set({ hour: 14, minute: 0 }).toJSDate(),
          endsAt: dayYesterday.set({ hour: 14, minute: 45 }).toJSDate(),
          blockedEndsAt: dayYesterday.set({ hour: 15, minute: 0 }).toJSDate(),
          status: 'CANCELLED',
          priceCentsSnapshot: 5000,
        },
        {
          tenantId: tenantAId,
          specialistId: specA.id,
          serviceId: srvClean.id,
          customerId: customerA.id,
          startsAt: dayYesterday.set({ hour: 16, minute: 0 }).toJSDate(),
          endsAt: dayYesterday.set({ hour: 16, minute: 45 }).toJSDate(),
          blockedEndsAt: dayYesterday.set({ hour: 17, minute: 0 }).toJSDate(),
          status: 'NO_SHOW',
          priceCentsSnapshot: 9000,
        },
      ],
    });

    const recoveredSource = await prisma.appointment.create({
      data: {
        tenantId: tenantAId,
        specialistId: specA.id,
        serviceId: srvClean.id,
        customerId: customerA.id,
        startsAt: dayYesterday.set({ hour: 10, minute: 0 }).toJSDate(),
        endsAt: dayYesterday.set({ hour: 10, minute: 45 }).toJSDate(),
        blockedEndsAt: dayYesterday.set({ hour: 11, minute: 0 }).toJSDate(),
        status: 'CANCELLED',
        priceCentsSnapshot: 12000,
      },
    });

    const replacementAppointment = await prisma.appointment.create({
      data: {
        tenantId: tenantAId,
        specialistId: specA.id,
        serviceId: srvClean.id,
        customerId: customerA.id,
        startsAt: dayYesterday.set({ hour: 10, minute: 0 }).toJSDate(),
        endsAt: dayYesterday.set({ hour: 10, minute: 45 }).toJSDate(),
        blockedEndsAt: dayYesterday.set({ hour: 11, minute: 0 }).toJSDate(),
        status: 'COMPLETED',
        priceCentsSnapshot: 12000,
        recoveredFromAppointmentId: recoveredSource.id,
      },
    });

    const expiredHold = await prisma.appointment.create({
      data: {
        tenantId: tenantAId,
        specialistId: specA.id,
        serviceId: srvClean.id,
        customerId: customerA.id,
        startsAt: dayYesterday.set({ hour: 14, minute: 0 }).toJSDate(),
        endsAt: dayYesterday.set({ hour: 14, minute: 45 }).toJSDate(),
        blockedEndsAt: dayYesterday.set({ hour: 15, minute: 0 }).toJSDate(),
        status: 'EXPIRED',
        priceCentsSnapshot: 5000,
      },
    });

    const waitlistEntry = await prisma.waitlistEntry.create({
      data: {
        tenantId: tenantAId,
        customerId: customerA.id,
        serviceId: srvClean.id,
        preferredDate: dayYesterday.toJSDate(),
        windowStartLocal: '09:00',
        windowEndLocal: '17:00',
        status: 'CONVERTED',
      },
    });

    const offerBaseTime = dayYesterday.set({ hour: 8, minute: 0 }).toJSDate();
    await prisma.waitlistOffer.createMany({
      data: [
        {
          tenantId: tenantAId,
          waitlistEntryId: waitlistEntry.id,
          holdAppointmentId: replacementAppointment.id,
          sourceCancelledAppointmentId: recoveredSource.id,
          status: 'ACCEPTED',
          expiresAt: new Date(offerBaseTime.getTime() + 15 * 60_000),
          createdAt: offerBaseTime,
          respondedAt: new Date(offerBaseTime.getTime() + 4 * 60_000),
        },
        {
          tenantId: tenantAId,
          waitlistEntryId: waitlistEntry.id,
          holdAppointmentId: expiredHold.id,
          sourceCancelledAppointmentId: recoveredSource.id,
          status: 'EXPIRED',
          expiresAt: new Date(offerBaseTime.getTime() + 30 * 60_000),
          createdAt: new Date(offerBaseTime.getTime() + 15 * 60_000),
          respondedAt: null,
        },
      ],
    });

    await prisma.appointment.create({
      data: {
        tenantId: tenantBId,
        specialistId: specB.id,
        serviceId: srvB.id,
        customerId: customerB.id,
        startsAt: dayYesterday.set({ hour: 11, minute: 0 }).toJSDate(),
        endsAt: dayYesterday.set({ hour: 12, minute: 0 }).toJSDate(),
        blockedEndsAt: dayYesterday.set({ hour: 12, minute: 0 }).toJSDate(),
        status: 'COMPLETED',
        priceCentsSnapshot: 50000,
      },
    });

    await request(app.getHttpServer()).get('/api/v1/analytics/overview').expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/analytics/overview')
      .query({ days: 2 })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(400);

    const overviewRes = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview')
      .query({ days: 30 })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const parsed = analyticsOverviewResponseSchema.parse(overviewRes.body);
    expect(parsed.range.days).toBe(30);
    expect(parsed.range.timezone).toBe(timezone);
    expect(parsed.range.currency).toBe('USD');
    expect(parsed.summary.completedCount).toBe(3);
    expect(parsed.summary.recoveredCount).toBe(1);
    expect(parsed.summary.cancelledCount).toBe(2);
    expect(parsed.summary.noShowCount).toBe(1);
    expect(parsed.summary.completedRevenueCents).toBe(36500);
    expect(parsed.summary.recoveredRevenueCents).toBe(12000);
    expect(parsed.summary.lostRevenueCents).toBe(14000);
    expect(parsed.summary.lostHours).toBe(2);
    expect(parsed.summary.offersSentCount).toBe(2);
    expect(parsed.summary.offersAcceptedCount).toBe(1);
    expect(parsed.summary.offersExpiredCount).toBe(1);
    expect(parsed.summary.waitlistConversionRate).toBe(50);
    expect(parsed.summary.avgRecoveryMinutes).toBe(4);
    expect(parsed.summary.atRiskCustomersCount).toBe(1);
    expect(parsed.dailySeries).toHaveLength(30);
    expect(parsed.bySpecialist).toHaveLength(1);
  });
});
