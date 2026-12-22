import { Injectable } from '@nestjs/common';
import type { HealthResponse, LivenessResponse, ServiceStatus } from '@cupoflow/shared';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  live(): LivenessResponse {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  async check(): Promise<HealthResponse> {
    const [dbResult, redisResult] = await Promise.allSettled([
      this.prisma.ping(),
      this.redis.ping(),
    ]);

    const database = this.toServiceStatus(dbResult);
    const redis = this.toServiceStatus(redisResult);
    const isHealthy = database.status === 'up' && redis.status === 'up';

    return {
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      services: {
        database,
        redis,
      },
    };
  }

  private toServiceStatus(result: PromiseSettledResult<number>): ServiceStatus {
    if (result.status === 'fulfilled') {
      return { status: 'up', latencyMs: result.value };
    }

    const message =
      result.reason instanceof Error ? result.reason.message : 'Service check failed';
    return { status: 'down', error: message };
  }
}
