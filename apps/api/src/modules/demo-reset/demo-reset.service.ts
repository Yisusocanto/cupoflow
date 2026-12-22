import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import type { EnvConfig } from '../../config/env.schema';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { QueuesService } from '../../infrastructure/queues/queues.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { seedDemoTenant, type DemoSeedResult } from './demo-tenant-seeder';

const LOCK_TTL_SECONDS = 120;
const RELEASE_LOCK_SCRIPT =
  'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';

@Injectable()
export class DemoResetService {
  private readonly logger = new Logger(DemoResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queuesService: QueuesService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async ensureDemoTenantSeeded(tenantSlugOverride?: string): Promise<DemoSeedResult> {
    const tenantSlug =
      tenantSlugOverride?.trim() || this.configService.get('DEMO_TENANT_SLUG', { infer: true });

    const result = await seedDemoTenant(this.prisma, {
      tenantSlug,
      forceReset: false,
    });

    if (result.resetPerformed) {
      this.logger.log(
        `Initial demo seed completed for tenant "${result.tenantSlug}": ` +
          `${result.appointmentCount} appointments, ${result.acceptedOffersCount} recovered offers, ` +
          `${result.activeWaitlistCount} active waitlist entries, ${result.customerCount} customers`,
      );
    }

    return result;
  }

  async resetDemoTenant(tenantSlugOverride?: string): Promise<DemoSeedResult | null> {
    const tenantSlug =
      tenantSlugOverride?.trim() || this.configService.get('DEMO_TENANT_SLUG', { infer: true });
    const lockKey = `cupoflow:demo-reset:lock:${tenantSlug}`;
    const lockToken = randomUUID();
    const redis = this.redisService.getClient();

    const acquired = await redis.set(lockKey, lockToken, 'EX', LOCK_TTL_SECONDS, 'NX');
    if (acquired !== 'OK') {
      this.logger.warn(`Skipping demo reset for "${tenantSlug}": reset already in progress`);
      return null;
    }

    try {
      const existing = await this.prisma.tenant.findUnique({
        where: { slug: tenantSlug },
        select: { id: true },
      });

      let purgedBefore = 0;
      if (existing) {
        purgedBefore = await this.queuesService.purgeTenantJobs(existing.id);
      }

      const result = await seedDemoTenant(this.prisma, {
        tenantSlug,
        forceReset: true,
      });

      const purgedAfter = await this.queuesService.purgeTenantJobs(result.tenantId);
      const totalPurged = purgedBefore + purgedAfter;

      this.logger.log(
        `Demo reset completed for tenant "${result.tenantSlug}": ` +
          `${result.appointmentCount} appointments, ${result.acceptedOffersCount} recovered offers, ` +
          `${result.activeWaitlistCount} active waitlist entries, ${result.customerCount} customers, ` +
          `${totalPurged} queued jobs purged`,
      );

      return result;
    } finally {
      await redis.eval(RELEASE_LOCK_SCRIPT, 1, lockKey, lockToken).catch(() => undefined);
    }
  }
}
