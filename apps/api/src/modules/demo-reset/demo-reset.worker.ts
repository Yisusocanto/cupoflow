import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, type Job } from 'bullmq';
import { resolveRedisUrl, type EnvConfig } from '../../config/env.schema';
import {
  createBullConnectionOptions,
  DEMO_RESET_JOB_RUN,
  DEMO_RESET_QUEUE,
  type ResetDemoTenantJobData,
} from '../../infrastructure/queues/queue.constants';
import { QueuesService } from '../../infrastructure/queues/queues.service';
import { DemoResetService } from './demo-reset.service';

@Injectable()
export class DemoResetWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoResetWorker.name);
  private worker: Worker<ResetDemoTenantJobData> | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly queuesService: QueuesService,
    private readonly demoResetService: DemoResetService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (
      this.configService.get('NODE_ENV', { infer: true }) === 'test' ||
      Boolean(process.env.JEST_WORKER_ID)
    ) {
      return;
    }

    if (this.configService.get('QUEUES_WORKERS_ENABLED', { infer: true }) !== 'true') {
      return;
    }

    const esSlug = this.configService.get('DEMO_TENANT_SLUG', { infer: true });
    const enSlug = this.configService.get('DEMO_TENANT_SLUG_EN', { infer: true });
    const targets = Array.from(new Set([esSlug, enSlug]));

    if (this.configService.get('DEMO_RESET_ENABLED', { infer: true }) !== 'true') {
      await Promise.all([
        this.queuesService.removeDemoResetSchedule(),
        ...targets.map((slug) => this.queuesService.removeDemoResetSchedule(slug)),
      ]);
      this.logger.log('Demo reset scheduler disabled; removed any persisted schedule');
      return;
    }

    const cronPattern = this.configService.get('DEMO_RESET_CRON', { infer: true });
    const timezone = this.configService.get('DEMO_RESET_TIMEZONE', { infer: true });

    const connection = createBullConnectionOptions(resolveRedisUrl(this.configService), {
      rejectUnauthorized:
        this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED', { infer: true }) === 'true',
    });

    this.worker = new Worker<ResetDemoTenantJobData>(
      DEMO_RESET_QUEUE,
      async (job: Job<ResetDemoTenantJobData>) => {
        if (job.name === DEMO_RESET_JOB_RUN) {
          await this.demoResetService.resetDemoTenant(job.data.tenantSlug);
        }
      },
      { connection, concurrency: 1 },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(`Demo reset job ${job?.id ?? 'unknown'} failed: ${error.message}`);
    });

    for (const tenantSlug of targets) {
      await this.queuesService.upsertDemoResetSchedule(
        tenantSlug,
        cronPattern,
        timezone,
        tenantSlug,
      );
      this.logger.log(
        `Scheduled daily demo reset for tenant "${tenantSlug}" (${cronPattern} ${timezone})`,
      );

      try {
        await this.demoResetService.ensureDemoTenantSeeded(tenantSlug);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Failed to ensure initial demo seed for "${tenantSlug}": ${message}`);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
      this.worker = null;
    }
  }
}
