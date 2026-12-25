import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  resolveAppLocale,
  type TenantSettingsResponse,
  type UpdateTenantSettingsInput,
} from '@cupoflow/shared';
import { DateTime } from 'luxon';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const SETTINGS_SELECT = {
  id: true,
  slug: true,
  name: true,
  industry: true,
  timezone: true,
  currency: true,
  locale: true,
  slotGranularityMinutes: true,
  waitlistOfferTtlMinutes: true,
  lateCancelHours: true,
  minReliabilityScore: true,
} as const;

@Injectable()
export class TenantSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(tenantId: string): Promise<TenantSettingsResponse> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: SETTINGS_SELECT,
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }
    return { ...tenant, locale: resolveAppLocale(tenant.locale) };
  }

  async updateSettings(
    tenantId: string,
    input: UpdateTenantSettingsInput,
  ): Promise<TenantSettingsResponse> {
    await this.getSettings(tenantId);

    if (input.timezone !== undefined) {
      const check = DateTime.now().setZone(input.timezone);
      if (!check.isValid) {
        throw new BadRequestException(`Invalid IANA timezone: ${input.timezone}`);
      }
    }

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.industry !== undefined ? { industry: input.industry } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.locale !== undefined ? { locale: input.locale } : {}),
        ...(input.slotGranularityMinutes !== undefined
          ? { slotGranularityMinutes: input.slotGranularityMinutes }
          : {}),
        ...(input.waitlistOfferTtlMinutes !== undefined
          ? { waitlistOfferTtlMinutes: input.waitlistOfferTtlMinutes }
          : {}),
        ...(input.lateCancelHours !== undefined ? { lateCancelHours: input.lateCancelHours } : {}),
        ...(input.minReliabilityScore !== undefined
          ? { minReliabilityScore: input.minReliabilityScore }
          : {}),
      },
      select: SETTINGS_SELECT,
    });
    return { ...updated, locale: resolveAppLocale(updated.locale) };
  }
}
