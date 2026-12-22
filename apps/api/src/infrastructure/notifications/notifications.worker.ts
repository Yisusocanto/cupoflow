import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, type Job } from 'bullmq';
import { resolveRedisUrl, type EnvConfig } from '../../config/env.schema';
import {
  createBullConnectionOptions,
  NOTIFICATIONS_QUEUE,
  type DispatchNotificationJobData,
} from '../queues/queue.constants';
import { NotificationDispatcherService } from './notification-dispatcher.service';

@Injectable()
export class NotificationsWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsWorker.name);
  private worker: Worker<DispatchNotificationJobData> | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly dispatcher: NotificationDispatcherService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get('QUEUES_WORKERS_ENABLED', { infer: true }) !== 'true') {
      return;
    }

    const connection = createBullConnectionOptions(resolveRedisUrl(this.configService), {
      rejectUnauthorized:
        this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED', { infer: true }) === 'true',
    });

    this.worker = new Worker<DispatchNotificationJobData>(
      NOTIFICATIONS_QUEUE,
      async (job: Job<DispatchNotificationJobData>) => {
        await this.dispatcher.dispatch(job.data);
      },
      { connection, concurrency: 5 },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        `Notification job ${job?.id ?? 'unknown'} failed: ${error.message}`,
      );
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
      this.worker = null;
    }
  }
}
