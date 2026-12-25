import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import { DemoPolicyService } from './demo-policy.service';
import type { PrismaService } from './prisma.service';

describe('DemoPolicyService', () => {
  const createService = (
    slugLookup: string | null = 'clinica-aura',
    configuredSlug = 'clinica-aura',
    configuredEnSlug = 'aura-dental-clinic',
  ) => {
    const prisma = {
      tenant: {
        findUnique: jest.fn().mockResolvedValue(slugLookup ? { slug: slugLookup } : null),
      },
    } as unknown as PrismaService;

    const configService = {
      get: jest.fn((key: keyof EnvConfig) => {
        if (key === 'DEMO_TENANT_SLUG') {
          return configuredSlug;
        }
        if (key === 'DEMO_TENANT_SLUG_EN') {
          return configuredEnSlug;
        }
        return undefined;
      }),
    } as unknown as ConfigService<EnvConfig, true>;

    return { service: new DemoPolicyService(prisma, configService), prisma };
  };

  it('matches both Spanish and English demo slugs case-insensitively and ignores unrelated tenants', () => {
    const { service } = createService('clinica-aura', 'Clinica-Aura', 'Aura-Dental-Clinic');
    expect(service.isDemoSlug('clinica-aura')).toBe(true);
    expect(service.isDemoSlug(' CLINICA-AURA ')).toBe(true);
    expect(service.isDemoSlug('aura-dental-clinic')).toBe(true);
    expect(service.isDemoSlug(' AURA-DENTAL-CLINIC ')).toBe(true);
    expect(service.isDemoSlug('mi-clinica')).toBe(false);
    expect(service.isDemoSlug(null)).toBe(false);
  });

  it('throws ForbiddenException when asserting either demo tenant id', async () => {
    const { service: esService } = createService('clinica-aura');
    await expect(
      esService.assertNotDemoTenant('tenant-demo-es', 'Blocked in demo'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const { service: enService } = createService('aura-dental-clinic');
    await expect(
      enService.assertNotDemoTenant('tenant-demo-en', 'Blocked in demo'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows normal tenants through assertNotDemoTenant', async () => {
    const { service } = createService('dental-norte');
    await expect(
      service.assertNotDemoTenant('tenant-real-id', 'Blocked in demo'),
    ).resolves.toBeUndefined();
  });
});
