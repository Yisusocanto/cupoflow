import { tenantSettingsResponseSchema } from '@cupoflow/shared';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { EnvConfig } from '../src/config/env.schema';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { createTelegramLinkToken } from '../src/infrastructure/notifications/telegram-link-token';
import { TelegramNotificationAdapter } from '../src/infrastructure/notifications/telegram-notification.adapter';

describe('OperationsManagement (integration)', () => {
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

  it('supports tenant settings, customer history, appointment rescheduling with overlap guard, staff waitlist and tenant isolation', async () => {
    const suffix = randomUUID().slice(0, 8);
    const timezone = 'America/Caracas';

    const tenantARes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Clinic Ops A ${suffix}`,
        tenantSlug: `ops-a-${suffix}`,
        timezone,
        industry: 'clinic',
        ownerFullName: 'Dra. Ana',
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
        tenantName: `Clinic Ops B ${suffix}`,
        tenantSlug: `ops-b-${suffix}`,
        timezone,
        industry: 'clinic',
        ownerFullName: 'Dr. Beto',
        email: `owner-b-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);

    const tenantBId = tenantBRes.body.tenant.id as string;
    const tokenB = tenantBRes.body.accessToken as string;
    createdTenantIds.push(tenantBId);

    const settingsGet = await request(app.getHttpServer())
      .get('/api/v1/tenant/settings')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(tenantSettingsResponseSchema.parse(settingsGet.body).timezone).toBe(timezone);

    await request(app.getHttpServer())
      .patch('/api/v1/tenant/settings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ timezone: 'Invalid/Timezone' })
      .expect(400);

    const settingsPatch = await request(app.getHttpServer())
      .patch('/api/v1/tenant/settings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: `Clinica Actualizada ${suffix}`,
        waitlistOfferTtlMinutes: 20,
        lateCancelHours: 8,
        minReliabilityScore: 70,
      })
      .expect(200);
    expect(settingsPatch.body.waitlistOfferTtlMinutes).toBe(20);
    expect(settingsPatch.body.minReliabilityScore).toBe(70);

    const specRes = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Dra. Carmen', title: 'Estetica', colorHex: '#1D5BF5' })
      .expect(201);
    const specialistId = specRes.body.id as string;

    const serviceRes = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: `Limpieza ${suffix}`,
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 6500,
      })
      .expect(201);
    const serviceId = serviceRes.body.id as string;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/services`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ serviceId })
      .expect(200);

    const futureLocal = DateTime.now().setZone(timezone).plus({ days: 5 }).startOf('day');
    const futureDate = futureLocal.toISODate() as string;
    const futureDayOfWeek = futureLocal.weekday % 7;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${specialistId}/working-hours`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        blocks: [{ dayOfWeek: futureDayOfWeek, startLocalTime: '08:00', endLocalTime: '18:00' }],
      })
      .expect(200);

    const phoneDigits = String(Date.now()).slice(-7);
    const cust1Res = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ fullName: 'Maria Lopez', phone: `+58414${phoneDigits}` })
      .expect(201);
    const cust1Id = cust1Res.body.id as string;

    const cust2Res = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ fullName: 'Pedro Perez', phone: `+58412${phoneDigits}` })
      .expect(201);
    const cust2Id = cust2Res.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/customers/${cust1Id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'Maria Lopez Editada',
        email: 'maria.editada@ejemplo.ve',
        telegramChatId: 'tg-12345',
      })
      .expect(200);

    const appt1Start = futureLocal.set({ hour: 9, minute: 0 }).toUTC().toISO() as string;
    const appt2Start = futureLocal.set({ hour: 11, minute: 0 }).toUTC().toISO() as string;
    const appt1MovedStart = futureLocal.set({ hour: 14, minute: 0 }).toUTC().toISO() as string;

    const appt1Res = await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ specialistId, serviceId, customerId: cust1Id, startsAt: appt1Start })
      .expect(201);
    const appt1Id = appt1Res.body.id as string;

    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ specialistId, serviceId, customerId: cust2Id, startsAt: appt2Start })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ startsAt: appt2Start })
      .expect(409);

    const movedApptRes = await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ startsAt: appt1MovedStart, notes: 'Reprogramada por recepcion' })
      .expect(200);
    expect(movedApptRes.body.notes).toBe('Reprogramada por recepcion');

    const custDetail = await request(app.getHttpServer())
      .get(`/api/v1/customers/${cust1Id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(custDetail.body.fullName).toBe('Maria Lopez Editada');
    expect(custDetail.body.appointments).toHaveLength(1);

    const waitlistEntryRes = await request(app.getHttpServer())
      .post('/api/v1/waitlist')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        customerId: cust2Id,
        serviceId,
        preferredSpecialistId: specialistId,
        preferredDate: futureDate,
        windowStartLocal: '09:00',
        windowEndLocal: '13:00',
      })
      .expect(201);
    const waitlistEntryId = waitlistEntryRes.body.id as string;

    const cancelledWaitlistRes = await request(app.getHttpServer())
      .patch(`/api/v1/waitlist/${waitlistEntryId}/cancel`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(cancelledWaitlistRes.body.status).toBe('CANCELLED');

    await request(app.getHttpServer())
      .get(`/api/v1/customers/${cust1Id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ notes: 'hack' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/waitlist/${waitlistEntryId}/cancel`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    const pastStart = DateTime.now().setZone(timezone).minus({ hours: 2 }).toUTC().toISO() as string;
    await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ specialistId, serviceId, customerId: cust1Id, startsAt: pastStart })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ startsAt: pastStart })
      .expect(400);

    const normalizedCustRes = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ fullName: 'Carlos Norm', phone: '+58 (414) 777-8899' })
      .expect(201);
    const normalizedCustId = normalizedCustRes.body.id as string;
    expect(normalizedCustRes.body.phone).toBe('+584147778899');

    const slotForNorm = futureLocal.set({ hour: 15, minute: 0 }).toUTC().toISO() as string;
    const publicBookingRes = await request(app.getHttpServer())
      .post(`/api/v1/public/tenants/ops-a-${suffix}/bookings`)
      .send({
        specialistId,
        serviceId,
        startsAt: slotForNorm,
        customer: {
          fullName: 'Carlos Norm Actualizado',
          phone: '0414-777-8899',
        },
      })
      .expect(201);
    expect(publicBookingRes.body.customer.phone).toBe('+584147778899');

    const matchingCustomers = await prisma.customer.findMany({
      where: { tenantId: tenantAId, phone: '+584147778899' },
    });
    expect(matchingCustomers).toHaveLength(1);
    expect(matchingCustomers[0]?.id).toBe(normalizedCustId);

    const config = app.get(ConfigService<EnvConfig, true>);
    const secret = config.get('JWT_ACCESS_SECRET', { infer: true });
    const webhookSecret = config.get('TELEGRAM_WEBHOOK_SECRET', { infer: true });
    const telegramAdapter = app.get(TelegramNotificationAdapter);
    const sendSpy = jest.spyOn(telegramAdapter, 'send').mockResolvedValue({ externalId: 'test-msg' });
    const sendDirectSpy = jest.spyOn(telegramAdapter, 'sendDirectText').mockResolvedValue();
    const answerCallbackSpy = jest
      .spyOn(telegramAdapter, 'answerCallbackQuery')
      .mockResolvedValue();
    const linkToken = createTelegramLinkToken(normalizedCustId, secret);

    try {
      const webhookReq = request(app.getHttpServer()).post('/api/v1/webhooks/telegram');
      if (webhookSecret) {
        webhookReq.set('x-telegram-bot-api-secret-token', webhookSecret);
      }
      await webhookReq
        .send({
          message: {
            chat: { id: 998877665 },
            text: `/start ${linkToken}`,
          },
        })
        .expect(200);

      const linkedCustomer = await prisma.customer.findUniqueOrThrow({
        where: { id: normalizedCustId },
      });
      expect(linkedCustomer.telegramChatId).toBe('998877665');
      expect(sendSpy).toHaveBeenCalledTimes(1);

      const bareStartReq = request(app.getHttpServer()).post('/api/v1/webhooks/telegram');
      if (webhookSecret) {
        bareStartReq.set('x-telegram-bot-api-secret-token', webhookSecret);
      }
      const bareStartRes = await bareStartReq
        .send({
          message: {
            chat: { id: 998877665 },
            text: '/start',
          },
        })
        .expect(200);
      expect(bareStartRes.body).toEqual({ ok: true });
      expect(sendDirectSpy).toHaveBeenCalledWith(
        '998877665',
        expect.stringContaining('enlace de Telegram'),
      );

      const expiredCallbackReq = request(app.getHttpServer()).post('/api/v1/webhooks/telegram');
      if (webhookSecret) {
        expiredCallbackReq.set('x-telegram-bot-api-secret-token', webhookSecret);
      }
      const expiredCallbackRes = await expiredCallbackReq
        .send({
          callback_query: {
            id: 'cb-expired-test',
            data: 'claim:nonexistent-token',
            message: { chat: { id: 998877665 } },
          },
        })
        .expect(200);
      expect(expiredCallbackRes.body).toEqual({ ok: true });
      expect(answerCallbackSpy).toHaveBeenCalledWith(
        'cb-expired-test',
        'Esta oferta ya no está disponible',
      );
      expect(sendDirectSpy).toHaveBeenCalledWith(
        '998877665',
        expect.stringContaining('ya venció'),
      );
    } finally {
      sendSpy.mockRestore();
      sendDirectSpy.mockRestore();
      answerCallbackSpy.mockRestore();
    }
  });

  it('supports team users management, RBAC, multi-workspace login and schedule templates', async () => {
    const suffix = randomUUID().slice(0, 8);
    const timezone = 'America/Caracas';

    const tenantARes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Barber Team A ${suffix}`,
        tenantSlug: `team-a-${suffix}`,
        timezone,
        industry: 'barbershop',
        ownerFullName: 'Dueño A',
        email: `owner-team-a-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);
    const tokenA = tenantARes.body.accessToken as string;
    createdTenantIds.push(tenantARes.body.tenant.id as string);

    const tenantBRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Barber Team B ${suffix}`,
        tenantSlug: `team-b-${suffix}`,
        timezone,
        industry: 'barbershop',
        ownerFullName: 'Dueño B',
        email: `owner-team-b-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);
    const tokenB = tenantBRes.body.accessToken as string;
    createdTenantIds.push(tenantBRes.body.tenant.id as string);

    const sharedEmail = `staff-${suffix}@cupoflow.test`;
    const recRes = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'Recepcionista Compartida',
        email: sharedEmail,
        password: 'SharedPassword123!',
        role: 'RECEPTIONIST',
      })
      .expect(201);
    const recUserId = recRes.body.id as string;

    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        fullName: 'Especialista B',
        email: sharedEmail,
        password: 'SharedPassword123!',
        role: 'SPECIALIST',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: sharedEmail, password: 'WrongPassword!' })
      .expect(401);

    const multiRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: sharedEmail, password: 'SharedPassword123!' })
      .expect(409);
    expect(multiRes.body.code).toBe('WORKSPACE_SELECTION_REQUIRED');
    expect(multiRes.body.workspaces).toHaveLength(2);

    const recLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: sharedEmail,
        password: 'SharedPassword123!',
        tenantSlug: `team-a-${suffix}`,
      })
      .expect(200);
    const recToken = recLoginRes.body.accessToken as string;

    await request(app.getHttpServer())
      .post('/api/v1/schedule-templates')
      .set('Authorization', `Bearer ${recToken}`)
      .send({
        name: 'Turno prohibido',
        blocks: [{ dayOfWeek: 1, startLocalTime: '08:00', endLocalTime: '12:00' }],
      })
      .expect(403);

    const tplRes = await request(app.getHttpServer())
      .post('/api/v1/schedule-templates')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Jornada Diurna',
        description: 'Lunes a viernes 08:00-17:00',
        blocks: [
          { dayOfWeek: 1, startLocalTime: '08:00', endLocalTime: '17:00' },
          { dayOfWeek: 2, startLocalTime: '08:00', endLocalTime: '17:00' },
        ],
      })
      .expect(201);
    const templateId = tplRes.body.id as string;

    await request(app.getHttpServer())
      .get('/api/v1/schedule-templates')
      .set('Authorization', `Bearer ${recToken}`)
      .expect(200);

    const newSpecRes = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Barbero Nuevo',
        title: 'Barbero senior',
        scheduleTemplateId: templateId,
      })
      .expect(201);

    const specHoursRes = await request(app.getHttpServer())
      .get(`/api/v1/specialists/${newSpecRes.body.id}/working-hours`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(specHoursRes.body).toHaveLength(2);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${recUserId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isActive: false })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: sharedEmail,
        password: 'SharedPassword123!',
        tenantSlug: `team-a-${suffix}`,
      })
      .expect(401);
  });

  it('unifies specialist onboarding, supports direct CONFIRMED->COMPLETED and isolates specialist access', async () => {
    const suffix = randomUUID().slice(0, 8);
    const timezone = 'America/Caracas';
    const futureLocal = DateTime.now().setZone(timezone).plus({ days: 2 });
    const futureDate = futureLocal.toISODate() as string;
    const dayOfWeek = futureLocal.weekday % 7;

    const tenantRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Barber Solo ${suffix}`,
        tenantSlug: `solo-${suffix}`,
        timezone,
        industry: 'barbershop',
        ownerFullName: 'Dueño Solo',
        email: `owner-solo-${suffix}@cupoflow.test`,
        password: 'StrongPassword123!',
      })
      .expect(201);
    const ownerToken = tenantRes.body.accessToken as string;
    createdTenantIds.push(tenantRes.body.tenant.id as string);

    const svcRes = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Corte Express', durationMinutes: 30, bufferMinutes: 0, priceCents: 2000 })
      .expect(201);
    const serviceId = svcRes.body.id as string;

    const tplRes = await request(app.getHttpServer())
      .post('/api/v1/schedule-templates')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Turno Unificado',
        blocks: [{ dayOfWeek, startLocalTime: '08:00', endLocalTime: '18:00' }],
      })
      .expect(201);
    const scheduleTemplateId = tplRes.body.id as string;

    const spec1Email = `barber1-${suffix}@cupoflow.test`;
    const spec1Res = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Barbero Uno',
        title: 'Master',
        scheduleTemplateId,
        serviceIds: [serviceId],
        account: { email: spec1Email, password: 'BarberPassword123!' },
      })
      .expect(201);
    const spec1Id = spec1Res.body.id as string;
    expect(spec1Res.body.user?.email).toBe(spec1Email);
    expect(spec1Res.body.specialistServices).toHaveLength(1);

    const spec2Res = await request(app.getHttpServer())
      .post('/api/v1/specialists')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Barbero Dos',
        title: 'Junior',
        scheduleTemplateId,
        serviceIds: [serviceId],
      })
      .expect(201);
    const spec2Id = spec2Res.body.id as string;

    await request(app.getHttpServer())
      .put(`/api/v1/specialists/${spec2Id}/account`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: `barber2-${suffix}@cupoflow.test`, password: 'BarberPassword123!' })
      .expect(200);

    const phoneBase = String(Date.now()).slice(-7);
    const custRes = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fullName: 'Cliente Demo', phone: `+58412${phoneBase}` })
      .expect(201);
    const customerId = custRes.body.id as string;

    const slot1 = futureLocal.set({ hour: 10, minute: 0 }).toUTC().toISO() as string;
    const slot2 = futureLocal.set({ hour: 11, minute: 0 }).toUTC().toISO() as string;

    const appt1Res = await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ specialistId: spec1Id, serviceId, customerId, startsAt: slot1 })
      .expect(201);
    const appt1Id = appt1Res.body.id as string;

    const appt2Res = await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ specialistId: spec2Id, serviceId, customerId, startsAt: slot2 })
      .expect(201);
    const appt2Id = appt2Res.body.id as string;

    const spec1LoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: spec1Email, password: 'BarberPassword123!' })
      .expect(200);
    const spec1Token = spec1LoginRes.body.accessToken as string;
    expect(spec1LoginRes.body.user.specialistId).toBe(spec1Id);

    const visibleSpecs = await request(app.getHttpServer())
      .get('/api/v1/specialists')
      .set('Authorization', `Bearer ${spec1Token}`)
      .expect(200);
    expect(visibleSpecs.body).toHaveLength(1);
    expect(visibleSpecs.body[0].id).toBe(spec1Id);

    const visibleAppts = await request(app.getHttpServer())
      .get('/api/v1/appointments')
      .query({ from: `${futureDate}T00:00:00.000Z` })
      .set('Authorization', `Bearer ${spec1Token}`)
      .expect(200);
    expect(visibleAppts.body).toHaveLength(1);
    expect(visibleAppts.body[0].id).toBe(appt1Id);

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}/status`)
      .set('Authorization', `Bearer ${spec1Token}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    const completedRes = await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt1Id}/status`)
      .set('Authorization', `Bearer ${spec1Token}`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(completedRes.body.status).toBe('COMPLETED');

    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${appt2Id}/status`)
      .set('Authorization', `Bearer ${spec1Token}`)
      .send({ status: 'CONFIRMED' })
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/specialists/${spec2Id}/working-hours`)
      .set('Authorization', `Bearer ${spec1Token}`)
      .expect(403);

    await request(app.getHttpServer()).get('/api/v1/customers').set('Authorization', `Bearer ${spec1Token}`).expect(403);
    await request(app.getHttpServer()).get('/api/v1/tenant/settings').set('Authorization', `Bearer ${spec1Token}`).expect(403);
    await request(app.getHttpServer()).get('/api/v1/waitlist/summary').set('Authorization', `Bearer ${spec1Token}`).expect(403);
    await request(app.getHttpServer()).get('/api/v1/services').set('Authorization', `Bearer ${spec1Token}`).expect(403);

    const specAnalytics = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview?days=30')
      .set('Authorization', `Bearer ${spec1Token}`)
      .expect(200);
    expect(specAnalytics.body.bySpecialist).toHaveLength(1);
    expect(specAnalytics.body.bySpecialist[0].specialistId).toBe(spec1Id);
    expect(specAnalytics.body.summary.completedCount).toBe(0);
    expect(specAnalytics.body.summary.atRiskCustomersCount).toBe(0);
  });
});
