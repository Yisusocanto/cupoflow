import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import { PrismaService } from './prisma.service';

@Injectable()
export class DemoPolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  getDemoTenantSlug(): string {
    const raw = this.configService.get('DEMO_TENANT_SLUG', { infer: true });
    return raw.trim().toLowerCase() || 'clinica-aura';
  }

  getEnglishDemoTenantSlug(): string {
    const raw = this.configService.get('DEMO_TENANT_SLUG_EN', { infer: true });
    return raw?.trim().toLowerCase() || 'aura-dental-clinic';
  }

  getDemoTenantSlugs(): string[] {
    const slugs = new Set([this.getDemoTenantSlug(), this.getEnglishDemoTenantSlug()]);
    return Array.from(slugs);
  }

  isDemoSlug(slug: string | null | undefined): boolean {
    if (!slug) {
      return false;
    }
    return this.getDemoTenantSlugs().includes(slug.trim().toLowerCase());
  }

  async isDemoTenantId(tenantId: string): Promise<boolean> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { slug: true },
    });
    return this.isDemoSlug(tenant?.slug);
  }

  async assertNotDemoTenant(tenantId: string, message: string): Promise<void> {
    if (await this.isDemoTenantId(tenantId)) {
      throw new ForbiddenException(message);
    }
  }
}
