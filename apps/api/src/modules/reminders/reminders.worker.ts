import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, type Job } from 'bullmq';
import { resolveRedisUrl, type EnvConfig } from '../../config/env.schema';
import {
  createBullConnectionOptions,
  REMINDER_JOB_SEND,
  REMINDERS_QUEUE,
  type SendReminderJobData,
} from '../../infrastructure/queues/queue.constants';
import { RemindersService } from './reminders.service';

@Injectable()
export class RemindersWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RemindersWorker.name);
  private worker: Worker<SendReminderJobData> | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly remindersService: RemindersService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get('QUEUES_WORKERS_ENABLED', { infer: true }) !== 'true') {
      return;
    }

    const connection = createBullConnectionOptions(resolveRedisUrl(this.configService), {
      rejectUnauthorized:
        this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED', { infer: true }) === 'true',
    });

    this.worker = new Worker<SendReminderJobData>(
      REMINDERS_QUEUE,
      async (job: Job<SendReminderJobData>) => {
        if (job.name === REMINDER_JOB_SEND) {
          await this.remindersService.processReminder(
            job.data.tenantId,
            job.data.appointmentId,
            job.data.stage,
          );
        }
      },
      { connection, concurrency: 2 },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(`Reminder job ${job?.id ?? 'unknown'} failed: ${error.message}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
      this.worker = null;
    }
  }
}
