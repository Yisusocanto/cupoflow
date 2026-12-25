import { resolveAppLocale } from '@cupoflow/shared';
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
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { EnvConfig } from '../../../config/env.schema';
import { DemoPolicyService } from '../../../infrastructure/database/demo-policy.service';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { verifyTelegramLinkToken } from '../../../infrastructure/notifications/telegram-link-token';
import { TelegramNotificationAdapter } from '../../../infrastructure/notifications/telegram-notification.adapter';
import {
  formatNotificationDateTime,
  getTelegramWebhookMessages,
} from '../../../infrastructure/notifications/i18n/notification-messages';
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
        const locale = resolveAppLocale(offer.tenant.locale);
        const messages = getTelegramWebhookMessages(locale);
        const localTime = formatNotificationDateTime(offer.startsAt, offer.tenant.timezone, locale);
        this.logger.log(`Telegram offer claim succeeded for offer ${offer.id}`);
        await this.telegramAdapter.answerCallbackQuery(callbackQuery.id, messages.claimSuccessToast);
        if (chatId) {
          await this.telegramAdapter.sendDirectText(
            chatId,
            messages.claimSuccessText(
              offer.tenant.name,
              offer.service.name,
              offer.specialist.name,
              localTime,
            ),
          );
        }
      } catch (error) {
        const messages = getTelegramWebhookMessages('en');
        this.logger.warn(
          `Telegram claim callback failed for token ${token}: ${error instanceof Error ? error.message : 'unknown'}`,
        );
        await this.telegramAdapter.answerCallbackQuery(
          callbackQuery.id,
          messages.claimUnavailableToast,
        );
        if (chatId) {
          await this.telegramAdapter.sendDirectText(chatId, messages.claimUnavailableText);
        }
      }
    } else if (action === 'decline') {
      try {
        const offer = await this.waitlistEngine.declineOfferByToken(token);
        const messages = getTelegramWebhookMessages(resolveAppLocale(offer.tenant.locale));
        this.logger.log(`Telegram offer decline succeeded for offer ${offer.id}`);
        await this.telegramAdapter.answerCallbackQuery(
          callbackQuery.id,
          messages.declineSuccessToast,
        );
        if (chatId) {
          await this.telegramAdapter.sendDirectText(chatId, messages.declineSuccessText);
        }
      } catch (error) {
        const messages = getTelegramWebhookMessages('en');
        this.logger.warn(
          `Telegram decline callback failed for token ${token}: ${error instanceof Error ? error.message : 'unknown'}`,
        );
        await this.telegramAdapter.answerCallbackQuery(
          callbackQuery.id,
          messages.declineInactiveToast,
        );
      }
    } else {
      await this.telegramAdapter.answerCallbackQuery(callbackQuery.id);
    }

    return { ok: true };
  }

  private async handleStartLink(chatId: string, text: string): Promise<void> {
    const fallbackMessages = getTelegramWebhookMessages('en');
    const parts = text.split(/\s+/);
    const linkToken = parts[1];
    if (!linkToken) {
      await this.telegramAdapter.sendDirectText(chatId, fallbackMessages.startHelpText);
      return;
    }

    const secret = this.configService.get('JWT_ACCESS_SECRET', { infer: true });
    const customerId = verifyTelegramLinkToken(linkToken, secret);
    if (!customerId) {
      this.logger.warn('Rejected Telegram /start link due to invalid link token');
      await this.telegramAdapter.sendDirectText(chatId, fallbackMessages.invalidLinkText);
      return;
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: { tenant: { select: { name: true, slug: true, locale: true } } },
    });
    if (!customer) {
      this.logger.warn('Rejected Telegram /start link because customer was not found');
      await this.telegramAdapter.sendDirectText(chatId, fallbackMessages.invalidLinkText);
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

    const tenantMessages = getTelegramWebhookMessages(resolveAppLocale(customer.tenant.locale));
    try {
      await this.telegramAdapter.send({
        tenantId: customer.tenantId,
        channel: 'TELEGRAM',
        recipient: chatId,
        template: 'TELEGRAM_LINK_CONFIRMED',
        subject: tenantMessages.linkConfirmedSubject,
        idempotencyKey: `telegram-link:${customer.id}:${chatId}`,
        textBody: tenantMessages.linkConfirmedText(customer.tenant.name),
        payload: { customerId: customer.id },
      });
    } catch (error) {
      this.logger.warn(
        `Linked Telegram chat ${chatId} for customer ${customer.id}, confirmation send failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
