import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { DEMO_RESET_SCHEDULER_ID } from '../src/infrastructure/queues/queue.constants';
import { QueuesService } from '../src/infrastructure/queues/queues.service';
import { DemoResetService } from '../src/modules/demo-reset/demo-reset.service';

describe('DemoResetModule (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let queues: QueuesService;
  let demoResetService: DemoResetService;

  const createdTenantIds: string[] = [];
  const createdAppointmentIdsForReminderCleanup: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    queues = app.get(QueuesService);
    demoResetService = app.get(DemoResetService);
  });

  afterAll(async () => {
    for (const appointmentId of createdAppointmentIdsForReminderCleanup) {
      await queues.cancelAppointmentReminders(appointmentId).catch(() => undefined);
    }

    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }

    await app.close();
  });

  it('resets only the demo tenant atomically, purges its queued jobs, and leaves other tenants untouched', async () => {
    const suffix = randomUUID().slice(0, 8);
    const demoSlug = `demo-reset-test-${suffix}`;
    const otherSlug = `isolated-tenant-${suffix}`;

    const initialSeed = await demoResetService.resetDemoTenant(demoSlug);
    expect(initialSeed).not.toBeNull();
    if (!initialSeed) {
      throw new Error('Expected initial demo seed result');
    }

    const demoTenantId = initialSeed.tenantId;
    createdTenantIds.push(demoTenantId);

    const otherTenant = await prisma.tenant.create({
      data: {
        slug: otherSlug,
        name: `Clinica Aislada ${suffix}`,
        industry: 'clinic',
        timezone: 'America/Caracas',
        currency: 'USD',
      },
    });
    createdTenantIds.push(otherTenant.id);

    const otherCustomer = await prisma.customer.create({
      data: {
        tenantId: otherTenant.id,
        fullName: 'Paciente Intacto',
        phone: `+58412999${suffix.replace(/\D/g, '').padEnd(4, '0').slice(0, 4)}`,
      },
    });

    await prisma.tenant.update({
      where: { id: demoTenantId },
      data: {
        name: 'Clínica Suciedad Temporal',
        waitlistOfferTtlMinutes: 45,
      },
    });

    await prisma.user.create({
      data: {
        tenantId: demoTenantId,
        email: `extra-${suffix}@clinica-aura.test`,
        fullName: 'Usuario Temporal',
        passwordHash: 'not-used-in-test',
        role: 'ADMIN',
      },
    });

    await prisma.specialist.create({
      data: {
        tenantId: demoTenantId,
        name: 'Dr. Temporal',
        title: 'Prueba',
        colorHex: '#111111',
      },
    });

    await prisma.service.create({
      data: {
        tenantId: demoTenantId,
        name: `Servicio Temporal ${suffix}`,
        durationMinutes: 20,
        bufferMinutes: 5,
        priceCents: 1000,
      },
    });

    await prisma.customer.create({
      data: {
        tenantId: demoTenantId,
        fullName: 'Cliente Temporal',
        phone: '+584990001122',
      },
    });

    await prisma.scheduleTemplate.create({
      data: {
        tenantId: demoTenantId,
        name: `Plantilla Temporal ${suffix}`,
        blocks: [{ dayOfWeek: 1, startLocalTime: '08:00', endLocalTime: '12:00' }],
      },
    });

    await prisma.timeOffBlock.create({
      data: {
        tenantId: demoTenantId,
        startsAt: new Date(Date.now() + 2 * 86_400_000),
        endsAt: new Date(Date.now() + 2 * 86_400_000 + 3_600_000),
        reason: 'Bloqueo temporal',
      },
    });

    const marianaBefore = await prisma.customer.findUniqueOrThrow({
      where: { tenantId_phone: { tenantId: demoTenantId, phone: '+584141120301' } },
    });
    expect(marianaBefore.reliabilityScore).toBe(100);

    await prisma.customer.update({
      where: { id: marianaBefore.id },
      data: { reliabilityScore: 15, noShowCount: 5 },
    });

    const demoReminderAppointmentId = randomUUID();
    const otherReminderAppointmentId = randomUUID();
    createdAppointmentIdsForReminderCleanup.push(
      demoReminderAppointmentId,
      otherReminderAppointmentId,
    );

    const farFutureStart = new Date(Date.now() + 72 * 3_600_000);
    await queues.scheduleAppointmentReminders(
      demoTenantId,
      demoReminderAppointmentId,
      farFutureStart,
    );
    await queues.scheduleAppointmentReminders(
      otherTenant.id,
      otherReminderAppointmentId,
      farFutureStart,
    );

    expect(await queues.getReminderJob(demoReminderAppointmentId, '24h')).toBeDefined();
    expect(await queues.getReminderJob(otherReminderAppointmentId, '24h')).toBeDefined();

    const resetResult = await demoResetService.resetDemoTenant(demoSlug);
    expect(resetResult).not.toBeNull();
    expect(resetResult?.resetPerformed).toBe(true);

    const [
      restoredTenant,
      usersCount,
      specialistsCount,
      servicesCount,
      customersCount,
      scheduleTemplatesCount,
      activeWaitlistCount,
      timeOffBlocksCount,
      restoredMariana,
      preservedOtherTenant,
      preservedOtherCustomer,
    ] = await Promise.all([
      prisma.tenant.findUniqueOrThrow({ where: { id: demoTenantId } }),
      prisma.user.count({ where: { tenantId: demoTenantId } }),
      prisma.specialist.count({ where: { tenantId: demoTenantId } }),
      prisma.service.count({ where: { tenantId: demoTenantId } }),
      prisma.customer.count({ where: { tenantId: demoTenantId } }),
      prisma.scheduleTemplate.count({ where: { tenantId: demoTenantId } }),
      prisma.waitlistEntry.count({ where: { tenantId: demoTenantId, status: 'ACTIVE' } }),
      prisma.timeOffBlock.count({ where: { tenantId: demoTenantId } }),
      prisma.customer.findUniqueOrThrow({
        where: { tenantId_phone: { tenantId: demoTenantId, phone: '+584141120301' } },
      }),
      prisma.tenant.findUnique({ where: { id: otherTenant.id } }),
      prisma.customer.findUnique({ where: { id: otherCustomer.id } }),
    ]);

    expect(restoredTenant.name).toBe('Clínica Aura Dental & Estética');
    expect(restoredTenant.waitlistOfferTtlMinutes).toBe(15);
    expect(usersCount).toBe(2);
    expect(specialistsCount).toBe(3);
    expect(servicesCount).toBe(5);
    expect(customersCount).toBe(12);
    expect(scheduleTemplatesCount).toBe(0);
    expect(activeWaitlistCount).toBe(3);
    expect(timeOffBlocksCount).toBe(1);
    expect(restoredMariana.reliabilityScore).toBe(100);
    expect(restoredMariana.noShowCount).toBe(0);
    expect(resetResult?.appointmentCount).toBeGreaterThan(0);

    expect(await queues.getReminderJob(demoReminderAppointmentId, '24h')).toBeUndefined();
    expect(await queues.getReminderJob(demoReminderAppointmentId, '3h')).toBeUndefined();

    expect(preservedOtherTenant?.name).toBe(`Clinica Aislada ${suffix}`);
    expect(preservedOtherCustomer?.fullName).toBe('Paciente Intacto');
    expect(await queues.getReminderJob(otherReminderAppointmentId, '24h')).toBeDefined();
  });

  it('registers and removes the BullMQ demo reset job scheduler', async () => {
    const slug = `sched-test-${randomUUID().slice(0, 8)}`;

    try {
      await queues.upsertDemoResetSchedule(slug, '0 4 * * *', 'America/Caracas');
      const schedulers = await queues.getDemoResetSchedulers();
      const registered = schedulers.find((item) => item.key === DEMO_RESET_SCHEDULER_ID);

      expect(registered).toBeDefined();
      expect(registered?.pattern).toBe('0 4 * * *');
      expect(registered?.tz).toBe('America/Caracas');
      expect(registered?.template?.data).toEqual({ tenantSlug: slug });
    } finally {
      await queues.removeDemoResetSchedule();
    }

    const afterRemove = await queues.getDemoResetSchedulers();
    expect(afterRemove.find((item) => item.key === DEMO_RESET_SCHEDULER_ID)).toBeUndefined();
  });
});
