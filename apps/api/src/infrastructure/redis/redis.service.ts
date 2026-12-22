import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { resolveRedisUrl, type EnvConfig } from '../../config/env.schema';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const redisUrl = resolveRedisUrl(configService);
    const rejectUnauthorized =
      configService.get('REDIS_TLS_REJECT_UNAUTHORIZED', { infer: true }) === 'true';
    this.client = new Redis(redisUrl, {
      lazyConnect: false,
      maxRetriesPerRequest: 1,
      ...(redisUrl.startsWith('rediss://') ? { tls: { rejectUnauthorized } } : {}),
    });
  }

  getClient(): Redis {
    return this.client;
  }

  async ping(): Promise<number> {
    const start = performance.now();
    const response = await this.client.ping();
    if (response !== 'PONG') {
      throw new Error(`Unexpected Redis PING response: ${response}`);
    }
    return Math.round((performance.now() - start) * 100) / 100;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}
