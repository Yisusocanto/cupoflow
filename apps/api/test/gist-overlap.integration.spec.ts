import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { isExclusionViolationError } from '../src/common/filters/prisma-exception.filter';

describe('PostgreSQL GiST overlap constraint (integration)', () => {
  const prisma = new PrismaClient();
  const createdTenantIds: string[] = [];

  async function seedTenantFixture() {
    const suffix = randomUUID().slice(0, 8);
    const tenant = await prisma.tenant.create({
      data: {
        name: `Clinic ${suffix}`,
        slug: `clinic-${suffix}`,
      },
    });
    createdTenantIds.push(tenant.id);

    const specialist = await prisma.specialist.create({
      data: {
        tenantId: tenant.id,
        name: 'Dra. Sofia',
      },
    });

    const service = await prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: `Limpieza ${suffix}`,
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 6000,
      },
    });

    const customer = await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        fullName: 'Ana Perez',
        phone: `+57300${suffix}`,
      },
    });

    return { tenant, specialist, service, customer };
  }

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('rejects partially overlapping active appointments with 23P01', async () => {
    const { tenant, specialist, service, customer } = await seedTenantFixture();

    await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-15T15:00:00.000Z'),
        endsAt: new Date('2026-12-15T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-15T16:00:00.000Z'),
        status: 'CONFIRMED',
        priceCentsSnapshot: 6000,
      },
    });

    let caughtError: unknown;
    try {
      await prisma.appointment.create({
        data: {
          tenantId: tenant.id,
          specialistId: specialist.id,
          serviceId: service.id,
          customerId: customer.id,
          startsAt: new Date('2026-12-15T15:30:00.000Z'),
          endsAt: new Date('2026-12-15T16:15:00.000Z'),
          blockedEndsAt: new Date('2026-12-15T16:30:00.000Z'),
          status: 'PENDING',
          priceCentsSnapshot: 6000,
        },
      });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeDefined();
    expect(isExclusionViolationError(caughtError)).toBe(true);
  });

  it('allows back-to-back appointments using half-open [) bounds', async () => {
    const { tenant, specialist, service, customer } = await seedTenantFixture();

    await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-16T14:00:00.000Z'),
        endsAt: new Date('2026-12-16T14:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-16T15:00:00.000Z'),
        status: 'CONFIRMED',
        priceCentsSnapshot: 6000,
      },
    });

    const nextAppointment = await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-16T15:00:00.000Z'),
        endsAt: new Date('2026-12-16T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-16T16:00:00.000Z'),
        status: 'PENDING',
        priceCentsSnapshot: 6000,
      },
    });

    expect(nextAppointment.id).toBeDefined();
  });

  it('releases the slot immediately when an appointment is cancelled', async () => {
    const { tenant, specialist, service, customer } = await seedTenantFixture();

    const initial = await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-17T15:00:00.000Z'),
        endsAt: new Date('2026-12-17T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-17T16:00:00.000Z'),
        status: 'CONFIRMED',
        priceCentsSnapshot: 6000,
      },
    });

    await prisma.appointment.update({
      where: { id: initial.id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    const replacement = await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-17T15:00:00.000Z'),
        endsAt: new Date('2026-12-17T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-17T16:00:00.000Z'),
        status: 'PENDING',
        priceCentsSnapshot: 6000,
      },
    });

    expect(replacement.id).not.toBe(initial.id);
  });

  it('blocks public bookings while a HOLD appointment is active', async () => {
    const { tenant, specialist, service, customer } = await seedTenantFixture();

    await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        specialistId: specialist.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt: new Date('2026-12-18T15:00:00.000Z'),
        endsAt: new Date('2026-12-18T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-18T16:00:00.000Z'),
        status: 'HOLD',
        holdExpiresAt: new Date('2026-12-18T14:15:00.000Z'),
        priceCentsSnapshot: 6000,
      },
    });

    let caughtError: unknown;
    try {
      await prisma.appointment.create({
        data: {
          tenantId: tenant.id,
          specialistId: specialist.id,
          serviceId: service.id,
          customerId: customer.id,
          startsAt: new Date('2026-12-18T15:00:00.000Z'),
          endsAt: new Date('2026-12-18T15:45:00.000Z'),
          blockedEndsAt: new Date('2026-12-18T16:00:00.000Z'),
          status: 'PENDING',
          priceCentsSnapshot: 6000,
        },
      });
    } catch (error) {
      caughtError = error;
    }

    expect(isExclusionViolationError(caughtError)).toBe(true);
  });

  it('allows concurrent bookings at the same timestamp across different tenants', async () => {
    const fixtureA = await seedTenantFixture();
    const fixtureB = await seedTenantFixture();

    const apptA = await prisma.appointment.create({
      data: {
        tenantId: fixtureA.tenant.id,
        specialistId: fixtureA.specialist.id,
        serviceId: fixtureA.service.id,
        customerId: fixtureA.customer.id,
        startsAt: new Date('2026-12-19T15:00:00.000Z'),
        endsAt: new Date('2026-12-19T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-19T16:00:00.000Z'),
        status: 'CONFIRMED',
        priceCentsSnapshot: 6000,
      },
    });

    const apptB = await prisma.appointment.create({
      data: {
        tenantId: fixtureB.tenant.id,
        specialistId: fixtureB.specialist.id,
        serviceId: fixtureB.service.id,
        customerId: fixtureB.customer.id,
        startsAt: new Date('2026-12-19T15:00:00.000Z'),
        endsAt: new Date('2026-12-19T15:45:00.000Z'),
        blockedEndsAt: new Date('2026-12-19T16:00:00.000Z'),
        status: 'CONFIRMED',
        priceCentsSnapshot: 6000,
      },
    });

    expect(apptA.id).toBeDefined();
    expect(apptB.id).toBeDefined();
  });
});
