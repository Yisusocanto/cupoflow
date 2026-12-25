import type {
  AppointmentStatus,
  Customer,
  Prisma,
  PrismaClient,
  Service,
  Specialist,
} from '@prisma/client';
import type { AppLocale } from '@cupoflow/shared';
import { DateTime } from 'luxon';
import { hashPassword } from '../auth/password-hasher';

export const DEFAULT_DEMO_TENANT_SLUG = 'clinica-aura';
export const DEFAULT_EN_DEMO_TENANT_SLUG = 'aura-dental-clinic';

const DEMO_PASSWORD_PLAIN = 'AuraDemo2026!';

export interface DemoSeedOptions {
  tenantSlug?: string;
  locale?: AppLocale;
  forceReset?: boolean;
  now?: Date;
}

export interface DemoSeedResult {
  tenantId: string;
  tenantSlug: string;
  resetPerformed: boolean;
  appointmentCount: number;
  acceptedOffersCount: number;
  activeWaitlistCount: number;
  customerCount: number;
}

interface SeedSpecialistServiceConfig {
  specialist: Specialist;
  service: Service;
  durationMinutes: number;
  bufferMinutes: number;
}

interface DemoServiceSeed {
  key: 'cleaning' | 'whitening' | 'ortho' | 'smile' | 'facial';
  name: string;
  description: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
}

interface DemoCustomerSeed {
  fullName: string;
  phone: string;
  email: string;
  reliabilityScore: number;
  completedCount: number;
  noShowCount: number;
  lateCancelCount: number;
}

interface DemoLocaleSeedPreset {
  locale: AppLocale;
  tenantName: string;
  timezone: string;
  ownerEmail: string;
  ownerName: string;
  receptionEmail: string;
  receptionName: string;
  specialists: readonly [
    { name: string; title: string; colorHex: string },
    { name: string; title: string; colorHex: string },
    { name: string; title: string; colorHex: string },
  ];
  services: readonly DemoServiceSeed[];
  customers: readonly DemoCustomerSeed[];
  trainingReason: string;
  recoveredNote: string;
  lateCancelNote: string;
}

const DEMO_PRESETS: Record<AppLocale, DemoLocaleSeedPreset> = {
  es: {
    locale: 'es',
    tenantName: 'Clínica Aura Dental & Estética',
    timezone: 'America/Caracas',
    ownerEmail: 'owner@clinica-aura.test',
    ownerName: 'Dra. Sofía Morales',
    receptionEmail: 'recepcion@clinica-aura.test',
    receptionName: 'Camila Navarro',
    specialists: [
      { name: 'Dra. Sofía Morales', title: 'Odontología Estética', colorHex: '#1D5BF5' },
      { name: 'Dr. Mateo Vargas', title: 'Ortodoncia Clínica', colorHex: '#0D8A62' },
      { name: 'Dra. Valeria Ríos', title: 'Armonización Facial', colorHex: '#E85D1F' },
    ],
    services: [
      {
        key: 'cleaning',
        name: 'Limpieza Dental Profunda',
        description: 'Profilaxis ultrasónica, pulido y revisión preventiva.',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 6500,
      },
      {
        key: 'whitening',
        name: 'Blanqueamiento LED',
        description: 'Sesión clínica de aclaramiento dental asistido por luz fría.',
        durationMinutes: 60,
        bufferMinutes: 15,
        priceCents: 18000,
      },
      {
        key: 'ortho',
        name: 'Control de Ortodoncia',
        description: 'Ajuste periódico de aparatología y seguimiento.',
        durationMinutes: 30,
        bufferMinutes: 10,
        priceCents: 5000,
      },
      {
        key: 'smile',
        name: 'Diseño de Sonrisa Valoración',
        description: 'Evaluación fotográfica digital y plan de tratamiento.',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 9000,
      },
      {
        key: 'facial',
        name: 'Hidratación Facial Clínica',
        description: 'Protocolo dermocosmético de hidratación profunda.',
        durationMinutes: 50,
        bufferMinutes: 15,
        priceCents: 12000,
      },
    ],
    customers: [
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
    ],
    trainingReason: 'Jornada de actualización clínica',
    recoveredNote: 'Turno recuperado desde lista de espera.',
    lateCancelNote: 'Cliente con historial de ausencias tardías.',
  },
  en: {
    locale: 'en',
    tenantName: 'Aura Dental & Aesthetics',
    timezone: 'America/New_York',
    ownerEmail: 'owner@aura-dental-clinic.test',
    ownerName: 'Dr. Hannah Mercer',
    receptionEmail: 'reception@aura-dental-clinic.test',
    receptionName: 'Maya Brooks',
    specialists: [
      { name: 'Dr. Hannah Mercer', title: 'Cosmetic Dentistry', colorHex: '#1D5BF5' },
      { name: 'Dr. Ethan Brooks', title: 'Clinical Orthodontics', colorHex: '#0D8A62' },
      { name: 'Dr. Claire Bennett', title: 'Facial Aesthetics', colorHex: '#E85D1F' },
    ],
    services: [
      {
        key: 'cleaning',
        name: 'Deep Dental Cleaning',
        description: 'Ultrasonic prophylaxis, polishing, and preventive exam.',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 11000,
      },
      {
        key: 'whitening',
        name: 'LED Teeth Whitening',
        description: 'In-clinic cold-light whitening session for immediate brightness.',
        durationMinutes: 60,
        bufferMinutes: 15,
        priceCents: 24000,
      },
      {
        key: 'ortho',
        name: 'Orthodontics Check-up',
        description: 'Routine aligner or bracket adjustment and progress review.',
        durationMinutes: 30,
        bufferMinutes: 10,
        priceCents: 7500,
      },
      {
        key: 'smile',
        name: 'Smile Design Consultation',
        description: 'Digital photo assessment and tailored treatment plan.',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 12000,
      },
      {
        key: 'facial',
        name: 'Clinical Facial Hydration',
        description: 'Medical-grade deep hydration and skin barrier recovery protocol.',
        durationMinutes: 50,
        bufferMinutes: 15,
        priceCents: 16000,
      },
    ],
    customers: [
      {
        fullName: 'Olivia Carter',
        phone: '+12125550101',
        email: 'olivia.carter@example.test',
        reliabilityScore: 100,
        completedCount: 6,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Liam Anderson',
        phone: '+12125550102',
        email: 'liam.anderson@example.test',
        reliabilityScore: 95,
        completedCount: 4,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Emma Hayes',
        phone: '+12125550103',
        email: 'emma.hayes@example.test',
        reliabilityScore: 100,
        completedCount: 5,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Noah Mitchell',
        phone: '+12125550104',
        email: 'noah.mitchell@example.test',
        reliabilityScore: 45,
        completedCount: 1,
        noShowCount: 2,
        lateCancelCount: 1,
      },
      {
        fullName: 'Sophia Turner',
        phone: '+12125550105',
        email: 'sophia.turner@example.test',
        reliabilityScore: 90,
        completedCount: 3,
        noShowCount: 0,
        lateCancelCount: 1,
      },
      {
        fullName: 'Lucas Parker',
        phone: '+12125550106',
        email: 'lucas.parker@example.test',
        reliabilityScore: 55,
        completedCount: 2,
        noShowCount: 1,
        lateCancelCount: 1,
      },
      {
        fullName: 'Ava Reynolds',
        phone: '+12125550107',
        email: 'ava.reynolds@example.test',
        reliabilityScore: 100,
        completedCount: 4,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Benjamin Foster',
        phone: '+12125550108',
        email: 'benjamin.foster@example.test',
        reliabilityScore: 85,
        completedCount: 3,
        noShowCount: 0,
        lateCancelCount: 1,
      },
      {
        fullName: 'Chloe Morgan',
        phone: '+12125550109',
        email: 'chloe.morgan@example.test',
        reliabilityScore: 100,
        completedCount: 5,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Henry Cooper',
        phone: '+12125550110',
        email: 'henry.cooper@example.test',
        reliabilityScore: 80,
        completedCount: 2,
        noShowCount: 0,
        lateCancelCount: 1,
      },
      {
        fullName: 'Grace Sullivan',
        phone: '+12125550111',
        email: 'grace.sullivan@example.test',
        reliabilityScore: 100,
        completedCount: 3,
        noShowCount: 0,
        lateCancelCount: 0,
      },
      {
        fullName: 'Daniel Reed',
        phone: '+12125550112',
        email: 'daniel.reed@example.test',
        reliabilityScore: 95,
        completedCount: 4,
        noShowCount: 0,
        lateCancelCount: 0,
      },
    ],
    trainingReason: 'Clinical continuing education session',
    recoveredNote: 'Slot recovered automatically from the waitlist.',
    lateCancelNote: 'Client has a history of late cancellations.',
  },
};

const STANDARD_WEEK_BLOCKS = [
  ...[1, 2, 3, 4, 5].flatMap((dayOfWeek) => [
    { dayOfWeek, startLocalTime: '09:00', endLocalTime: '13:00' },
    { dayOfWeek, startLocalTime: '14:00', endLocalTime: '18:00' },
  ]),
  { dayOfWeek: 6, startLocalTime: '09:00', endLocalTime: '13:00' },
] as const;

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

function slotTimes(
  day: DateTime,
  hour: number,
  minute: number,
  durationMinutes: number,
  bufferMinutes: number,
) {
  const startsAt = day.set({ hour, minute, second: 0, millisecond: 0 });
  const endsAt = startsAt.plus({ minutes: durationMinutes });
  const blockedEndsAt = endsAt.plus({ minutes: bufferMinutes });
  return {
    startsAt: startsAt.toJSDate(),
    endsAt: endsAt.toJSDate(),
    blockedEndsAt: blockedEndsAt.toJSDate(),
  };
}

async function ensureCanonicalUsers(
  tx: Prisma.TransactionClient,
  tenantId: string,
  preset: DemoLocaleSeedPreset,
  demoPasswordHash: string,
): Promise<void> {
  await tx.user.upsert({
    where: { tenantId_email: { tenantId, email: preset.ownerEmail } },
    update: {
      fullName: preset.ownerName,
      passwordHash: demoPasswordHash,
      role: 'OWNER',
      isActive: true,
    },
    create: {
      tenantId,
      email: preset.ownerEmail,
      fullName: preset.ownerName,
      passwordHash: demoPasswordHash,
      role: 'OWNER',
      isActive: true,
    },
  });

  await tx.user.upsert({
    where: { tenantId_email: { tenantId, email: preset.receptionEmail } },
    update: {
      fullName: preset.receptionName,
      passwordHash: demoPasswordHash,
      role: 'RECEPTIONIST',
      isActive: true,
    },
    create: {
      tenantId,
      email: preset.receptionEmail,
      fullName: preset.receptionName,
      passwordHash: demoPasswordHash,
      role: 'RECEPTIONIST',
      isActive: true,
    },
  });
}

async function wipeTenantData(
  tx: Prisma.TransactionClient,
  tenantId: string,
  preset: DemoLocaleSeedPreset,
): Promise<void> {
  await tx.waitlistOffer.deleteMany({ where: { tenantId } });
  await tx.waitlistEntry.deleteMany({ where: { tenantId } });
  await tx.notificationLog.deleteMany({ where: { tenantId } });
  await tx.appointment.updateMany({
    where: { tenantId, recoveredFromAppointmentId: { not: null } },
    data: { recoveredFromAppointmentId: null },
  });
  await tx.appointment.deleteMany({ where: { tenantId } });
  await tx.timeOffBlock.deleteMany({ where: { tenantId } });
  await tx.scheduleTemplate.deleteMany({ where: { tenantId } });
  await tx.workingHour.deleteMany({ where: { tenantId } });
  await tx.specialistService.deleteMany({ where: { tenantId } });
  await tx.customer.deleteMany({ where: { tenantId } });
  await tx.service.deleteMany({ where: { tenantId } });
  await tx.specialist.deleteMany({ where: { tenantId } });
  await tx.refreshToken.deleteMany({ where: { tenantId } });
  await tx.user.deleteMany({
    where: {
      tenantId,
      email: { notIn: [preset.ownerEmail, preset.receptionEmail] },
    },
  });
}

async function collectSummaryCounts(
  tx: Prisma.TransactionClient,
  tenantId: string,
  tenantSlug: string,
  resetPerformed: boolean,
): Promise<DemoSeedResult> {
  const [appointmentCount, activeWaitlistCount, acceptedOffersCount, customerCount] =
    await Promise.all([
      tx.appointment.count({ where: { tenantId } }),
      tx.waitlistEntry.count({ where: { tenantId, status: 'ACTIVE' } }),
      tx.waitlistOffer.count({ where: { tenantId, status: 'ACCEPTED' } }),
      tx.customer.count({ where: { tenantId } }),
    ]);

  return {
    tenantId,
    tenantSlug,
    resetPerformed,
    appointmentCount,
    acceptedOffersCount,
    activeWaitlistCount,
    customerCount,
  };
}

function resolveDemoLocale(tenantSlug: string, explicitLocale?: AppLocale): AppLocale {
  if (explicitLocale) {
    return explicitLocale;
  }
  return tenantSlug === DEFAULT_EN_DEMO_TENANT_SLUG ? 'en' : 'es';
}

/**
 * Seeds or atomically resets a demo tenant in a single PostgreSQL transaction.
 * Only records scoped to the resolved tenantId are deleted or recreated.
 */
export async function seedDemoTenant(
  prisma: PrismaClient,
  options: DemoSeedOptions = {},
): Promise<DemoSeedResult> {
  const tenantSlug = options.tenantSlug?.trim() || DEFAULT_DEMO_TENANT_SLUG;
  const locale = resolveDemoLocale(tenantSlug, options.locale);
  const preset = DEMO_PRESETS[locale];
  const forceReset = options.forceReset ?? false;
  const now = options.now ?? new Date();
  const seedTokenPrefix =
    tenantSlug === DEFAULT_DEMO_TENANT_SLUG ? 'aura-seed-v2-' : `${tenantSlug}-seed-v2-`;

  const demoPasswordHash = await hashPassword(DEMO_PASSWORD_PLAIN);

  return prisma.$transaction(
    async (tx) => {
      const tenant = await tx.tenant.upsert({
        where: { slug: tenantSlug },
        update: {
          name: preset.tenantName,
          industry: 'clinic',
          timezone: preset.timezone,
          currency: 'USD',
          locale: preset.locale,
          slotGranularityMinutes: 15,
          waitlistOfferTtlMinutes: 15,
          lateCancelHours: 6,
          minReliabilityScore: 60,
          isActive: true,
        },
        create: {
          slug: tenantSlug,
          name: preset.tenantName,
          industry: 'clinic',
          timezone: preset.timezone,
          currency: 'USD',
          locale: preset.locale,
          slotGranularityMinutes: 15,
          waitlistOfferTtlMinutes: 15,
          lateCancelHours: 6,
          minReliabilityScore: 60,
          isActive: true,
        },
      });

      if (!forceReset) {
        const existingSeedCount = await tx.appointment.count({
          where: {
            tenantId: tenant.id,
            publicToken: { startsWith: seedTokenPrefix },
          },
        });
        if (existingSeedCount > 0) {
          await ensureCanonicalUsers(tx, tenant.id, preset, demoPasswordHash);
          return collectSummaryCounts(tx, tenant.id, tenant.slug, false);
        }
      }

      await wipeTenantData(tx, tenant.id, preset);
      await ensureCanonicalUsers(tx, tenant.id, preset, demoPasswordHash);

      const [sp0, sp1, sp2] = preset.specialists;
      const primary = await tx.specialist.create({
        data: { tenantId: tenant.id, name: sp0.name, title: sp0.title, colorHex: sp0.colorHex, isActive: true },
      });
      const secondary = await tx.specialist.create({
        data: { tenantId: tenant.id, name: sp1.name, title: sp1.title, colorHex: sp1.colorHex, isActive: true },
      });
      const tertiary = await tx.specialist.create({
        data: { tenantId: tenant.id, name: sp2.name, title: sp2.title, colorHex: sp2.colorHex, isActive: true },
      });

      const servicesByKey = new Map<DemoServiceSeed['key'], Service>();
      for (const item of preset.services) {
        const saved = await tx.service.create({
          data: {
            tenantId: tenant.id,
            name: item.name,
            description: item.description,
            durationMinutes: item.durationMinutes,
            bufferMinutes: item.bufferMinutes,
            priceCents: item.priceCents,
            currency: 'USD',
            isActive: true,
          },
        });
        servicesByKey.set(item.key, saved);
      }

      const cleaning = servicesByKey.get('cleaning');
      const whitening = servicesByKey.get('whitening');
      const ortho = servicesByKey.get('ortho');
      const smile = servicesByKey.get('smile');
      const facial = servicesByKey.get('facial');

      if (!cleaning || !whitening || !ortho || !smile || !facial) {
        throw new Error('Failed to seed demo services');
      }

      await tx.specialistService.createMany({
        data: [
          {
            tenantId: tenant.id,
            specialistId: primary.id,
            serviceId: cleaning.id,
            customDurationMinutes: 40,
          },
          { tenantId: tenant.id, specialistId: primary.id, serviceId: whitening.id },
          { tenantId: tenant.id, specialistId: primary.id, serviceId: smile.id },
          { tenantId: tenant.id, specialistId: secondary.id, serviceId: cleaning.id },
          { tenantId: tenant.id, specialistId: secondary.id, serviceId: ortho.id },
          { tenantId: tenant.id, specialistId: tertiary.id, serviceId: smile.id },
          { tenantId: tenant.id, specialistId: tertiary.id, serviceId: facial.id },
        ],
      });

      await tx.workingHour.createMany({
        data: [primary, secondary, tertiary].flatMap((specialist) =>
          STANDARD_WEEK_BLOCKS.map((block) => ({
            tenantId: tenant.id,
            specialistId: specialist.id,
            dayOfWeek: block.dayOfWeek,
            startLocalTime: block.startLocalTime,
            endLocalTime: block.endLocalTime,
          })),
        ),
      });

      const customers: Customer[] = [];
      for (const item of preset.customers) {
        const saved = await tx.customer.create({
          data: {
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

      const todayLocal = DateTime.fromJSDate(now).setZone(preset.timezone).startOf('day');
      const pastBusinessDays = getPastBusinessDays(todayLocal, 29);

      const specialistCatalog: SeedSpecialistServiceConfig[] = [
        { specialist: primary, service: cleaning, durationMinutes: 40, bufferMinutes: 15 },
        { specialist: primary, service: whitening, durationMinutes: 60, bufferMinutes: 15 },
        { specialist: primary, service: smile, durationMinutes: 45, bufferMinutes: 15 },
        { specialist: secondary, service: ortho, durationMinutes: 30, bufferMinutes: 10 },
        { specialist: secondary, service: cleaning, durationMinutes: 45, bufferMinutes: 15 },
        { specialist: tertiary, service: facial, durationMinutes: 50, bufferMinutes: 15 },
        { specialist: tertiary, service: smile, durationMinutes: 45, bufferMinutes: 15 },
      ];

      const slotAnchors = [
        { hour: 9, minute: 0 },
        { hour: 10, minute: 30 },
        { hour: 14, minute: 0 },
        { hour: 15, minute: 45 },
      ];

      let sequence = 1;
      const nextToken = (tag: string): string => {
        const value = `${seedTokenPrefix}${tag}-${sequence}`;
        sequence += 1;
        return value;
      };

      const trainingDay = pastBusinessDays[Math.max(0, pastBusinessDays.length - 3)];
      if (trainingDay) {
        await tx.timeOffBlock.create({
          data: {
            tenantId: tenant.id,
            specialistId: null,
            startsAt: trainingDay.set({ hour: 16, minute: 0 }).toJSDate(),
            endsAt: trainingDay.set({ hour: 18, minute: 0 }).toJSDate(),
            reason: preset.trainingReason,
          },
        });
      }

      const recoveryOffsets = [2, 5, 8, 11, 14, 17, 20, 23];
      const responseMinutesByIndex = [3, 6, 4, 9, 2, 7, 5, 11];
      const unrecoveredCancelIndices = new Set([3, 9, 15, 21]);
      const noShowIndices = new Set([4, 12, 19]);

      const historicalAppointments: Prisma.AppointmentCreateManyInput[] = [];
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

          historicalAppointments.push({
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
          });
        }
      }

      if (historicalAppointments.length > 0) {
        await tx.appointment.createMany({ data: historicalAppointments });
      }

      for (let dayIdx = 0; dayIdx < pastBusinessDays.length; dayIdx += 1) {
        const day = pastBusinessDays[dayIdx];
        if (!day || day.weekday === 6) {
          continue;
        }

        const recoverySlotPos = recoveryOffsets.indexOf(dayIdx);
        if (recoverySlotPos === -1) {
          continue;
        }

        const config = specialistCatalog[(recoverySlotPos * 2 + 1) % specialistCatalog.length];
        if (!config) {
          continue;
        }

        const cancelledCustomer = customerAt(recoverySlotPos + 3);
        const winningCustomer = customerAt(recoverySlotPos + 7);
        const times = slotTimes(day, 15, 45, config.durationMinutes, config.bufferMinutes);
        const cancelTime = day.set({ hour: 11, minute: 15 }).toJSDate();
        const offerCreatedAt = day.set({ hour: 11, minute: 16 }).toJSDate();
        const claimMinutes = responseMinutesByIndex[recoverySlotPos] ?? 5;
        const respondedAt = new Date(offerCreatedAt.getTime() + claimMinutes * 60_000);

        const cancelledSource = await tx.appointment.create({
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

        const recoveredAppointment = await tx.appointment.create({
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
            notes: preset.recoveredNote,
          },
        });

        const waitlistEntry = await tx.waitlistEntry.create({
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

        await tx.waitlistOffer.create({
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
          const expiredHold = await tx.appointment.create({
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

          const missEntry = await tx.waitlistEntry.create({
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
          await tx.waitlistOffer.create({
            data: {
              tenantId: tenant.id,
              waitlistEntryId: missEntry.id,
              holdAppointmentId: expiredHold.id,
              sourceCancelledAppointmentId: cancelledSource.id,
              status: recoverySlotPos === 2 ? 'DECLINED' : 'EXPIRED',
              expiresAt: new Date(priorCreatedAt.getTime() + 15 * 60_000),
              createdAt: priorCreatedAt,
              respondedAt:
                recoverySlotPos === 2 ? new Date(priorCreatedAt.getTime() + 4 * 60_000) : null,
            },
          });
        }
      }

      const activeDay = todayLocal.weekday <= 6 ? todayLocal : getNextBusinessDay(todayLocal);
      const nextBusinessDay = getNextBusinessDay(activeDay);

      const upcomingAgenda = [
        {
          day: activeDay,
          specialist: primary,
          service: cleaning,
          durationMinutes: 40,
          bufferMinutes: 15,
          hour: 9,
          minute: 0,
          customer: customerAt(0),
          status: 'CONFIRMED' as const,
        },
        {
          day: activeDay,
          specialist: primary,
          service: whitening,
          durationMinutes: 60,
          bufferMinutes: 15,
          hour: 10,
          minute: 30,
          customer: customerAt(3),
          status: 'PENDING' as const,
          notes: preset.lateCancelNote,
        },
        {
          day: activeDay,
          specialist: secondary,
          service: ortho,
          durationMinutes: 30,
          bufferMinutes: 10,
          hour: 10,
          minute: 0,
          customer: customerAt(1),
          status: 'CONFIRMED' as const,
        },
        {
          day: activeDay,
          specialist: tertiary,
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
          specialist: primary,
          service: smile,
          durationMinutes: 45,
          bufferMinutes: 15,
          hour: 9,
          minute: 30,
          customer: customerAt(4),
          status: 'CONFIRMED' as const,
        },
        {
          day: nextBusinessDay,
          specialist: secondary,
          service: cleaning,
          durationMinutes: 45,
          bufferMinutes: 15,
          hour: 14,
          minute: 0,
          customer: customerAt(6),
          status: 'PENDING' as const,
        },
        {
          day: nextBusinessDay,
          specialist: tertiary,
          service: facial,
          durationMinutes: 50,
          bufferMinutes: 15,
          hour: 15,
          minute: 45,
          customer: customerAt(8),
          status: 'CONFIRMED' as const,
        },
      ];

      const upcomingRows: Prisma.AppointmentCreateManyInput[] = [];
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
        upcomingRows.push({
          tenantId: tenant.id,
          specialistId: item.specialist.id,
          serviceId: item.service.id,
          customerId: item.customer.id,
          startsAt: times.startsAt,
          endsAt: times.endsAt,
          blockedEndsAt: times.blockedEndsAt,
          status: item.status,
          confirmedAt: item.status === 'CONFIRMED' ? now : null,
          priceCentsSnapshot: item.service.priceCents,
          currency: 'USD',
          notes: item.notes ?? null,
          publicToken: nextToken('upcoming'),
        });
      }

      if (upcomingRows.length > 0) {
        await tx.appointment.createMany({ data: upcomingRows });
      }

      await tx.waitlistEntry.createMany({
        data: [
          {
            tenantId: tenant.id,
            customerId: customerAt(7).id,
            serviceId: cleaning.id,
            preferredSpecialistId: primary.id,
            preferredDate: activeDay.toJSDate(),
            windowStartLocal: '09:00',
            windowEndLocal: '13:00',
            priorityScore: customerAt(7).reliabilityScore,
            status: 'ACTIVE',
          },
          {
            tenantId: tenant.id,
            customerId: customerAt(9).id,
            serviceId: whitening.id,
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
            preferredSpecialistId: tertiary.id,
            preferredDate: nextBusinessDay.toJSDate(),
            windowStartLocal: '14:00',
            windowEndLocal: '18:00',
            priorityScore: customerAt(10).reliabilityScore,
            status: 'ACTIVE',
          },
        ],
      });

      return collectSummaryCounts(tx, tenant.id, tenant.slug, true);
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}

export async function seedAllDemoTenants(
  prisma: PrismaClient,
  options: { esSlug?: string; enSlug?: string; forceReset?: boolean; now?: Date } = {},
): Promise<DemoSeedResult[]> {
  const esResult = await seedDemoTenant(prisma, {
    tenantSlug: options.esSlug?.trim() || DEFAULT_DEMO_TENANT_SLUG,
    locale: 'es',
    forceReset: options.forceReset,
    now: options.now,
  });
  const enResult = await seedDemoTenant(prisma, {
    tenantSlug: options.enSlug?.trim() || DEFAULT_EN_DEMO_TENANT_SLUG,
    locale: 'en',
    forceReset: options.forceReset,
    now: options.now,
  });
  return [esResult, enResult];
}
