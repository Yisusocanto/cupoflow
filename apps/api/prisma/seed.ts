import { PrismaClient, type Service, type Specialist } from '@prisma/client';
import { DateTime } from 'luxon';
import { hashPassword } from '../src/modules/auth/password-hasher';

const prisma = new PrismaClient();

const TENANT_SLUG = 'clinica-aura';
const TIMEZONE = 'America/Bogota';

function getNextBusinessDay(fromZone: string): DateTime {
  let candidate = DateTime.now().setZone(fromZone).plus({ days: 1 }).startOf('day');
  while (candidate.weekday > 5) {
    candidate = candidate.plus({ days: 1 });
  }
  return candidate;
}

async function ensureSpecialist(
  tenantId: string,
  input: { name: string; title: string; colorHex: string },
): Promise<Specialist> {
  const existing = await prisma.specialist.findFirst({
    where: { tenantId, name: input.name },
  });
  if (existing) {
    return prisma.specialist.update({
      where: { id: existing.id },
      data: { title: input.title, colorHex: input.colorHex, isActive: true },
    });
  }
  return prisma.specialist.create({
    data: {
      tenantId,
      name: input.name,
      title: input.title,
      colorHex: input.colorHex,
      isActive: true,
    },
  });
}

async function seed(): Promise<void> {
  const tenant = await prisma.tenant.upsert({
    where: { slug: TENANT_SLUG },
    update: {
      name: 'Clínica Aura Dental & Estética',
      industry: 'clinic',
      timezone: TIMEZONE,
      currency: 'USD',
      slotGranularityMinutes: 15,
      waitlistOfferTtlMinutes: 15,
      lateCancelHours: 6,
      minReliabilityScore: 60,
      isActive: true,
    },
    create: {
      slug: TENANT_SLUG,
      name: 'Clínica Aura Dental & Estética',
      industry: 'clinic',
      timezone: TIMEZONE,
      currency: 'USD',
      slotGranularityMinutes: 15,
      waitlistOfferTtlMinutes: 15,
      lateCancelHours: 6,
      minReliabilityScore: 60,
    },
  });

  const demoPasswordHash = await hashPassword('AuraDemo2026!');

  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'owner@clinica-aura.test' } },
    update: { fullName: 'Dra. Sofía Morales', passwordHash: demoPasswordHash, role: 'OWNER' },
    create: {
      tenantId: tenant.id,
      email: 'owner@clinica-aura.test',
      fullName: 'Dra. Sofía Morales',
      passwordHash: demoPasswordHash,
      role: 'OWNER',
    },
  });

  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'recepcion@clinica-aura.test' } },
    update: { fullName: 'Camila Navarro', passwordHash: demoPasswordHash, role: 'RECEPTIONIST' },
    create: {
      tenantId: tenant.id,
      email: 'recepcion@clinica-aura.test',
      fullName: 'Camila Navarro',
      passwordHash: demoPasswordHash,
      role: 'RECEPTIONIST',
    },
  });

  const sofia = await ensureSpecialist(tenant.id, {
    name: 'Dra. Sofía Morales',
    title: 'Odontología Estética',
    colorHex: '#0F766E',
  });
  const mateo = await ensureSpecialist(tenant.id, {
    name: 'Dr. Mateo Vargas',
    title: 'Ortodoncia Clínica',
    colorHex: '#0369A1',
  });
  const valeria = await ensureSpecialist(tenant.id, {
    name: 'Dra. Valeria Ríos',
    title: 'Armonización Facial',
    colorHex: '#7C3AED',
  });

  const servicesSeed = [
    {
      name: 'Limpieza Dental Profunda',
      description: 'Profilaxis ultrasónica, pulido y revisión preventiva.',
      durationMinutes: 45,
      bufferMinutes: 15,
      priceCents: 6500,
    },
    {
      name: 'Blanqueamiento LED',
      description: 'Sesión clínica de aclaramiento dental asistido por luz fría.',
      durationMinutes: 60,
      bufferMinutes: 15,
      priceCents: 18000,
    },
    {
      name: 'Control de Ortodoncia',
      description: 'Ajuste periódico de aparatología y seguimiento.',
      durationMinutes: 30,
      bufferMinutes: 10,
      priceCents: 5000,
    },
    {
      name: 'Diseño de Sonrisa Valoración',
      description: 'Evaluación fotográfica digital y plan de tratamiento.',
      durationMinutes: 45,
      bufferMinutes: 15,
      priceCents: 9000,
    },
    {
      name: 'Hidratación Facial Clínica',
      description: 'Protocolo dermocosmético de hidratación profunda.',
      durationMinutes: 50,
      bufferMinutes: 15,
      priceCents: 12000,
    },
  ];

  const servicesByName = new Map<string, Service>();
  for (const item of servicesSeed) {
    const saved = await prisma.service.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: item.name } },
      update: {
        description: item.description,
        durationMinutes: item.durationMinutes,
        bufferMinutes: item.bufferMinutes,
        priceCents: item.priceCents,
        currency: 'USD',
        isActive: true,
      },
      create: {
        tenantId: tenant.id,
        name: item.name,
        description: item.description,
        durationMinutes: item.durationMinutes,
        bufferMinutes: item.bufferMinutes,
        priceCents: item.priceCents,
        currency: 'USD',
      },
    });
    servicesByName.set(item.name, saved);
  }

  const limpieza = servicesByName.get('Limpieza Dental Profunda');
  const blanqueamiento = servicesByName.get('Blanqueamiento LED');
  const ortodoncia = servicesByName.get('Control de Ortodoncia');
  const diseno = servicesByName.get('Diseño de Sonrisa Valoración');
  const facial = servicesByName.get('Hidratación Facial Clínica');

  if (!limpieza || !blanqueamiento || !ortodoncia || !diseno || !facial) {
    throw new Error('Failed to seed services');
  }

  const assignments: Array<{
    specialistId: string;
    serviceId: string;
    customDurationMinutes?: number;
  }> = [
    { specialistId: sofia.id, serviceId: limpieza.id, customDurationMinutes: 40 },
    { specialistId: sofia.id, serviceId: blanqueamiento.id },
    { specialistId: sofia.id, serviceId: diseno.id },
    { specialistId: mateo.id, serviceId: limpieza.id },
    { specialistId: mateo.id, serviceId: ortodoncia.id },
    { specialistId: valeria.id, serviceId: diseno.id },
    { specialistId: valeria.id, serviceId: facial.id },
  ];

  for (const link of assignments) {
    await prisma.specialistService.upsert({
      where: {
        specialistId_serviceId: {
          specialistId: link.specialistId,
          serviceId: link.serviceId,
        },
      },
      update: {
        customDurationMinutes: link.customDurationMinutes ?? null,
      },
      create: {
        tenantId: tenant.id,
        specialistId: link.specialistId,
        serviceId: link.serviceId,
        customDurationMinutes: link.customDurationMinutes ?? null,
      },
    });
  }

  const standardWeekBlocks = [
    ...[1, 2, 3, 4, 5].flatMap((dayOfWeek) => [
      { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
      { dayOfWeek, startLocalTime: '14:00', endLocalTime: '18:00' },
    ]),
    { dayOfWeek: 6, startLocalTime: '09:00', endLocalTime: '13:00' },
  ];

  for (const specialist of [sofia, mateo, valeria]) {
    const existingHours = await prisma.workingHour.count({
      where: { tenantId: tenant.id, specialistId: specialist.id },
    });
    if (existingHours === 0) {
      await prisma.workingHour.createMany({
        data: standardWeekBlocks.map((block) => ({
          tenantId: tenant.id,
          specialistId: specialist.id,
          dayOfWeek: block.dayOfWeek,
          startLocalTime: block.startLocalTime,
          endLocalTime: block.endLocalTime,
        })),
      });
    }
  }

  const laura = await prisma.customer.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+573001112233' } },
    update: { fullName: 'Laura Jiménez', email: 'laura.jimenez@example.com' },
    create: {
      tenantId: tenant.id,
      fullName: 'Laura Jiménez',
      phone: '+573001112233',
      email: 'laura.jimenez@example.com',
      reliabilityScore: 100,
      completedCount: 4,
    },
  });

  const andres = await prisma.customer.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+573004445566' } },
    update: { fullName: 'Andrés Salcedo', email: 'andres.salcedo@example.com' },
    create: {
      tenantId: tenant.id,
      fullName: 'Andrés Salcedo',
      phone: '+573004445566',
      email: 'andres.salcedo@example.com',
      reliabilityScore: 45,
      completedCount: 1,
      noShowCount: 2,
    },
  });

  const mariana = await prisma.customer.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+573007778899' } },
    update: { fullName: 'Mariana Torres', email: 'mariana.torres@example.com' },
    create: {
      tenantId: tenant.id,
      fullName: 'Mariana Torres',
      phone: '+573007778899',
      email: 'mariana.torres@example.com',
      reliabilityScore: 95,
      completedCount: 3,
    },
  });

  await prisma.customer.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+573009990011' } },
    update: { fullName: 'Santiago Rojas', email: 'santiago.rojas@example.com' },
    create: {
      tenantId: tenant.id,
      fullName: 'Santiago Rojas',
      phone: '+573009990011',
      email: 'santiago.rojas@example.com',
      reliabilityScore: 100,
    },
  });

  const existingAppointments = await prisma.appointment.count({
    where: { tenantId: tenant.id },
  });

  if (existingAppointments === 0) {
    const nextDay = getNextBusinessDay(TIMEZONE);

    const slot1Start = nextDay.set({ hour: 9, minute: 0 }).toJSDate();
    const slot1End = nextDay.set({ hour: 9, minute: 40 }).toJSDate();
    const slot1Blocked = nextDay.set({ hour: 9, minute: 55 }).toJSDate();

    const slot2Start = nextDay.set({ hour: 10, minute: 30 }).toJSDate();
    const slot2End = nextDay.set({ hour: 11, minute: 30 }).toJSDate();
    const slot2Blocked = nextDay.set({ hour: 11, minute: 45 }).toJSDate();

    const slot3Start = nextDay.set({ hour: 10, minute: 0 }).toJSDate();
    const slot3End = nextDay.set({ hour: 10, minute: 30 }).toJSDate();
    const slot3Blocked = nextDay.set({ hour: 10, minute: 40 }).toJSDate();

    const slot4Start = nextDay.set({ hour: 14, minute: 0 }).toJSDate();
    const slot4End = nextDay.set({ hour: 14, minute: 50 }).toJSDate();
    const slot4Blocked = nextDay.set({ hour: 15, minute: 5 }).toJSDate();

    await prisma.appointment.createMany({
      data: [
        {
          tenantId: tenant.id,
          specialistId: sofia.id,
          serviceId: limpieza.id,
          customerId: laura.id,
          startsAt: slot1Start,
          endsAt: slot1End,
          blockedEndsAt: slot1Blocked,
          status: 'CONFIRMED',
          confirmedAt: new Date(),
          priceCentsSnapshot: limpieza.priceCents,
          currency: 'USD',
        },
        {
          tenantId: tenant.id,
          specialistId: sofia.id,
          serviceId: blanqueamiento.id,
          customerId: andres.id,
          startsAt: slot2Start,
          endsAt: slot2End,
          blockedEndsAt: slot2Blocked,
          status: 'PENDING',
          priceCentsSnapshot: blanqueamiento.priceCents,
          currency: 'USD',
          notes: 'Cliente con historial previo de inasistencias.',
        },
        {
          tenantId: tenant.id,
          specialistId: mateo.id,
          serviceId: ortodoncia.id,
          customerId: mariana.id,
          startsAt: slot3Start,
          endsAt: slot3End,
          blockedEndsAt: slot3Blocked,
          status: 'CONFIRMED',
          confirmedAt: new Date(),
          priceCentsSnapshot: ortodoncia.priceCents,
          currency: 'USD',
        },
        {
          tenantId: tenant.id,
          specialistId: valeria.id,
          serviceId: facial.id,
          customerId: laura.id,
          startsAt: slot4Start,
          endsAt: slot4End,
          blockedEndsAt: slot4Blocked,
          status: 'PENDING',
          priceCentsSnapshot: facial.priceCents,
          currency: 'USD',
        },
      ],
    });
  }

  console.log(`Seed completed for tenant "${tenant.name}" (${tenant.slug})`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
