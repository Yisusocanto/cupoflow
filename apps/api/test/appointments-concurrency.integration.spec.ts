import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';

describe('Availability & Appointments Concurrency (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];

  async function registerTenant(label: string) {
    const suffix = randomUUID().slice(0, 8);
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `${label} ${suffix}`,
        tenantSlug: `${label.toLowerCase()}-${suffix}`,
        timezone: 'America/Bogota',
        industry: 'clinic',
        ownerFullName: `Owner ${suffix}`,
        email: `${label.toLowerCase()}-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);

    createdTenantIds.push(res.body.tenant.id as string);
    return {
      tenantId: res.body.tenant.id as string,
      token: res.body.accessToken as string,
    };
  }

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

  it('handles 20 concurrent booking requests, buffers, transitions, and tenant isolation', async () => {
    const tenantA = await registerTenant('ClinicA');
    const tenantB = await registerTenant('ClinicB');

    const specialistRes = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ name: 'Dra. Camila Ruiz', title: 'Odontologa' })
      .expect(201);
    const specialistId = specialistRes.body.id as string;

    const serviceRes = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${tenantA.token}`)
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
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ serviceId })
      .expect(200);

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/working-hours`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        blocks: [{ dayOfWeek: 2, startLocalTime: '09:00', endLocalTime: '13:00' }],
      })
      .expect(200);

    const customerRes = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        fullName: 'Carlos Mendez',
        phone: `+57300${String(Date.now()).slice(-7)}`,
        email: 'carlos@example.com',
      })
      .expect(201);
    const customerId = customerRes.body.id as string;

    let nextTuesday = DateTime.now().setZone('America/Bogota').plus({ days: 1 }).startOf('day');
    while (nextTuesday.weekday !== 2) {
      nextTuesday = nextTuesday.plus({ days: 1 });
    }
    const targetDate = nextTuesday.toFormat('yyyy-MM-dd');
    const slot0900 = nextTuesday.set({ hour: 9, minute: 0 }).toUTC().toISO() as string;
    const slot0945 = nextTuesday.set({ hour: 9, minute: 45 }).toUTC().toISO() as string;
    const slot1000 = nextTuesday.set({ hour: 10, minute: 0 }).toUTC().toISO() as string;
    const slot1100 = nextTuesday.set({ hour: 11, minute: 0 }).toUTC().toISO() as string;

    const availabilityBefore = await request(app.getHttpServer())
      .get('/api/v1/availability')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .query({ date: targetDate, serviceId })
      .expect(200);

    expect(availabilityBefore.body.specialists).toHaveLength(1);
    const firstSlot = availabilityBefore.body.specialists[0].slots[0];
    expect(firstSlot.startsAt).toBe(slot0900);
    expect(firstSlot.blockedEndsAt).toBe(slot1000);

    const concurrentRequests = Array.from({ length: 20 }, () =>
      request(app.getHttpServer())
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${tenantA.token}`)
        .send({
          specialistId,
          serviceId,
          customerId,
          startsAt: slot0900,
        }),
    );

    const concurrentResponses = await Promise.all(concurrentRequests);
    const createdResponses = concurrentResponses.filter((res) => res.status === 201);
    const conflictResponses = concurrentResponses.filter((res) => res.status === 409);

    expect(createdResponses).toHaveLength(1);
    expect(conflictResponses).toHaveLength(19);

    const persistedCount = await prisma.appointment.count({
      where: {
        tenantId: tenantA.tenantId,
        specialistId,
        startsAt: new Date(slot0900),
      },
    });
    expect(persistedCount).toBe(1);

    const winningAppointmentId = createdResponses[0]?.body.id as string;

    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        specialistId,
        serviceId,
        customerId,
        startsAt: slot0945,
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        specialistId,
        serviceId,
        customerId,
        startsAt: slot1000,
      })
      .expect(201);

    const availabilityAfter = await request(app.getHttpServer())
      .get('/api/v1/availability')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .query({ date: targetDate, serviceId })
      .expect(200);

    const remainingStarts = availabilityAfter.body.specialists[0].slots.map(
      (slot: { startsAt: string }) => slot.startsAt,
    );
    expect(remainingStarts).not.toContain(slot0900);
    expect(remainingStarts).not.toContain(slot1000);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${winningAppointmentId}/status`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${winningAppointmentId}/status`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ status: 'EXPIRED' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${winningAppointmentId}/status`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ status: 'CANCELLED' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        specialistId,
        serviceId,
        customerId,
        startsAt: slot0900,
      })
      .expect(201);

    const tenantBAppointments = await request(app.getHttpServer())
      .get('/api/v1/appointments')
      .set('Authorization', `Bearer ${tenantB.token}`)
      .expect(200);
    expect(tenantBAppointments.body).toEqual([]);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${winningAppointmentId}/status`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .send({ status: 'CONFIRMED' })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tenantB.token}`)
      .send({
        specialistId,
        serviceId,
        customerId,
        startsAt: slot1100,
      })
      .expect(404);
  }, 15000);
});
