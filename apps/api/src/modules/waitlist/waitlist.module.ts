import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WaitlistEngineService } from './application/waitlist-engine.service';
import { WaitlistWorker } from './infrastructure/waitlist.worker';
import { PublicOffersController } from './presentation/public-offers.controller';
import { TelegramWebhookController } from './presentation/telegram-webhook.controller';
import { WaitlistController } from './presentation/waitlist.controller';

@Module({
  imports: [AuthModule],
  controllers: [PublicOffersController, WaitlistController, TelegramWebhookController],
  providers: [WaitlistEngineService, WaitlistWorker],
  exports: [WaitlistEngineService],
})
export class WaitlistModule {}
