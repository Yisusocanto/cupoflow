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
import { SkipThrottle } from '@nestjs/throttler';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { EnvConfig } from '../../../config/env.schema';
import { DemoPolicyService } from '../../../infrastructure/database/demo-policy.service';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { verifyTelegramLinkToken } from '../../../infrastructure/notifications/telegram-link-token';
import { TelegramNotificationAdapter } from '../../../infrastructure/notifications/telegram-notification.adapter';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

const telegramUpdateSchema = z.object({
  callback_query: z
    .object({
      id: z.string(),
      data: z.string().optional(),
      message: z
        .object({
          chat: z.object({
            id: z.union([z.number(), z.string()]),
          }),
        })
        .optional(),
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
@SkipThrottle()
export class TelegramWebhookController {
  private readonly logger = new Logger(TelegramWebhookController.name);

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly waitlistEngine: WaitlistEngineService,
    private readonly prisma: PrismaService,
    private readonly demoPolicy: DemoPolicyService,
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
      this.logger.warn('Rejected Telegram webhook request due to invalid secret header');
      throw new UnauthorizedException('Invalid Telegram webhook secret');
    }

    const text = body.message?.text?.trim();
    if (text && text.startsWith('/start') && body.message?.chat.id !== undefined) {
      await this.handleStartLink(String(body.message.chat.id), text);
      return { ok: true };
    }

    const callbackQuery = body.callback_query;
    const callbackData = callbackQuery?.data;
    if (!callbackQuery || !callbackData) {
      return { ok: true };
    }

    const chatId =
      callbackQuery.message?.chat.id !== undefined
        ? String(callbackQuery.message.chat.id)
        : undefined;

    const [action, token] = callbackData.split(':');
    if (!token) {
      await this.telegramAdapter.answerCallbackQuery(callbackQuery.id);
      return { ok: true };
    }

    if (action === 'claim') {
      try {
        const offer = await this.waitlistEngine.claimOfferByToken(token);
        const localTime = DateTime.fromISO(offer.startsAt, { zone: offer.tenant.timezone }).toFormat(
          'dd/MM/yyyy HH:mm',
        );
        this.logger.log(`Telegram offer claim succeeded for offer ${offer.id}`);
        await this.telegramAdapter.answerCallbackQuery(callbackQuery.id, 'Cita confirmada');
        if (chatId) {
          await this.telegramAdapter.sendDirectText(
            chatId,
            `Tu cita quedó confirmada en ${offer.tenant.name}: ${offer.service.name} con ${offer.specialist.name} el ${localTime}.`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Telegram claim callback failed for token ${token}: ${error instanceof Error ? error.message : 'unknown'}`,
        );
        await this.telegramAdapter.answerCallbackQuery(
          callbackQuery.id,
          'Esta oferta ya no está disponible',
        );
        if (chatId) {
          await this.telegramAdapter.sendDirectText(
            chatId,
            'Esta oferta ya venció o fue reclamada por otro cliente. Seguirás recibiendo avisos si se libera un nuevo espacio.',
          );
        }
      }
    } else if (action === 'decline') {
      try {
        const offer = await this.waitlistEngine.declineOfferByToken(token);
        this.logger.log(`Telegram offer decline succeeded for offer ${offer.id}`);
        await this.telegramAdapter.answerCallbackQuery(callbackQuery.id, 'Oferta liberada');
        if (chatId) {
          await this.telegramAdapter.sendDirectText(
            chatId,
            'Entendido. Liberamos este espacio para el siguiente cliente en lista de espera.',
          );
        }
      } catch (error) {
        this.logger.warn(
          `Telegram decline callback failed for token ${token}: ${error instanceof Error ? error.message : 'unknown'}`,
        );
        await this.telegramAdapter.answerCallbackQuery(
          callbackQuery.id,
          'Esta oferta ya no está activa',
        );
      }
    } else {
      await this.telegramAdapter.answerCallbackQuery(callbackQuery.id);
    }

    return { ok: true };
  }

  private async handleStartLink(chatId: string, text: string): Promise<void> {
    const parts = text.split(/\s+/);
    const linkToken = parts[1];
    if (!linkToken) {
      await this.telegramAdapter.sendDirectText(
        chatId,
        'Hola. Para recibir avisos automáticos de CupoFlow, abre el enlace de Telegram que aparece al confirmar tu reserva o al unirte a la lista de espera.',
      );
      return;
    }

    const secret = this.configService.get('JWT_ACCESS_SECRET', { infer: true });
    const customerId = verifyTelegramLinkToken(linkToken, secret);
    if (!customerId) {
      this.logger.warn('Rejected Telegram /start link due to invalid link token');
      await this.telegramAdapter.sendDirectText(
        chatId,
        'El enlace de vinculación no es válido o expiró. Abre uno nuevo desde tu reserva en CupoFlow.',
      );
      return;
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: { tenant: { select: { name: true, slug: true } } },
    });
    if (!customer) {
      this.logger.warn('Rejected Telegram /start link because customer was not found');
      await this.telegramAdapter.sendDirectText(
        chatId,
        'El enlace de vinculación no es válido o expiró. Abre uno nuevo desde tu reserva en CupoFlow.',
      );
      return;
    }

    if (this.demoPolicy.isDemoSlug(customer.tenant.slug)) {
      this.logger.warn(
        `Ignored Telegram /start link for demo tenant "${customer.tenant.slug}"`,
      );
      return;
    }

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: { telegramChatId: chatId },
    });
    this.logger.log(`Linked Telegram chat for customer ${customer.id}`);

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
