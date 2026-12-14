import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { EnvConfig } from '../../../config/env.schema';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { verifyTelegramLinkToken } from '../../../infrastructure/notifications/telegram-link-token';
import { TelegramNotificationAdapter } from '../../../infrastructure/notifications/telegram-notification.adapter';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

const telegramUpdateSchema = z.object({
  callback_query: z
    .object({
      id: z.string(),
      data: z.string().optional(),
    })
    .optional(),
  message: z
    .object({
      chat: z.object({
        id: z.union([z.number(), z.string()]),
      }),
      text: z.string().optional(),
    })
    .optional(),
});

type TelegramUpdateInput = z.infer<typeof telegramUpdateSchema>;

@Controller('webhooks/telegram')
export class TelegramWebhookController {
  private readonly logger = new Logger(TelegramWebhookController.name);

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly waitlistEngine: WaitlistEngineService,
    private readonly prisma: PrismaService,
    private readonly telegramAdapter: TelegramNotificationAdapter,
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

    const text = body.message?.text?.trim();
    if (text && text.startsWith('/start') && body.message?.chat.id !== undefined) {
      await this.handleStartLink(String(body.message.chat.id), text);
      return { ok: true };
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

  private async handleStartLink(chatId: string, text: string): Promise<void> {
    const parts = text.split(/\s+/);
    const linkToken = parts[1];
    if (!linkToken) {
      return;
    }

    const secret = this.configService.get('JWT_ACCESS_SECRET', { infer: true });
    const customerId = verifyTelegramLinkToken(linkToken, secret);
    if (!customerId) {
      return;
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: { tenant: { select: { name: true } } },
    });
    if (!customer) {
      return;
    }

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: { telegramChatId: chatId },
    });

    try {
      await this.telegramAdapter.send({
        tenantId: customer.tenantId,
        channel: 'TELEGRAM',
        recipient: chatId,
        template: 'TELEGRAM_LINK_CONFIRMED',
        subject: 'Telegram conectado',
        idempotencyKey: `telegram-link:${customer.id}:${chatId}`,
        textBody: `Tu Telegram quedó conectado con ${customer.tenant.name}. Te avisaremos por aquí si se libera un cupo para ti o antes de tu cita.`,
        payload: { customerId: customer.id },
      });
    } catch (error) {
      this.logger.warn(
        `Linked Telegram chat ${chatId} for customer ${customer.id}, confirmation send failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
