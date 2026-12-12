import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, type Job } from 'bullmq';
import type { EnvConfig } from '../../config/env.schema';
import {
  createBullConnectionOptions,
  NOTIFICATION_JOB_DISPATCH,
  NOTIFICATIONS_QUEUE,
  REMINDER_JOB_SEND,
  REMINDERS_QUEUE,
  WAITLIST_JOB_EVALUATE_GAP,
  WAITLIST_JOB_EXPIRE_OFFER,
  WAITLIST_QUEUE,
  type DispatchNotificationJobData,
  type EvaluateGapJobData,
  type ExpireOfferJobData,
  type ReminderStage,
  type SendReminderJobData,
} from './queue.constants';

const HOUR_MS = 3_600_000;

@Injectable()
export class QueuesService implements OnModuleDestroy {
  private readonly waitlistQueue: Queue<EvaluateGapJobData | ExpireOfferJobData>;
  private readonly remindersQueue: Queue<SendReminderJobData>;
  private readonly notificationsQueue: Queue<DispatchNotificationJobData>;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const connection = createBullConnectionOptions(
      configService.get('REDIS_URL', { infer: true }),
    );

    this.waitlistQueue = new Queue(WAITLIST_QUEUE, {
      connection,
      defaultJobOptions: {
        removeOnComplete: 200,
        removeOnFail: 200,
      },
    });

    this.remindersQueue = new Queue(REMINDERS_QUEUE, {
      connection,
      defaultJobOptions: {
        removeOnComplete: 200,
        removeOnFail: 200,
      },
    });

    this.notificationsQueue = new Queue(NOTIFICATIONS_QUEUE, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 200,
        removeOnFail: 200,
      },
    });
  }

  async enqueueEvaluateGap(
    tenantId: string,
    cancelledAppointmentId: string,
    attemptSuffix?: string,
  ): Promise<void> {
    const jobId = attemptSuffix
      ? `evaluate-gap-${cancelledAppointmentId}-${attemptSuffix}`
      : `evaluate-gap-${cancelledAppointmentId}`;

    await this.waitlistQueue.add(
      WAITLIST_JOB_EVALUATE_GAP,
      { tenantId, cancelledAppointmentId },
      { jobId },
    );
  }

  async scheduleOfferExpiration(
    tenantId: string,
    offerId: string,
    delayMs: number,
  ): Promise<void> {
    await this.waitlistQueue.add(
      WAITLIST_JOB_EXPIRE_OFFER,
      { tenantId, offerId },
      {
        jobId: `expire-offer-${offerId}`,
        delay: Math.max(0, delayMs),
      },
    );
  }

  async cancelOfferExpiration(offerId: string): Promise<void> {
    const job = await this.waitlistQueue.getJob(`expire-offer-${offerId}`);
    if (job) {
      await job.remove();
    }
  }

  async getOfferExpirationJob(offerId: string): Promise<Job | undefined> {
    return this.waitlistQueue.getJob(`expire-offer-${offerId}`);
  }

  async scheduleAppointmentReminders(
    tenantId: string,
    appointmentId: string,
    startsAt: Date,
  ): Promise<void> {
    const nowMs = Date.now();
    const stages: Array<{ stage: ReminderStage; offsetMs: number }> = [
      { stage: '24h', offsetMs: 24 * HOUR_MS },
      { stage: '3h', offsetMs: 3 * HOUR_MS },
    ];

    for (const item of stages) {
      const fireAtMs = startsAt.getTime() - item.offsetMs;
      if (fireAtMs <= nowMs) {
        continue;
      }

      await this.remindersQueue.add(
        REMINDER_JOB_SEND,
        { tenantId, appointmentId, stage: item.stage },
        {
          jobId: `reminder-${appointmentId}-${item.stage}`,
          delay: fireAtMs - nowMs,
        },
      );
    }
  }

  async cancelAppointmentReminders(appointmentId: string): Promise<void> {
    const stages: ReminderStage[] = ['24h', '3h'];
    for (const stage of stages) {
      const job = await this.remindersQueue.getJob(`reminder-${appointmentId}-${stage}`);
      if (job) {
        await job.remove();
      }
    }
  }

  async getReminderJob(appointmentId: string, stage: ReminderStage): Promise<Job | undefined> {
    return this.remindersQueue.getJob(`reminder-${appointmentId}-${stage}`);
  }

  async enqueueNotification(data: DispatchNotificationJobData): Promise<void> {
    const safeKey = data.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    await this.notificationsQueue.add(NOTIFICATION_JOB_DISPATCH, data, {
      jobId: `notif-${safeKey}`,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([
      this.waitlistQueue.close(),
      this.remindersQueue.close(),
      this.notificationsQueue.close(),
    ]);
  }
}
