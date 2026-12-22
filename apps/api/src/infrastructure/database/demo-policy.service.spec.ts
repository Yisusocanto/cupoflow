import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import { DemoPolicyService } from './demo-policy.service';
import type { PrismaService } from './prisma.service';

describe('DemoPolicyService', () => {
  const createService = (slugLookup: string | null = 'clinica-aura', configuredSlug = 'clinica-aura') => {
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
        return undefined;
      }),
    } as unknown as ConfigService<EnvConfig, true>;

    return { service: new DemoPolicyService(prisma, configService), prisma };
  };

  it('matches demo slugs case-insensitively and ignores unrelated tenants', () => {
    const { service } = createService('clinica-aura', 'Clinica-Aura');
    expect(service.isDemoSlug('clinica-aura')).toBe(true);
    expect(service.isDemoSlug(' CLINICA-AURA ')).toBe(true);
    expect(service.isDemoSlug('mi-clinica')).toBe(false);
    expect(service.isDemoSlug(null)).toBe(false);
  });

  it('throws ForbiddenException when asserting a demo tenant id', async () => {
    const { service } = createService('clinica-aura');
    await expect(
      service.assertNotDemoTenant('tenant-demo-id', 'Acción bloqueada en demo'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows normal tenants through assertNotDemoTenant', async () => {
    const { service } = createService('dental-norte');
    await expect(
      service.assertNotDemoTenant('tenant-real-id', 'Acción bloqueada en demo'),
    ).resolves.toBeUndefined();
  });
});
