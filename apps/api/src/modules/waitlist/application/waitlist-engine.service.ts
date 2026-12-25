import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ACTIVE_BLOCKING_APPOINTMENT_STATUSES,
  resolveAppLocale,
  type AppLocale,
  type CreateStaffWaitlistEntryInput,
  type DashboardWaitlistSummary,
  type PublicOfferView,
} from '@cupoflow/shared';
import { DateTime } from 'luxon';
import { isExclusionViolationError } from '../../../common/filters/prisma-exception.filter';
import { getPrimaryWebUrl, type EnvConfig } from '../../../config/env.schema';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { renderWaitlistOfferEmail } from '../../../infrastructure/notifications/email-templates';
import {
  buildLocalizedWebUrl,
  formatNotificationDateTime,
  getWaitlistOfferMessages,
} from '../../../infrastructure/notifications/i18n/notification-messages';
import { QueuesService } from '../../../infrastructure/queues/queues.service';
import {
  findContiguousFreeWindow,
  getDayOfWeekInTimezone,
  getUtcBoundsForLocalDate,
  projectWorkingHoursToUtc,
  type TimeInterval,
} from '../../availability/domain/time-intervals';
import { findMatchingWaitlistCandidate, type ServiceSlotSpec } from '../domain/waitlist-matcher';

@Injectable()
export class WaitlistEngineService {
  private readonly logger = new Logger(WaitlistEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queuesService: QueuesService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async evaluateGapForCancelledAppointment(
    tenantId: string,
    cancelledAppointmentId: string,
  ): Promise<{ offerId: string; claimToken: string } | null> {
    const cancelled = await this.prisma.appointment.findFirst({
      where: { id: cancelledAppointmentId, tenantId },
      include: { tenant: true, specialist: true },
    });

    if (
      !cancelled ||
      cancelled.status !== 'CANCELLED' ||
      !cancelled.tenant.isActive ||
      !cancelled.specialist.isActive ||
      cancelled.startsAt.getTime() <= Date.now()
    ) {
      return null;
    }

    const { tenant, specialist } = cancelled;
    const localStart = DateTime.fromJSDate(cancelled.startsAt, { zone: tenant.timezone });
    const localDate = localStart.toISODate();
    if (!localStart.isValid || !localDate) {
      return null;
    }

    const dayOfWeek = getDayOfWeekInTimezone(localDate, tenant.timezone);
    const dayBounds = getUtcBoundsForLocalDate(localDate, tenant.timezone);
    const dayStart = new Date(dayBounds.startMs);
    const dayEnd = new Date(dayBounds.endMs);
    const preferredDate = new Date(`${localDate}T00:00:00.000Z`);

    const [workingHours, timeOffBlocks, blockingAppointments, candidates, specialistServices] =
      await Promise.all([
        this.prisma.workingHour.findMany({
          where: { tenantId, specialistId: specialist.id, dayOfWeek },
          orderBy: { startLocalTime: 'asc' },
        }),
        this.prisma.timeOffBlock.findMany({
          where: {
            tenantId,
            startsAt: { lt: dayEnd },
            endsAt: { gt: dayStart },
            OR: [{ specialistId: null }, { specialistId: specialist.id }],
          },
        }),
        this.prisma.appointment.findMany({
          where: {
            tenantId,
            specialistId: specialist.id,
            status: { in: [...ACTIVE_BLOCKING_APPOINTMENT_STATUSES] },
            startsAt: { lt: dayEnd },
            blockedEndsAt: { gt: dayStart },
          },
          select: { startsAt: true, blockedEndsAt: true },
        }),
        this.prisma.waitlistEntry.findMany({
          where: {
            tenantId,
            status: 'ACTIVE',
            preferredDate,
            offers: {
              none: { sourceCancelledAppointmentId: cancelled.id },
            },
          },
          include: { customer: true, service: true },
          orderBy: [{ priorityScore: 'desc' }, { createdAt: 'asc' }],
        }),
        this.prisma.specialistService.findMany({
          where: {
            tenantId,
            specialistId: specialist.id,
            service: { isActive: true },
          },
          include: { service: true },
        }),
      ]);

    if (candidates.length === 0 || specialistServices.length === 0) {
      return null;
    }

    const workingWindows = projectWorkingHoursToUtc(localDate, tenant.timezone, workingHours);
    const busyIntervals: TimeInterval[] = [
      ...timeOffBlocks.map((block) => ({
        startMs: block.startsAt.getTime(),
        endMs: block.endsAt.getTime(),
      })),
      ...blockingAppointments.map((appt) => ({
        startMs: appt.startsAt.getTime(),
        endMs: appt.blockedEndsAt.getTime(),
      })),
    ];

    const gapWindow = findContiguousFreeWindow(
      cancelled.startsAt.getTime(),
      cancelled.blockedEndsAt.getTime(),
      workingWindows,
      busyIntervals,
    );

    if (!gapWindow) {
      return null;
    }

    const minStartMs = Math.max(gapWindow.startMs, Date.now() + 60_000);
    if (minStartMs >= gapWindow.endMs) {
      return null;
    }

    const serviceSpecs = new Map<string, ServiceSlotSpec>();
    for (const assignment of specialistServices) {
      serviceSpecs.set(assignment.serviceId, {
        serviceId: assignment.serviceId,
        durationMinutes: assignment.customDurationMinutes ?? assignment.service.durationMinutes,
        bufferMinutes: assignment.customBufferMinutes ?? assignment.service.bufferMinutes,
        priceCents: assignment.customPriceCents ?? assignment.service.priceCents,
        currency: assignment.service.currency,
      });
    }

    const match = findMatchingWaitlistCandidate({
      gapWindow: { startMs: minStartMs, endMs: gapWindow.endMs },
      dateStr: localDate,
      timezone: tenant.timezone,
      specialistId: specialist.id,
      serviceSpecs,
      candidates,
    });

    if (!match) {
      return null;
    }

    const ttlMs = tenant.waitlistOfferTtlMinutes * 60_000;
    const expiresAt = new Date(Date.now() + ttlMs);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tenantId}), hashtext(${specialist.id}))`;

        const entryUpdated = await tx.waitlistEntry.updateMany({
          where: { id: match.candidate.id, tenantId, status: 'ACTIVE' },
          data: { status: 'OFFERED' },
        });
        if (entryUpdated.count !== 1) {
          return null;
        }

        const holdAppointment = await tx.appointment.create({
          data: {
            tenantId,
            specialistId: specialist.id,
            serviceId: match.candidate.serviceId,
            customerId: match.candidate.customerId,
            startsAt: match.startsAt,
            endsAt: match.endsAt,
            blockedEndsAt: match.blockedEndsAt,
            status: 'HOLD',
            holdExpiresAt: expiresAt,
            recoveredFromAppointmentId: cancelled.id,
            priceCentsSnapshot: match.priceCentsSnapshot,
            currency: match.currency,
          },
        });

        const offer = await tx.waitlistOffer.create({
          data: {
            tenantId,
            waitlistEntryId: match.candidate.id,
            holdAppointmentId: holdAppointment.id,
            sourceCancelledAppointmentId: cancelled.id,
            status: 'PENDING',
            expiresAt,
          },
        });

        return { offer, holdAppointment };
      });

      if (!created) {
        return null;
      }

      await this.queuesService.scheduleOfferExpiration(tenant.id, created.offer.id, ttlMs);
      await this.dispatchOfferNotifications({
        tenantId: tenant.id,
        tenantName: tenant.name,
        locale: resolveAppLocale(tenant.locale),
        timezone: tenant.timezone,
        ttlMinutes: tenant.waitlistOfferTtlMinutes,
        offerId: created.offer.id,
        claimToken: created.offer.claimToken,
        serviceName: match.candidate.service.name,
        specialistName: specialist.name,
        startsAt: created.holdAppointment.startsAt,
        customerName: match.candidate.customer.fullName,
        customerEmail: match.candidate.customer.email,
        telegramChatId: match.candidate.customer.telegramChatId,
        customerPhone: match.candidate.customer.phone,
      });

      return { offerId: created.offer.id, claimToken: created.offer.claimToken };
    } catch (error) {
      if (isExclusionViolationError(error)) {
        this.logger.warn(
          `Skipped waitlist offer creation due to GiST overlap on cancelled appointment ${cancelled.id}`,
        );
        return null;
      }
      throw error;
    }
  }

  async expireOffer(tenantId: string, offerId: string): Promise<boolean> {
    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.waitlistOffer.updateMany({
        where: { id: offerId, tenantId, status: 'PENDING' },
        data: { status: 'EXPIRED', respondedAt: new Date() },
      });
      if (updated.count !== 1) {
        return null;
      }

      const offer = await tx.waitlistOffer.findUniqueOrThrow({
        where: { id: offerId },
      });

      await tx.appointment.updateMany({
        where: { id: offer.holdAppointmentId, tenantId, status: 'HOLD' },
        data: { status: 'EXPIRED' },
      });

      await tx.waitlistEntry.updateMany({
        where: { id: offer.waitlistEntryId, tenantId, status: 'OFFERED' },
        data: { status: 'ACTIVE' },
      });

      return offer;
    });

    if (!result) {
      return false;
    }

    await this.queuesService.enqueueEvaluateGap(
      tenantId,
      result.sourceCancelledAppointmentId,
      result.id,
    );
    return true;
  }

  async getOfferByToken(claimToken: string): Promise<PublicOfferView> {
    const offer = await this.prisma.waitlistOffer.findUnique({
      where: { claimToken },
      include: {
        tenant: true,
        waitlistEntry: { include: { service: true, customer: true } },
        holdAppointment: { include: { specialist: true } },
      },
    });

    if (!offer) {
      throw new NotFoundException('Waitlist offer not found');
    }

    if (offer.status === 'PENDING' && offer.expiresAt.getTime() <= Date.now()) {
      await this.expireOffer(offer.tenantId, offer.id);
      return this.getOfferByToken(claimToken);
    }

    return {
      id: offer.id,
      claimToken: offer.claimToken,
      status: offer.status,
      expiresAt: offer.expiresAt.toISOString(),
      respondedAt: offer.respondedAt ? offer.respondedAt.toISOString() : null,
      startsAt: offer.holdAppointment.startsAt.toISOString(),
      endsAt: offer.holdAppointment.endsAt.toISOString(),
      priceCentsSnapshot: offer.holdAppointment.priceCentsSnapshot,
      currency: offer.holdAppointment.currency,
      appointmentPublicToken: offer.holdAppointment.publicToken,
      tenant: {
        slug: offer.tenant.slug,
        name: offer.tenant.name,
        timezone: offer.tenant.timezone,
        locale: resolveAppLocale(offer.tenant.locale),
      },
      service: {
        id: offer.waitlistEntry.service.id,
        name: offer.waitlistEntry.service.name,
        durationMinutes: offer.waitlistEntry.service.durationMinutes,
      },
      specialist: {
        id: offer.holdAppointment.specialist.id,
        name: offer.holdAppointment.specialist.name,
        title: offer.holdAppointment.specialist.title,
        colorHex: offer.holdAppointment.specialist.colorHex,
      },
      customer: {
        fullName: offer.waitlistEntry.customer.fullName,
        phone: offer.waitlistEntry.customer.phone,
      },
    };
  }

  async claimOfferByToken(claimToken: string): Promise<PublicOfferView> {
    const existing = await this.prisma.waitlistOffer.findUnique({
      where: { claimToken },
      include: { holdAppointment: true },
    });

    if (!existing) {
      throw new NotFoundException('Waitlist offer not found');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const accepted = await tx.waitlistOffer.updateMany({
        where: {
          id: existing.id,
          status: 'PENDING',
          expiresAt: { gt: now },
        },
        data: { status: 'ACCEPTED', respondedAt: now },
      });

      if (accepted.count !== 1) {
        throw new ConflictException('This offer has already expired or been responded to');
      }

      await tx.appointment.update({
        where: { id: existing.holdAppointmentId },
        data: {
          status: 'CONFIRMED',
          confirmedAt: now,
          holdExpiresAt: null,
        },
      });

      await tx.waitlistEntry.update({
        where: { id: existing.waitlistEntryId },
        data: { status: 'CONVERTED' },
      });
    });

    await this.queuesService.cancelOfferExpiration(existing.id);
    await this.queuesService.scheduleAppointmentReminders(
      existing.tenantId,
      existing.holdAppointmentId,
      existing.holdAppointment.startsAt,
    );

    return this.getOfferByToken(claimToken);
  }

  async declineOfferByToken(claimToken: string): Promise<PublicOfferView> {
    const existing = await this.prisma.waitlistOffer.findUnique({
      where: { claimToken },
    });

    if (!existing) {
      throw new NotFoundException('Waitlist offer not found');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const declined = await tx.waitlistOffer.updateMany({
        where: {
          id: existing.id,
          status: 'PENDING',
        },
        data: { status: 'DECLINED', respondedAt: now },
      });

      if (declined.count !== 1) {
        throw new ConflictException('This offer has already expired or been responded to');
      }

      await tx.appointment.updateMany({
        where: { id: existing.holdAppointmentId, status: 'HOLD' },
        data: { status: 'EXPIRED' },
      });

      await tx.waitlistEntry.updateMany({
        where: { id: existing.waitlistEntryId, status: 'OFFERED' },
        data: { status: 'ACTIVE' },
      });
    });

    await this.queuesService.cancelOfferExpiration(existing.id);
    await this.queuesService.enqueueEvaluateGap(
      existing.tenantId,
      existing.sourceCancelledAppointmentId,
      existing.id,
    );

    return this.getOfferByToken(claimToken);
  }

  async getDashboardSummary(tenantId: string): Promise<DashboardWaitlistSummary> {
    const [tenant, entries, offers, notifications] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { currency: true },
      }),
      this.prisma.waitlistEntry.findMany({
        where: { tenantId },
        orderBy: [{ createdAt: 'desc' }],
        take: 100,
        include: {
          service: { select: { name: true } },
          preferredSpecialist: { select: { name: true } },
          customer: { select: { fullName: true, phone: true } },
        },
      }),
      this.prisma.waitlistOffer.findMany({
        where: { tenantId },
        orderBy: [{ createdAt: 'desc' }],
        take: 100,
        include: {
          waitlistEntry: {
            include: {
              service: { select: { name: true } },
              customer: { select: { fullName: true, phone: true } },
            },
          },
          holdAppointment: {
            include: {
              specialist: { select: { name: true } },
            },
          },
        },
      }),
      this.prisma.notificationLog.findMany({
        where: { tenantId },
        orderBy: [{ createdAt: 'desc' }],
        take: 50,
      }),
    ]);

    const recoveredSum = await this.prisma.appointment.aggregate({
      where: {
        tenantId,
        recoveredFromAppointmentId: { not: null },
        status: { in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
      },
      _sum: { priceCentsSnapshot: true },
    });

    return {
      metrics: {
        activeEntriesCount: entries.filter((entry) => entry.status === 'ACTIVE').length,
        pendingOffersCount: offers.filter((offer) => offer.status === 'PENDING').length,
        acceptedOffersCount: offers.filter((offer) => offer.status === 'ACCEPTED').length,
        recoveredCents: recoveredSum._sum.priceCentsSnapshot ?? 0,
        currency: tenant?.currency ?? 'USD',
      },
      entries: entries.map((entry) => ({
        id: entry.id,
        status: entry.status,
        preferredDate: entry.preferredDate.toISOString().slice(0, 10),
        windowStartLocal: entry.windowStartLocal,
        windowEndLocal: entry.windowEndLocal,
        priorityScore: entry.priorityScore,
        createdAt: entry.createdAt.toISOString(),
        serviceName: entry.service.name,
        preferredSpecialistName: entry.preferredSpecialist?.name ?? null,
        customerName: entry.customer.fullName,
        customerPhone: entry.customer.phone,
      })),
      offers: offers.map((offer) => ({
        id: offer.id,
        claimToken: offer.claimToken,
        status: offer.status,
        expiresAt: offer.expiresAt.toISOString(),
        respondedAt: offer.respondedAt ? offer.respondedAt.toISOString() : null,
        createdAt: offer.createdAt.toISOString(),
        startsAt: offer.holdAppointment.startsAt.toISOString(),
        endsAt: offer.holdAppointment.endsAt.toISOString(),
        priceCentsSnapshot: offer.holdAppointment.priceCentsSnapshot,
        currency: offer.holdAppointment.currency,
        serviceName: offer.waitlistEntry.service.name,
        specialistName: offer.holdAppointment.specialist.name,
        customerName: offer.waitlistEntry.customer.fullName,
        customerPhone: offer.waitlistEntry.customer.phone,
      })),
      notifications: notifications.map((log) => ({
        id: log.id,
        channel: log.channel,
        recipient: log.recipient,
        template: log.template,
        status: log.status,
        externalId: log.externalId,
        errorMessage: log.errorMessage,
        createdAt: log.createdAt.toISOString(),
        sentAt: log.sentAt ? log.sentAt.toISOString() : null,
      })),
    };
  }

  async createStaffEntry(tenantId: string, input: CreateStaffWaitlistEntryInput) {
    const [customer, service] = await Promise.all([
      this.prisma.customer.findFirst({ where: { id: input.customerId, tenantId } }),
      this.prisma.service.findFirst({ where: { id: input.serviceId, tenantId, isActive: true } }),
    ]);

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    if (!service) {
      throw new NotFoundException('Active service not found');
    }

    if (input.preferredSpecialistId) {
      const specialist = await this.prisma.specialist.findFirst({
        where: { id: input.preferredSpecialistId, tenantId, isActive: true },
      });
      if (!specialist) {
        throw new NotFoundException('Active specialist not found');
      }
      const assignment = await this.prisma.specialistService.findFirst({
        where: {
          tenantId,
          specialistId: input.preferredSpecialistId,
          serviceId: input.serviceId,
        },
      });
      if (!assignment) {
        throw new BadRequestException('Specialist is not assigned to the requested service');
      }
    }

    const preferredDate = new Date(`${input.preferredDate}T00:00:00.000Z`);
    const existing = await this.prisma.waitlistEntry.findFirst({
      where: {
        tenantId,
        customerId: customer.id,
        serviceId: service.id,
        preferredDate,
        status: { in: ['ACTIVE', 'OFFERED'] },
      },
    });
    if (existing) {
      throw new ConflictException(
        'Customer already has an active waitlist request for this service and date',
      );
    }

    return this.prisma.waitlistEntry.create({
      data: {
        tenantId,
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
  }

  async cancelEntry(tenantId: string, entryId: string) {
    const entry = await this.prisma.waitlistEntry.findFirst({
      where: { id: entryId, tenantId },
    });
    if (!entry) {
      throw new NotFoundException('Waitlist entry not found');
    }
    if (entry.status !== 'ACTIVE' && entry.status !== 'OFFERED') {
      throw new BadRequestException(`Cannot cancel waitlist entry in ${entry.status} status`);
    }

    return this.prisma.waitlistEntry.update({
      where: { id: entry.id },
      data: { status: 'CANCELLED' },
    });
  }

  private async dispatchOfferNotifications(params: {
    tenantId: string;
    tenantName: string;
    locale: AppLocale;
    timezone: string;
    ttlMinutes: number;
    offerId: string;
    claimToken: string;
    serviceName: string;
    specialistName: string;
    startsAt: Date;
    customerName: string;
    customerEmail: string | null;
    telegramChatId: string | null;
    customerPhone: string;
  }): Promise<void> {
    const webUrl = getPrimaryWebUrl(this.configService.get('WEB_URL', { infer: true }));
    const claimUrl = buildLocalizedWebUrl(webUrl, params.locale, `/claim/${params.claimToken}`);
    const localTime = formatNotificationDateTime(params.startsAt, params.timezone, params.locale);
    const msg = getWaitlistOfferMessages(params.locale, {
      customerName: params.customerName,
      tenantName: params.tenantName,
      serviceName: params.serviceName,
      specialistName: params.specialistName,
      localTime,
      ttlMinutes: params.ttlMinutes,
      claimUrl,
    });

    if (params.customerEmail) {
      await this.queuesService.enqueueNotification({
        tenantId: params.tenantId,
        channel: 'EMAIL',
        recipient: params.customerEmail,
        template: 'waitlist_offer',
        idempotencyKey: `offer:${params.offerId}:EMAIL`,
        subject: msg.subject,
        textBody: msg.textBody,
        htmlBody: renderWaitlistOfferEmail({
          locale: params.locale,
          customerName: params.customerName,
          tenantName: params.tenantName,
          serviceName: params.serviceName,
          specialistName: params.specialistName,
          localTime,
          ttlMinutes: params.ttlMinutes,
          claimUrl,
        }),
        payload: {
          offerId: params.offerId,
          claimUrl,
        },
      });
    }

    if (params.telegramChatId) {
      await this.queuesService.enqueueNotification({
        tenantId: params.tenantId,
        channel: 'TELEGRAM',
        recipient: params.telegramChatId,
        template: 'waitlist_offer',
        idempotencyKey: `offer:${params.offerId}:TELEGRAM`,
        subject: msg.shortSubject,
        textBody: msg.textBody,
        payload: {
          offerId: params.offerId,
          claimUrl,
        },
        actions: [
          { text: msg.claimButtonLabel, callbackData: `claim:${params.claimToken}` },
          { text: msg.declineButtonLabel, callbackData: `decline:${params.claimToken}` },
        ],
      });
    }

    if (!params.customerEmail && !params.telegramChatId) {
      await this.queuesService.enqueueNotification({
        tenantId: params.tenantId,
        channel: 'WEB',
        recipient: params.customerPhone,
        template: 'waitlist_offer',
        idempotencyKey: `offer:${params.offerId}:WEB`,
        subject: msg.shortSubject,
        textBody: msg.textBody,
        payload: {
          offerId: params.offerId,
          claimUrl,
        },
      });
    }
  }
}
