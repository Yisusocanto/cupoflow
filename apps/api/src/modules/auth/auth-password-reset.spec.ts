import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { EnvConfig } from '../../config/env.schema';
import type { DemoPolicyService } from '../../infrastructure/database/demo-policy.service';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { QueuesService } from '../../infrastructure/queues/queues.service';
import { AuthService } from './auth.service';
import { hashOpaqueToken } from './password-hasher';

describe('AuthService password recovery & demo lockdown', () => {
  const buildService = (prismaOverrides: Record<string, unknown>) => {
    const prisma = prismaOverrides as unknown as PrismaService;
    const jwtService = {} as JwtService;
    const configService = {
      get: jest.fn((key: keyof EnvConfig) => {
        if (key === 'PASSWORD_RESET_EXPIRES_MINUTES') {
          return 30;
        }
        if (key === 'WEB_URL') {
          return 'https://cupoflow.tech';
        }
        return undefined;
      }),
    } as unknown as ConfigService<EnvConfig, true>;

    const demoPolicy = {
      getDemoTenantSlug: jest.fn(() => 'clinica-aura'),
      getEnglishDemoTenantSlug: jest.fn(() => 'aura-dental-clinic'),
      getDemoTenantSlugs: jest.fn(() => ['clinica-aura', 'aura-dental-clinic']),
      isDemoSlug: jest.fn(
        (slug: string | null | undefined) =>
          slug === 'clinica-aura' || slug === 'aura-dental-clinic',
      ),
    } as unknown as DemoPolicyService;

    const queuesService = {
      enqueueNotification: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueuesService;

    return {
      service: new AuthService(prisma, jwtService, configService, demoPolicy, queuesService),
      queuesService,
    };
  };

  it('never sends password reset emails for the demo tenant', async () => {
    const findMany = jest.fn();
    const { service, queuesService } = buildService({ user: { findMany } });

    const result = await service.forgotPassword({
      email: 'owner@clinica-aura.test',
      tenantSlug: 'clinica-aura',
    });

    expect(result.message).toContain('Si existe una cuenta activa');
    expect(findMany).not.toHaveBeenCalled();
    expect(queuesService.enqueueNotification).not.toHaveBeenCalled();
  });

  it('hashes reset tokens and enqueues email for active non-demo accounts', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 0 });
    const create = jest.fn().mockResolvedValue({ id: 'prt-1' });
    const prisma = {
      user: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'user-1',
            tenantId: 'tenant-real',
            email: 'dueña@real.com',
            fullName: 'Dra. Real',
            tenant: { id: 'tenant-real', name: 'Clínica Real', slug: 'clinica-real', locale: 'en' },
          },
        ]),
      },
      $transaction: jest.fn((cb: (tx: unknown) => Promise<unknown>) =>
        cb({ passwordResetToken: { updateMany, create } }),
      ),
    };

    const { service, queuesService } = buildService(prisma);
    await service.forgotPassword({ email: 'dueña@real.com' });

    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(queuesService.enqueueNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-real',
        channel: 'EMAIL',
        recipient: 'dueña@real.com',
        template: 'PASSWORD_RESET',
        idempotencyKey: 'password-reset:prt-1',
        subject: 'Reset your password for Clínica Real',
      }),
    );
  });

  it('rejects reset tokens belonging to the demo tenant', async () => {
    const rawToken = 'a'.repeat(64);
    const prisma = {
      passwordResetToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'prt-demo',
          tokenHash: hashOpaqueToken(rawToken),
          usedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
          user: { id: 'u1', isActive: true },
          tenant: { id: 't-demo', slug: 'clinica-aura', isActive: true },
        }),
      },
    };

    const { service } = buildService(prisma);
    await expect(
      service.resetPassword({ token: rawToken, password: 'NewPassword123!' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('consumes valid reset token, updates password hash, and revokes refresh tokens', async () => {
    const rawToken = 'b'.repeat(64);
    const tokenUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const userUpdate = jest.fn().mockResolvedValue({ id: 'u-real' });
    const refreshUpdateMany = jest.fn().mockResolvedValue({ count: 2 });

    const prisma = {
      passwordResetToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'prt-real',
          tenantId: 't-real',
          userId: 'u-real',
          tokenHash: hashOpaqueToken(rawToken),
          usedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
          user: { id: 'u-real', isActive: true },
          tenant: { id: 't-real', slug: 'clinica-real', isActive: true },
        }),
      },
      $transaction: jest.fn((cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          passwordResetToken: { updateMany: tokenUpdateMany },
          user: { update: userUpdate },
          refreshToken: { updateMany: refreshUpdateMany },
        }),
      ),
    };

    const { service } = buildService(prisma);
    const result = await service.resetPassword({ token: rawToken, password: 'NewPassword123!' });

    expect(result.message).toContain('actualizó correctamente');
    expect(tokenUpdateMany).toHaveBeenCalledTimes(1);
    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u-real' } }),
    );
    expect(refreshUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: 't-real', userId: 'u-real', revokedAt: null },
      }),
    );
  });
});
