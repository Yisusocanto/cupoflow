import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';

describe('PublicBooking & Reliability Score (integration)', () => {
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
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('serves tenant profile, availability, public booking, token lifecycle, waitlist, and reliability scoring', async () => {
    const suffix = randomUUID().slice(0, 8);
    const slug = `public-clinic-${suffix}`;

    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Public Clinic ${suffix}`,
        tenantSlug: slug,
        timezone: 'America/Bogota',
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
      .send({ name: 'Dr. Tomas Silva', title: 'Ortodoncista' })
      .expect(201);
    const specialistId = specialistRes.body.id as string;

    const serviceRes = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Valoracion General',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 7500,
      })
      .expect(201);
    const serviceId = serviceRes.body.id as string;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/services`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ serviceId })
      .expect(200);

    const futureLocal = DateTime.now().setZone('America/Bogota').plus({ days: 7 }).startOf('day');
    const futureDate = futureLocal.toISODate() as string;
    const futureDayOfWeek = futureLocal.weekday % 7;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/working-hours`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        blocks: [{ dayOfWeek: futureDayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' }],
      })
      .expect(200);

    await request(app.getHttpServer()).get('/api/v1/public/tenants/non-existent-slug').expect(404);

    const profileRes = await request(app.getHttpServer())
      .get(`/api/v1/public/tenants/${slug}`)
      .expect(200);
    expect(profileRes.body.tenant.slug).toBe(slug);
    expect(profileRes.body.services).toHaveLength(1);
    expect(profileRes.body.specialists).toHaveLength(1);

    const availRes = await request(app.getHttpServer())
      .get(`/api/v1/public/tenants/${slug}/availability`)
      .query({ date: futureDate, serviceId })
      .expect(200);
    const firstSlot = availRes.body.specialists[0].slots[0];
    const secondSlot = availRes.body.specialists[0].slots[4];
    expect(firstSlot).toBeDefined();
    expect(secondSlot).toBeDefined();

    const phoneDigits = String(Date.now()).slice(-7);
    const customerPhone = `+57310${phoneDigits}`;
    const bookingRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: firstSlot.startsAt,
        customer: {
          fullName: 'Lucia Pardo',
          phone: customerPhone,
          email: '',
        },
      })
      .expect(201);

    const publicToken = bookingRes.body.publicToken as string;
    expect(bookingRes.body.status).toBe('PENDING');
    expect(bookingRes.body.customer.reliabilityScore).toBe(100);

    await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: firstSlot.startsAt,
        customer: {
          fullName: 'Otro Cliente',
          phone: `+57311${phoneDigits}`,
        },
      })
      .expect(409);

    const tokenViewRes = await request(app.getHttpServer())
      .get(`/api/v1/public/appointments/${publicToken}`)
      .expect(200);
    expect(tokenViewRes.body.id).toBe(bookingRes.body.id);

    const confirmRes = await request(app.getHttpServer())
      .post(`/api/v1/public/appointments/${publicToken}/confirm`)
      .expect(200);
    expect(confirmRes.body.status).toBe('CONFIRMED');

    await request(app.getHttpServer())
      .post(`/api/v1/public/appointments/${publicToken}/confirm`)
      .expect(200);

    const cancelOnTimeRes = await request(app.getHttpServer())
      .post(`/api/v1/public/appointments/${publicToken}/cancel`)
      .expect(200);
    expect(cancelOnTimeRes.body.status).toBe('CANCELLED');
    expect(cancelOnTimeRes.body.customer.reliabilityScore).toBe(100);

    await request(app.getHttpServer())
      .post(`/api/v1/public/appointments/${publicToken}/cancel`)
      .expect(200);

    const waitlistRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/waitlist`)
      .send({
        serviceId,
        preferredSpecialistId: specialistId,
        preferredDate: futureDate,
        windowStartLocal: '09:00',
        windowEndLocal: '13:00',
        customer: {
          fullName: 'Lucia Pardo',
          phone: customerPhone,
        },
      })
      .expect(201);
    expect(waitlistRes.body.status).toBe('ACTIVE');

    await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/waitlist`)
      .send({
        serviceId,
        preferredDate: futureDate,
        windowStartLocal: '10:00',
        windowEndLocal: '12:00',
        customer: {
          fullName: 'Lucia Pardo',
          phone: customerPhone,
        },
      })
      .expect(409);

    const customerRow = await prisma.customer.findUniqueOrThrow({
      where: { tenantId_phone: { tenantId, phone: customerPhone } },
    });

    const imminentStart = new Date(Date.now() + 90 * 60_000);
    const imminentAppointment = await prisma.appointment.create({
      data: {
        tenantId,
        specialistId,
        serviceId,
        customerId: customerRow.id,
        startsAt: imminentStart,
        endsAt: new Date(imminentStart.getTime() + 45 * 60_000),
        blockedEndsAt: new Date(imminentStart.getTime() + 60 * 60_000),
        status: 'CONFIRMED',
        priceCentsSnapshot: 7500,
      },
    });

    const lateCancelRes = await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${imminentAppointment.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'CANCELLED' })
      .expect(200);
    expect(lateCancelRes.body.customer.reliabilityScore).toBe(85);

    const noShowBookingRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: secondSlot.startsAt,
        customer: {
          fullName: 'Lucia Pardo',
          phone: customerPhone,
        },
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${noShowBookingRes.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    const noShowRes = await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${noShowBookingRes.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'NO_SHOW' })
      .expect(200);
    expect(noShowRes.body.customer.reliabilityScore).toBe(50);

    const completedBookingRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/${slug}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: firstSlot.startsAt,
        customer: {
          fullName: 'Lucia Pardo',
          phone: customerPhone,
        },
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${completedBookingRes.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${completedBookingRes.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const completedRes = await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${completedBookingRes.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(completedRes.body.customer.reliabilityScore).toBe(55);
  });
});
