import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { EnvConfig } from '../../../config/env.schema';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

const telegramUpdateSchema = z.object({
  callback_query: z
    .object({
      id: z.string(),
      data: z.string().optional(),
    })
    .optional(),
});

type TelegramUpdateInput = z.infer<typeof telegramUpdateSchema>;

@Controller('webhooks/telegram')
export class TelegramWebhookController {
  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly waitlistEngine: WaitlistEngineService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleUpdate(
    @Headers('x-telegram-bot-api-secret-token') secretHeader: string | undefined,
    @Body(new ZodValidationPipe(telegramUpdateSchema)) body: TelegramUpdateInput,
  ): Promise<{ ok: boolean }> {
    const expectedSecret = this.configService.get('TELEGRAM_WEBHOOK_SECRET', { infer: true });
    if (expectedSecret && secretHeader !== expectedSecret) {
      throw new UnauthorizedException('Invalid Telegram webhook secret');
    }

    const callbackData = body.callback_query?.data;
    if (!callbackData) {
      return { ok: true };
    }

    const [action, token] = callbackData.split(':');
    if (!token) {
      return { ok: true };
    }

    if (action === 'claim') {
      await this.waitlistEngine.claimOfferByToken(token);
    } else if (action === 'decline') {
      await this.waitlistEngine.declineOfferByToken(token);
    }

    return { ok: true };
  }
}
