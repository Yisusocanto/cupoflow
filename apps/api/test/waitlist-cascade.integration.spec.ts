import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { NotificationDispatcherService } from '../src/infrastructure/notifications/notification-dispatcher.service';
import { QueuesService } from '../src/infrastructure/queues/queues.service';
import { WaitlistEngineService } from '../src/modules/waitlist/application/waitlist-engine.service';

async function waitUntil<T>(
  check: () => Promise<T | null | undefined>,
  timeoutMs = 8000,
): Promise<T> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const value = await check();
    if (value !== null && value !== undefined) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Condition not satisfied within ${timeoutMs}ms`);
}

describe('Waitlist Recovery Cascade & BullMQ (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let queues: QueuesService;
  let dispatcher: NotificationDispatcherService;
  let waitlistEngine: WaitlistEngineService;
  const createdTenantIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    queues = app.get(QueuesService);
    dispatcher = app.get(NotificationDispatcherService);
    waitlistEngine = app.get(WaitlistEngineService);
  });

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('cascades cancelled slot through HOLD locks, declines, expiration, claim, and idempotent notifications', async () => {
    const suffix = randomUUID().slice(0, 8);
    const slug = `cascade-${suffix}`;

    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Cascade Clinic ${suffix}`,
        tenantSlug: slug,
        timezone: 'America/Caracas',
        industry: 'clinic',
        ownerFullName: 'Dra. Elena',
        email: `owner-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);

    const tenantId = registerRes.body.tenant.id as string;
    const ownerToken = registerRes.body.accessToken as string;
    createdTenantIds.push(tenantId);

    const specialistRes = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Dr. Gabriel Rivas' })
      .expect(201);
    const specialistId = specialistRes.body.id as string;

    const serviceRes = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Limpieza Dental',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 6500,
      })
      .expect(201);
    const serviceId = serviceRes.body.id as string;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/services`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ serviceId })
      .expect(200);

    const targetLocal = DateTime.now().setZone('America/Caracas').plus({ days: 3 }).startOf('day');
    const targetDate = targetLocal.toISODate() as string;
    const targetDayOfWeek = targetLocal.weekday % 7;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/working-hours`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        blocks: [{ dayOfWeek: targetDayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' }],
      })
      .expect(200);

    const availRes = await request(app.getHttpServer())
      .get(`/api/v1/public/tenants/${slug}/availability`)
      .query({ date: targetDate, serviceId })
      .expect(200);

    const targetSlot = availRes.body.specialists[0].slots[0];
    expect(targetSlot).toBeDefined();

    const phoneBase = String(Date.now()).slice(-7);
    const bookingRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: targetSlot.startsAt,
        customer: {
          fullName: 'Paciente Original',
          phone: `+58412${phoneBase}1`,
          email: `orig-${suffix}@example.com`,
        },
      })
      .expect(201);
    const originalAppointmentId = bookingRes.body.id as string;

    const reminderJob = await queues.getReminderJob(originalAppointmentId, '24h');
    expect(reminderJob).toBeDefined();

    await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/waitlist`)
      .send({
        serviceId,
        preferredSpecialistId: specialistId,
        preferredDate: targetDate,
        windowStartLocal: '09:00',
        windowEndLocal: '13:00',
        customer: {
          fullName: 'Candidato Uno',
          phone: `+58412${phoneBase}2`,
          email: `cand1-${suffix}@example.com`,
        },
      })
      .expect(201);

    await new Promise((resolve) => setTimeout(resolve, 25));

    await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/waitlist`)
      .send({
        serviceId,
        preferredDate: targetDate,
        windowStartLocal: '09:00',
        windowEndLocal: '13:00',
        customer: {
          fullName: 'Candidato Dos',
          phone: `+58412${phoneBase}3`,
          email: `cand2-${suffix}@example.com`,
        },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/public/appointments/${bookingRes.body.publicToken}/cancel`)
      .expect(200);

    const removedReminder = await queues.getReminderJob(originalAppointmentId, '24h');
    expect(removedReminder).toBeUndefined();

    const firstOffer = await waitUntil(() =>
      prisma.waitlistOffer.findFirst({
        where: {
          tenantId,
          sourceCancelledAppointmentId: originalAppointmentId,
          status: 'PENDING',
        },
        include: {
          waitlistEntry: { include: { customer: true } },
          holdAppointment: true,
        },
      }),
    );

    expect(firstOffer.waitlistEntry.customer.fullName).toBe('Candidato Uno');
    expect(firstOffer.holdAppointment.status).toBe('HOLD');
    expect(firstOffer.holdAppointment.recoveredFromAppointmentId).toBe(originalAppointmentId);

    const firstExpireJob = await queues.getOfferExpirationJob(firstOffer.id);
    expect(firstExpireJob).toBeDefined();

    await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: targetSlot.startsAt,
        customer: {
          fullName: 'Intruso Web',
          phone: `+58412${phoneBase}9`,
        },
      })
      .expect(409);

    const firstLog = await waitUntil(() =>
      prisma.notificationLog.findFirst({
        where: {
          idempotencyKey: `offer:${firstOffer.id}:EMAIL`,
          status: 'SENT',
        },
      }),
    );
    expect(firstLog.status).toBe('SENT');

    await request(app.getHttpServer())
      .post(`/api/v1/public/offers/${firstOffer.claimToken}/decline`)
      .expect(200);

    const cancelledFirstExpireJob = await queues.getOfferExpirationJob(firstOffer.id);
    expect(cancelledFirstExpireJob).toBeUndefined();

    const secondOffer = await waitUntil(() =>
      prisma.waitlistOffer.findFirst({
        where: {
          tenantId,
          sourceCancelledAppointmentId: originalAppointmentId,
          status: 'PENDING',
          id: { not: firstOffer.id },
        },
        include: {
          waitlistEntry: { include: { customer: true } },
          holdAppointment: true,
        },
      }),
    );

    expect(secondOffer.waitlistEntry.customer.fullName).toBe('Candidato Dos');
    expect(secondOffer.holdAppointment.status).toBe('HOLD');

    const claimRes = await request(app.getHttpServer())
      .post(`/api/v1/public/offers/${secondOffer.claimToken}/claim`)
      .expect(200);

    expect(claimRes.body.status).toBe('ACCEPTED');

    const recoveredAppointment = await prisma.appointment.findUniqueOrThrow({
      where: { id: secondOffer.holdAppointmentId },
    });
    expect(recoveredAppointment.status).toBe('CONFIRMED');
    expect(recoveredAppointment.recoveredFromAppointmentId).toBe(originalAppointmentId);

    const cancelledSecondExpireJob = await queues.getOfferExpirationJob(secondOffer.id);
    expect(cancelledSecondExpireJob).toBeUndefined();

    const expireAfterAccept = await waitlistEngine.expireOffer(tenantId, secondOffer.id);
    expect(expireAfterAccept).toBe(false);

    const idempotencyKey = `test-idem-${suffix}`;
    const firstDispatch = await dispatcher.dispatch({
      tenantId,
      channel: 'WEB',
      recipient: '+584120000000',
      template: 'test_template',
      idempotencyKey,
      subject: 'Test',
      textBody: 'Test body',
      payload: { ok: true },
    });
    const secondDispatch = await dispatcher.dispatch({
      tenantId,
      channel: 'WEB',
      recipient: '+584120000000',
      template: 'test_template',
      idempotencyKey,
      subject: 'Test',
      textBody: 'Test body',
      payload: { ok: true },
    });
    expect(firstDispatch.skipped).toBe(false);
    expect(secondDispatch.skipped).toBe(true);

    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/waitlist/summary')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(summaryRes.body.metrics.acceptedOffersCount).toBe(1);
    expect(summaryRes.body.metrics.recoveredCents).toBe(6500);
  }, 15000);
});
