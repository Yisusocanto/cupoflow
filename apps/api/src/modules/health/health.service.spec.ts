import { Test } from '@nestjs/testing';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok when database and redis respond', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: { ping: jest.fn().mockResolvedValue(2.4) } },
        { provide: RedisService, useValue: { ping: jest.fn().mockResolvedValue(1.1) } },
      ],
    }).compile();

    const service = moduleRef.get(HealthService);
    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.services.database).toEqual({ status: 'up', latencyMs: 2.4 });
    expect(result.services.redis).toEqual({ status: 'up', latencyMs: 1.1 });
  });

  it('returns degraded when redis fails', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: { ping: jest.fn().mockResolvedValue(3.0) } },
        {
          provide: RedisService,
          useValue: { ping: jest.fn().mockRejectedValue(new Error('Connection refused')) },
        },
      ],
    }).compile();

    const service = moduleRef.get(HealthService);
    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.services.database).toEqual({ status: 'up', latencyMs: 3.0 });
    expect(result.services.redis).toEqual({ status: 'down', error: 'Connection refused' });
  });
});
