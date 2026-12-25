import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  resolveAppLocale,
  type AvailabilityQueryInput,
  type AvailabilityResponse,
  type CreatePublicBookingInput,
  type CreateWaitlistEntryInput,
  type PublicAppointmentView,
  type PublicCustomerInput,
  type PublicTenantProfile,
  type WaitlistEntryResponse,
} from '@cupoflow/shared';
import type { EnvConfig } from '../../config/env.schema';
import { buildTelegramConnectUrl } from '../../infrastructure/notifications/telegram-link-token';
import { DemoPolicyService } from '../../infrastructure/database/demo-policy.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AppointmentsService } from '../appointments/application/appointments.service';
import { AvailabilityService } from '../availability/application/availability.service';

@Injectable()
export class PublicBookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly demoPolicy: DemoPolicyService,
    private readonly availabilityService: AvailabilityService,
    private readonly appointmentsService: AppointmentsService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async getTenantProfile(slug: string): Promise<PublicTenantProfile> {
    const tenant = await this.findActiveTenantBySlug(slug);

    const [services, specialists] = await Promise.all([
      this.prisma.service.findMany({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.specialist.findMany({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { name: 'asc' },
        include: {
          specialistServices: {
            where: { service: { isActive: true } },
            include: { service: true },
          },
        },
      }),
    ]);

    return {
      tenant: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        industry: tenant.industry,
        timezone: tenant.timezone,
        currency: tenant.currency,
        locale: resolveAppLocale(tenant.locale),
        slotGranularityMinutes: tenant.slotGranularityMinutes,
        lateCancelHours: tenant.lateCancelHours,
      },
      services: services.map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        bufferMinutes: service.bufferMinutes,
        priceCents: service.priceCents,
        currency: service.currency,
      })),
      specialists: specialists.map((specialist) => ({
        id: specialist.id,
        name: specialist.name,
        title: specialist.title,
        colorHex: specialist.colorHex,
        services: specialist.specialistServices.map((assignment) => ({
          serviceId: assignment.serviceId,
          durationMinutes: assignment.customDurationMinutes ?? assignment.service.durationMinutes,
          bufferMinutes: assignment.customBufferMinutes ?? assignment.service.bufferMinutes,
          priceCents: assignment.customPriceCents ?? assignment.service.priceCents,
        })),
      })),
    };
  }

  async getAvailability(slug: string, query: AvailabilityQueryInput): Promise<AvailabilityResponse> {
    const tenant = await this.findActiveTenantBySlug(slug);
    return this.availabilityService.getAvailability(tenant.id, query, {
      minStartUtcMs: Date.now(),
    });
  }

  async createBooking(
    slug: string,
    input: CreatePublicBookingInput,
  ): Promise<PublicAppointmentView> {
    const tenant = await this.findActiveTenantBySlug(slug);
    const customer = await this.upsertCustomerByPhone(tenant.id, input.customer);

    const created = await this.appointmentsService.create(tenant.id, {
      specialistId: input.specialistId,
      serviceId: input.serviceId,
      customerId: customer.id,
      startsAt: input.startsAt,
      notes: input.notes,
    });

    return this.getAppointmentByToken(created.publicToken);
  }

  async joinWaitlist(
    slug: string,
    input: CreateWaitlistEntryInput,
  ): Promise<WaitlistEntryResponse> {
    const tenant = await this.findActiveTenantBySlug(slug);
    const service = await this.prisma.service.findFirst({
      where: { id: input.serviceId, tenantId: tenant.id, isActive: true },
    });
    if (!service) {
      throw new NotFoundException('Active service not found');
    }

    let preferredSpecialistName: string | null = null;
    if (input.preferredSpecialistId) {
      const assignment = await this.prisma.specialistService.findFirst({
        where: {
          tenantId: tenant.id,
          specialistId: input.preferredSpecialistId,
          serviceId: service.id,
          specialist: { isActive: true },
        },
        include: { specialist: { select: { name: true } } },
      });
      if (!assignment) {
        throw new NotFoundException('Preferred specialist is not available for this service');
      }
      preferredSpecialistName = assignment.specialist.name;
    }

    const customer = await this.upsertCustomerByPhone(tenant.id, input.customer);
    const preferredDate = new Date(`${input.preferredDate}T00:00:00.000Z`);

    const duplicate = await this.prisma.waitlistEntry.findFirst({
      where: {
        tenantId: tenant.id,
        customerId: customer.id,
        serviceId: service.id,
        preferredDate,
        status: 'ACTIVE',
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException(
        'Customer already has an active waitlist entry for this service and date',
      );
    }

    const entry = await this.prisma.waitlistEntry.create({
      data: {
        tenantId: tenant.id,
        customerId: customer.id,
        serviceId: service.id,
        preferredSpecialistId: input.preferredSpecialistId ?? null,
        preferredDate,
        windowStartLocal: input.windowStartLocal,
        windowEndLocal: input.windowEndLocal,
        priorityScore: customer.reliabilityScore,
        status: 'ACTIVE',
      },
    });

    return {
      id: entry.id,
      status: entry.status,
      preferredDate: input.preferredDate,
      windowStartLocal: entry.windowStartLocal,
      windowEndLocal: entry.windowEndLocal,
      priorityScore: entry.priorityScore,
      serviceName: service.name,
      preferredSpecialistName,
      telegramConnectUrl: customer.telegramChatId
        ? null
        : this.buildCustomerTelegramUrl(customer.id, tenant.slug),
    };
  }

  async getAppointmentByToken(token: string): Promise<PublicAppointmentView> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { publicToken: token },
      include: {
        tenant: true,
        service: true,
        specialist: true,
        customer: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return {
      id: appointment.id,
      publicToken: appointment.publicToken,
      status: appointment.status,
      startsAt: appointment.startsAt.toISOString(),
      endsAt: appointment.endsAt.toISOString(),
      priceCentsSnapshot: appointment.priceCentsSnapshot,
      currency: appointment.currency,
      notes: appointment.notes,
      confirmedAt: appointment.confirmedAt ? appointment.confirmedAt.toISOString() : null,
      cancelledAt: appointment.cancelledAt ? appointment.cancelledAt.toISOString() : null,
      tenant: {
        slug: appointment.tenant.slug,
        name: appointment.tenant.name,
        timezone: appointment.tenant.timezone,
        locale: resolveAppLocale(appointment.tenant.locale),
        lateCancelHours: appointment.tenant.lateCancelHours,
      },
      service: {
        id: appointment.service.id,
        name: appointment.service.name,
        durationMinutes: appointment.service.durationMinutes,
      },
      specialist: {
        id: appointment.specialist.id,
        name: appointment.specialist.name,
        title: appointment.specialist.title,
        colorHex: appointment.specialist.colorHex,
      },
      customer: {
        fullName: appointment.customer.fullName,
        phone: appointment.customer.phone,
        reliabilityScore: appointment.customer.reliabilityScore,
        requiresDepositWarning:
          appointment.customer.reliabilityScore < appointment.tenant.minReliabilityScore,
      },
      telegramConnectUrl: appointment.customer.telegramChatId
        ? null
        : this.buildCustomerTelegramUrl(appointment.customer.id, appointment.tenant.slug),
    };
  }

  private buildCustomerTelegramUrl(customerId: string, tenantSlug: string): string | null {
    if (this.demoPolicy.isDemoSlug(tenantSlug)) {
      return null;
    }
    const botUsername = this.configService.get('TELEGRAM_BOT_USERNAME', { infer: true });
    const secret = this.configService.get('JWT_ACCESS_SECRET', { infer: true });
    return buildTelegramConnectUrl(botUsername, customerId, secret);
  }

  async confirmByToken(token: string): Promise<PublicAppointmentView> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { publicToken: token },
      select: { id: true, tenantId: true, status: true },
    });
    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (appointment.status !== 'CONFIRMED') {
      await this.appointmentsService.updateStatus(appointment.tenantId, appointment.id, {
        status: 'CONFIRMED',
      });
    }

    return this.getAppointmentByToken(token);
  }

  async cancelByToken(token: string): Promise<PublicAppointmentView> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { publicToken: token },
      select: { id: true, tenantId: true, status: true },
    });
    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (appointment.status !== 'CANCELLED') {
      await this.appointmentsService.updateStatus(appointment.tenantId, appointment.id, {
        status: 'CANCELLED',
      });
    }

    return this.getAppointmentByToken(token);
  }

  private async findActiveTenantBySlug(slug: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { slug: slug.trim().toLowerCase(), isActive: true },
    });
    if (!tenant) {
      throw new NotFoundException('Business workspace not found');
    }
    return tenant;
  }

  private async upsertCustomerByPhone(tenantId: string, customer: PublicCustomerInput) {
    return this.prisma.customer.upsert({
      where: {
        tenantId_phone: {
          tenantId,
          phone: customer.phone,
        },
      },
      update: {
        fullName: customer.fullName,
        ...(customer.email ? { email: customer.email } : {}),
      },
      create: {
        tenantId,
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
      },
    });
  }
}
