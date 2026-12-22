import { livenessResponseSchema } from '@cupoflow/shared';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { RedisService } from '../../infrastructure/redis/redis.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  const createFixture = () => {
    const prismaPing = jest.fn<Promise<number>, []>().mockResolvedValue(4);
    const redisPing = jest.fn<Promise<number>, []>().mockResolvedValue(2);

    const prisma = { ping: prismaPing } as unknown as PrismaService;
    const redis = { ping: redisPing } as unknown as RedisService;
    const healthService = new HealthService(prisma, redis);
    const controller = new HealthController(healthService);

    return { controller, healthService, prismaPing, redisPing };
  };

  it('returns liveness status without querying database or redis', () => {
    const { controller, prismaPing, redisPing } = createFixture();

    const result = controller.live();
    const parsed = livenessResponseSchema.parse(result);

    expect(parsed.status).toBe('ok');
    expect(Number.isNaN(Date.parse(parsed.timestamp))).toBe(false);
    expect(parsed.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(prismaPing).not.toHaveBeenCalled();
    expect(redisPing).not.toHaveBeenCalled();
  });

  it('delegates readiness check to healthService.check()', async () => {
    const { controller, healthService, prismaPing, redisPing } = createFixture();
    const checkSpy = jest.spyOn(healthService, 'check');

    const result = await controller.check();

    expect(checkSpy).toHaveBeenCalledTimes(1);
    expect(prismaPing).toHaveBeenCalledTimes(1);
    expect(redisPing).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('ok');
    expect(result.services.database.status).toBe('up');
    expect(result.services.redis.status).toBe('up');
  });
});
