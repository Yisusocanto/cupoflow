import {
  AppointmentStatus,
  PrismaClient,
  type Customer,
  type Service,
  type Specialist,
} from '@prisma/client';
import { DateTime } from 'luxon';
import { hashPassword } from '../src/modules/auth/password-hasher';

const prisma = new PrismaClient();

const TENANT_SLUG = 'clinica-aura';
const TIMEZONE = 'America/Caracas';
const SEED_TOKEN_PREFIX = 'aura-seed-v2-';

interface SeedSpecialistServiceConfig {
  specialist: Specialist;
  service: Service;
  durationMinutes: number;
  bufferMinutes: number;
}

function getNextBusinessDay(from: DateTime): DateTime {
  let candidate = from.plus({ days: 1 }).startOf('day');
  while (candidate.weekday > 6) {
    candidate = candidate.plus({ days: 1 });
  }
  return candidate;
}

function getPastBusinessDays(todayLocal: DateTime, lookbackDays: number): DateTime[] {
  const days: DateTime[] = [];
  for (let offset = lookbackDays; offset >= 1; offset -= 1) {
    const candidate = todayLocal.minus({ days: offset });
    if (candidate.weekday <= 6) {
      days.push(candidate);
    }
  }
  return days;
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

function slotTimes(day: DateTime, hour: number, minute: number, durationMinutes: number, bufferMinutes: number) {
  const startsAt = day.set({ hour, minute, second: 0, millisecond: 0 });
  const endsAt = startsAt.plus({ minutes: durationMinutes });
  const blockedEndsAt = endsAt.plus({ minutes: bufferMinutes });
  return {
    startsAt: startsAt.toJSDate(),
    endsAt: endsAt.toJSDate(),
    blockedEndsAt: blockedEndsAt.toJSDate(),
  };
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
    colorHex: '#1D5BF5',
  });
  const mateo = await ensureSpecialist(tenant.id, {
    name: 'Dr. Mateo Vargas',
    title: 'Ortodoncia Clínica',
    colorHex: '#0D8A62',
  });
  const valeria = await ensureSpecialist(tenant.id, {
    name: 'Dra. Valeria Ríos',
    title: 'Armonización Facial',
    colorHex: '#E85D1F',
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

  const existingV2Count = await prisma.appointment.count({
    where: {
      tenantId: tenant.id,
      publicToken: { startsWith: SEED_TOKEN_PREFIX },
    },
  });

  if (existingV2Count === 0) {
    await prisma.waitlistOffer.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.waitlistEntry.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.notificationLog.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.appointment.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.timeOffBlock.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.customer.deleteMany({
      where: {
        tenantId: tenant.id,
        phone: { startsWith: '+57' },
      },
    });
  }

  const customersSeed = [
    {
      fullName: 'Mariana Mendoza',
      phone: '+584141120301',
      email: 'mariana.mendoza@ejemplo.ve',
      reliabilityScore: 100,
      completedCount: 6,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'Carlos Eduardo Briceño',
      phone: '+584122450819',
      email: 'carlos.briceno@ejemplo.ve',
      reliabilityScore: 95,
      completedCount: 4,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'Valeria Alejandra Quintero',
      phone: '+584243180412',
      email: 'valeria.quintero@ejemplo.ve',
      reliabilityScore: 100,
      completedCount: 5,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'Gabriel Antonio Rivas',
      phone: '+584164091122',
      email: 'gabriel.rivas@ejemplo.ve',
      reliabilityScore: 45,
      completedCount: 1,
      noShowCount: 2,
      lateCancelCount: 1,
    },
    {
      fullName: 'Daniela Carolina León',
      phone: '+584145820933',
      email: 'daniela.leon@ejemplo.ve',
      reliabilityScore: 90,
      completedCount: 3,
      noShowCount: 0,
      lateCancelCount: 1,
    },
    {
      fullName: 'Luis Alejandro Herrera',
      phone: '+584126740210',
      email: 'luis.herrera@ejemplo.ve',
      reliabilityScore: 55,
      completedCount: 2,
      noShowCount: 1,
      lateCancelCount: 1,
    },
    {
      fullName: 'Camila Valentina Parra',
      phone: '+584247390518',
      email: 'camila.parra@ejemplo.ve',
      reliabilityScore: 100,
      completedCount: 4,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'José Gregorio Salazar',
      phone: '+584168410627',
      email: 'jose.salazar@ejemplo.ve',
      reliabilityScore: 85,
      completedCount: 3,
      noShowCount: 0,
      lateCancelCount: 1,
    },
    {
      fullName: 'Isabella Cristina Suárez',
      phone: '+584149120745',
      email: 'isabella.suarez@ejemplo.ve',
      reliabilityScore: 100,
      completedCount: 5,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'Rafael Enrique Delgado',
      phone: '+584121980354',
      email: 'rafael.delgado@ejemplo.ve',
      reliabilityScore: 80,
      completedCount: 2,
      noShowCount: 0,
      lateCancelCount: 1,
    },
    {
      fullName: 'Sofía Victoria Castellanos',
      phone: '+584242650890',
      email: 'sofia.castellanos@ejemplo.ve',
      reliabilityScore: 100,
      completedCount: 3,
      noShowCount: 0,
      lateCancelCount: 0,
    },
    {
      fullName: 'Miguel Ángel Zambrano',
      phone: '+584143770142',
      email: 'miguel.zambrano@ejemplo.ve',
      reliabilityScore: 95,
      completedCount: 4,
      noShowCount: 0,
      lateCancelCount: 0,
    },
  ];

  const customers: Customer[] = [];
  for (const item of customersSeed) {
    const saved = await prisma.customer.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone: item.phone } },
      update: {
        fullName: item.fullName,
        email: item.email,
      },
      create: {
        tenantId: tenant.id,
        fullName: item.fullName,
        phone: item.phone,
        email: item.email,
        reliabilityScore: item.reliabilityScore,
        completedCount: item.completedCount,
        noShowCount: item.noShowCount,
        lateCancelCount: item.lateCancelCount,
      },
    });
    customers.push(saved);
  }

  const customerAt = (idx: number): Customer => {
    const customer = customers[idx % customers.length];
    if (!customer) {
      throw new Error('Missing seeded customer');
    }
    return customer;
  };

  if (existingV2Count === 0) {
    const todayLocal = DateTime.now().setZone(TIMEZONE).startOf('day');
    const pastBusinessDays = getPastBusinessDays(todayLocal, 29);

    const specialistCatalog: SeedSpecialistServiceConfig[] = [
      { specialist: sofia, service: limpieza, durationMinutes: 40, bufferMinutes: 15 },
      { specialist: sofia, service: blanqueamiento, durationMinutes: 60, bufferMinutes: 15 },
      { specialist: sofia, service: diseno, durationMinutes: 45, bufferMinutes: 15 },
      { specialist: mateo, service: ortodoncia, durationMinutes: 30, bufferMinutes: 10 },
      { specialist: mateo, service: limpieza, durationMinutes: 45, bufferMinutes: 15 },
      { specialist: valeria, service: facial, durationMinutes: 50, bufferMinutes: 15 },
      { specialist: valeria, service: diseno, durationMinutes: 45, bufferMinutes: 15 },
    ];

    const slotAnchors = [
      { hour: 9, minute: 0 },
      { hour: 10, minute: 30 },
      { hour: 14, minute: 0 },
      { hour: 15, minute: 45 },
    ];

    let sequence = 1;
    const nextToken = (tag: string): string => {
      const value = `${SEED_TOKEN_PREFIX}${tag}-${sequence}`;
      sequence += 1;
      return value;
    };

    const trainingDay = pastBusinessDays[Math.max(0, pastBusinessDays.length - 3)];
    if (trainingDay) {
      await prisma.timeOffBlock.create({
        data: {
          tenantId: tenant.id,
          specialistId: null,
          startsAt: trainingDay.set({ hour: 16, minute: 0 }).toJSDate(),
          endsAt: trainingDay.set({ hour: 18, minute: 0 }).toJSDate(),
          reason: 'Jornada de actualización clínica',
        },
      });
    }

    const recoveryOffsets = [2, 5, 8, 11, 14, 17, 20, 23];
    const responseMinutesByIndex = [3, 6, 4, 9, 2, 7, 5, 11];
    const unrecoveredCancelIndices = new Set([3, 9, 15, 21]);
    const noShowIndices = new Set([4, 12, 19]);

    for (let dayIdx = 0; dayIdx < pastBusinessDays.length; dayIdx += 1) {
      const day = pastBusinessDays[dayIdx];
      if (!day) {
        continue;
      }

      const isSaturday = day.weekday === 6;
      const dailyAnchors = isSaturday ? slotAnchors.slice(0, 2) : slotAnchors.slice(0, 3);

      for (let slotIdx = 0; slotIdx < dailyAnchors.length; slotIdx += 1) {
        const anchor = dailyAnchors[slotIdx];
        if (!anchor) {
          continue;
        }
        if (trainingDay && day.hasSame(trainingDay, 'day') && anchor.hour >= 16) {
          continue;
        }

        const config = specialistCatalog[(dayIdx + slotIdx) % specialistCatalog.length];
        if (!config) {
          continue;
        }

        const customer = customerAt(dayIdx * 3 + slotIdx);
        const times = slotTimes(
          day,
          anchor.hour,
          anchor.minute,
          config.durationMinutes,
          config.bufferMinutes,
        );

        let status: AppointmentStatus = 'COMPLETED';
        if (slotIdx === 1 && unrecoveredCancelIndices.has(dayIdx)) {
          status = 'CANCELLED';
        } else if (slotIdx === 0 && noShowIndices.has(dayIdx)) {
          status = 'NO_SHOW';
        }

        await prisma.appointment.create({
          data: {
            tenantId: tenant.id,
            specialistId: config.specialist.id,
            serviceId: config.service.id,
            customerId: customer.id,
            startsAt: times.startsAt,
            endsAt: times.endsAt,
            blockedEndsAt: times.blockedEndsAt,
            status,
            confirmedAt: status === 'COMPLETED' ? day.set({ hour: 8, minute: 0 }).toJSDate() : null,
            cancelledAt: status === 'CANCELLED' ? day.set({ hour: 8, minute: 30 }).toJSDate() : null,
            priceCentsSnapshot: config.service.priceCents,
            currency: 'USD',
            publicToken: nextToken('hist'),
          },
        });
      }

      const recoverySlotPos = recoveryOffsets.indexOf(dayIdx);
      if (recoverySlotPos !== -1 && !isSaturday) {
        const config = specialistCatalog[(recoverySlotPos * 2 + 1) % specialistCatalog.length];
        if (config) {
          const cancelledCustomer = customerAt(recoverySlotPos + 3);
          const winningCustomer = customerAt(recoverySlotPos + 7);
          const times = slotTimes(day, 15, 45, config.durationMinutes, config.bufferMinutes);
          const cancelTime = day.set({ hour: 11, minute: 15 }).toJSDate();
          const offerCreatedAt = day.set({ hour: 11, minute: 16 }).toJSDate();
          const claimMinutes = responseMinutesByIndex[recoverySlotPos] ?? 5;
          const respondedAt = new Date(offerCreatedAt.getTime() + claimMinutes * 60_000);

          const cancelledSource = await prisma.appointment.create({
            data: {
              tenantId: tenant.id,
              specialistId: config.specialist.id,
              serviceId: config.service.id,
              customerId: cancelledCustomer.id,
              startsAt: times.startsAt,
              endsAt: times.endsAt,
              blockedEndsAt: times.blockedEndsAt,
              status: 'CANCELLED',
              cancelledAt: cancelTime,
              priceCentsSnapshot: config.service.priceCents,
              currency: 'USD',
              publicToken: nextToken('rec-src'),
            },
          });

          const recoveredAppointment = await prisma.appointment.create({
            data: {
              tenantId: tenant.id,
              specialistId: config.specialist.id,
              serviceId: config.service.id,
              customerId: winningCustomer.id,
              startsAt: times.startsAt,
              endsAt: times.endsAt,
              blockedEndsAt: times.blockedEndsAt,
              status: 'COMPLETED',
              confirmedAt: respondedAt,
              recoveredFromAppointmentId: cancelledSource.id,
              priceCentsSnapshot: config.service.priceCents,
              currency: 'USD',
              publicToken: nextToken('rec-win'),
              notes: 'Turno recuperado desde lista de espera.',
            },
          });

          const waitlistEntry = await prisma.waitlistEntry.create({
            data: {
              tenantId: tenant.id,
              customerId: winningCustomer.id,
              serviceId: config.service.id,
              preferredSpecialistId: config.specialist.id,
              preferredDate: day.toJSDate(),
              windowStartLocal: '14:00',
              windowEndLocal: '18:00',
              priorityScore: winningCustomer.reliabilityScore,
              status: 'CONVERTED',
            },
          });

          await prisma.waitlistOffer.create({
            data: {
              tenantId: tenant.id,
              waitlistEntryId: waitlistEntry.id,
              holdAppointmentId: recoveredAppointment.id,
              sourceCancelledAppointmentId: cancelledSource.id,
              status: 'ACCEPTED',
              expiresAt: new Date(offerCreatedAt.getTime() + 15 * 60_000),
              createdAt: offerCreatedAt,
              respondedAt,
            },
          });

          if (recoverySlotPos < 3) {
            const staleCustomer = customerAt(recoverySlotPos + 1);
            const expiredHold = await prisma.appointment.create({
              data: {
                tenantId: tenant.id,
                specialistId: config.specialist.id,
                serviceId: config.service.id,
                customerId: staleCustomer.id,
                startsAt: times.startsAt,
                endsAt: times.endsAt,
                blockedEndsAt: times.blockedEndsAt,
                status: 'EXPIRED',
                priceCentsSnapshot: config.service.priceCents,
                currency: 'USD',
                publicToken: nextToken('rec-exp'),
              },
            });

            const missEntry = await prisma.waitlistEntry.create({
              data: {
                tenantId: tenant.id,
                customerId: staleCustomer.id,
                serviceId: config.service.id,
                preferredSpecialistId: null,
                preferredDate: day.toJSDate(),
                windowStartLocal: '14:00',
                windowEndLocal: '18:00',
                priorityScore: staleCustomer.reliabilityScore,
                status: recoverySlotPos === 2 ? 'CANCELLED' : 'EXPIRED',
              },
            });

            const priorCreatedAt = new Date(offerCreatedAt.getTime() - 16 * 60_000);
            await prisma.waitlistOffer.create({
              data: {
                tenantId: tenant.id,
                waitlistEntryId: missEntry.id,
                holdAppointmentId: expiredHold.id,
                sourceCancelledAppointmentId: cancelledSource.id,
                status: recoverySlotPos === 2 ? 'DECLINED' : 'EXPIRED',
                expiresAt: new Date(priorCreatedAt.getTime() + 15 * 60_000),
                createdAt: priorCreatedAt,
                respondedAt:
                  recoverySlotPos === 2
                    ? new Date(priorCreatedAt.getTime() + 4 * 60_000)
                    : null,
              },
            });
          }
        }
      }
    }

    const activeDay = todayLocal.weekday <= 6 ? todayLocal : getNextBusinessDay(todayLocal);
    const nextBusinessDay = getNextBusinessDay(activeDay);

    const upcomingAgenda = [
      {
        day: activeDay,
        specialist: sofia,
        service: limpieza,
        durationMinutes: 40,
        bufferMinutes: 15,
        hour: 9,
        minute: 0,
        customer: customerAt(0),
        status: 'CONFIRMED' as const,
      },
      {
        day: activeDay,
        specialist: sofia,
        service: blanqueamiento,
        durationMinutes: 60,
        bufferMinutes: 15,
        hour: 10,
        minute: 30,
        customer: customerAt(3),
        status: 'PENDING' as const,
        notes: 'Cliente con historial de ausencias tardías.',
      },
      {
        day: activeDay,
        specialist: mateo,
        service: ortodoncia,
        durationMinutes: 30,
        bufferMinutes: 10,
        hour: 10,
        minute: 0,
        customer: customerAt(1),
        status: 'CONFIRMED' as const,
      },
      {
        day: activeDay,
        specialist: valeria,
        service: facial,
        durationMinutes: 50,
        bufferMinutes: 15,
        hour: 11,
        minute: 0,
        customer: customerAt(2),
        status: 'CONFIRMED' as const,
      },
      {
        day: nextBusinessDay,
        specialist: sofia,
        service: diseno,
        durationMinutes: 45,
        bufferMinutes: 15,
        hour: 9,
        minute: 30,
        customer: customerAt(4),
        status: 'CONFIRMED' as const,
      },
      {
        day: nextBusinessDay,
        specialist: mateo,
        service: limpieza,
        durationMinutes: 45,
        bufferMinutes: 15,
        hour: 14,
        minute: 0,
        customer: customerAt(6),
        status: 'PENDING' as const,
      },
      {
        day: nextBusinessDay,
        specialist: valeria,
        service: facial,
        durationMinutes: 50,
        bufferMinutes: 15,
        hour: 15,
        minute: 45,
        customer: customerAt(8),
        status: 'CONFIRMED' as const,
      },
    ];

    for (const item of upcomingAgenda) {
      if (item.day.weekday === 6 && item.hour >= 13) {
        continue;
      }
      const times = slotTimes(
        item.day,
        item.hour,
        item.minute,
        item.durationMinutes,
        item.bufferMinutes,
      );
      await prisma.appointment.create({
        data: {
          tenantId: tenant.id,
          specialistId: item.specialist.id,
          serviceId: item.service.id,
          customerId: item.customer.id,
          startsAt: times.startsAt,
          endsAt: times.endsAt,
          blockedEndsAt: times.blockedEndsAt,
          status: item.status,
          confirmedAt: item.status === 'CONFIRMED' ? new Date() : null,
          priceCentsSnapshot: item.service.priceCents,
          currency: 'USD',
          notes: item.notes ?? null,
          publicToken: nextToken('upcoming'),
        },
      });
    }

    await prisma.waitlistEntry.createMany({
      data: [
        {
          tenantId: tenant.id,
          customerId: customerAt(7).id,
          serviceId: limpieza.id,
          preferredSpecialistId: sofia.id,
          preferredDate: activeDay.toJSDate(),
          windowStartLocal: '09:00',
          windowEndLocal: '13:00',
          priorityScore: customerAt(7).reliabilityScore,
          status: 'ACTIVE',
        },
        {
          tenantId: tenant.id,
          customerId: customerAt(9).id,
          serviceId: blanqueamiento.id,
          preferredSpecialistId: null,
          preferredDate: activeDay.toJSDate(),
          windowStartLocal: '09:00',
          windowEndLocal: '17:00',
          priorityScore: customerAt(9).reliabilityScore,
          status: 'ACTIVE',
        },
        {
          tenantId: tenant.id,
          customerId: customerAt(10).id,
          serviceId: facial.id,
          preferredSpecialistId: valeria.id,
          preferredDate: nextBusinessDay.toJSDate(),
          windowStartLocal: '14:00',
          windowEndLocal: '18:00',
          priorityScore: customerAt(10).reliabilityScore,
          status: 'ACTIVE',
        },
      ],
    });
  }

  const [appointmentCount, activeWaitlistCount, acceptedOffersCount, customerCount] =
    await Promise.all([
      prisma.appointment.count({ where: { tenantId: tenant.id } }),
      prisma.waitlistEntry.count({ where: { tenantId: tenant.id, status: 'ACTIVE' } }),
      prisma.waitlistOffer.count({ where: { tenantId: tenant.id, status: 'ACCEPTED' } }),
      prisma.customer.count({ where: { tenantId: tenant.id } }),
    ]);

  console.log(
    `Seed completed for tenant "${tenant.name}" (${tenant.slug}, ${TIMEZONE}, USD): ` +
      `${appointmentCount} appointments, ${acceptedOffersCount} recovered offers, ` +
      `${activeWaitlistCount} active waitlist entries, ${customerCount} customers`,
  );
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
