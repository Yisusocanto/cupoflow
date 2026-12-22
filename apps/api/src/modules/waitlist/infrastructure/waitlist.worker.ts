import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, type Job } from 'bullmq';
import { resolveRedisUrl, type EnvConfig } from '../../../config/env.schema';
import {
  createBullConnectionOptions,
  WAITLIST_JOB_EVALUATE_GAP,
  WAITLIST_JOB_EXPIRE_OFFER,
  WAITLIST_QUEUE,
  type EvaluateGapJobData,
  type ExpireOfferJobData,
} from '../../../infrastructure/queues/queue.constants';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

@Injectable()
export class WaitlistWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WaitlistWorker.name);
  private worker: Worker<EvaluateGapJobData | ExpireOfferJobData> | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly waitlistEngine: WaitlistEngineService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get('QUEUES_WORKERS_ENABLED', { infer: true }) !== 'true') {
      return;
    }

    const connection = createBullConnectionOptions(resolveRedisUrl(this.configService), {
      rejectUnauthorized:
        this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED', { infer: true }) === 'true',
    });

    this.worker = new Worker<EvaluateGapJobData | ExpireOfferJobData>(
      WAITLIST_QUEUE,
      async (job: Job<EvaluateGapJobData | ExpireOfferJobData>) => {
        if (job.name === WAITLIST_JOB_EVALUATE_GAP) {
          const data = job.data as EvaluateGapJobData;
          await this.waitlistEngine.evaluateGapForCancelledAppointment(
            data.tenantId,
            data.cancelledAppointmentId,
          );
          return;
        }

        if (job.name === WAITLIST_JOB_EXPIRE_OFFER) {
          const data = job.data as ExpireOfferJobData;
          await this.waitlistEngine.expireOffer(data.tenantId, data.offerId);
        }
      },
      { connection, concurrency: 2 },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(`Waitlist job ${job?.id ?? 'unknown'} failed: ${error.message}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
      this.worker = null;
    }
  }
}
