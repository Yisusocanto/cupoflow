import type { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import type { TelegramNotificationAdapter } from './telegram-notification.adapter';
import { TelegramWebhookBootstrap } from './telegram-webhook.bootstrap';

function buildFixture(values: Partial<Record<keyof EnvConfig, string | undefined>>) {
  const configService = {
    get: jest.fn((key: keyof EnvConfig) => values[key]),
  } as unknown as ConfigService<EnvConfig, true>;

  const setWebhook = jest.fn<Promise<void>, [string, string | undefined]>().mockResolvedValue();
  const telegramAdapter = { setWebhook } as unknown as TelegramNotificationAdapter;

  const bootstrap = new TelegramWebhookBootstrap(configService, telegramAdapter);
  return { bootstrap, setWebhook };
}

describe('TelegramWebhookBootstrap', () => {
  it('skips silently when TELEGRAM_BOT_TOKEN is unset', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      API_PUBLIC_URL: 'https://api.cupoflow.tech',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('skipped');
    expect(setWebhook).not.toHaveBeenCalled();
  });

  it('skips when token is set but no public or explicit webhook URL is configured', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('skipped');
    expect(setWebhook).not.toHaveBeenCalled();
  });

  it('skips when resolved webhook URL is not HTTPS', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
      API_PUBLIC_URL: 'http://localhost:3001',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('skipped');
    expect(setWebhook).not.toHaveBeenCalled();
  });

  it('rejects TELEGRAM_WEBHOOK_SECRET values with unsupported characters', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
      API_PUBLIC_URL: 'https://api.cupoflow.tech',
      TELEGRAM_WEBHOOK_SECRET: 'bad!secret',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('failed');
    expect(setWebhook).not.toHaveBeenCalled();
  });

  it('derives webhook URL from API_PUBLIC_URL and registers it', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
      API_PUBLIC_URL: 'https://api.cupoflow.tech/',
      TELEGRAM_WEBHOOK_SECRET: 'valid_secret-123',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('registered');
    expect(setWebhook).toHaveBeenCalledWith(
      'https://api.cupoflow.tech/api/v1/webhooks/telegram',
      'valid_secret-123',
    );
  });

  it('prefers explicit TELEGRAM_WEBHOOK_URL over API_PUBLIC_URL', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
      API_PUBLIC_URL: 'https://api.cupoflow.tech',
      TELEGRAM_WEBHOOK_URL: 'https://hooks.cupoflow.tech/tg/',
      TELEGRAM_WEBHOOK_SECRET: 'valid_secret-456',
    });

    const result = await bootstrap.syncWebhook();

    expect(result).toBe('registered');
    expect(setWebhook).toHaveBeenCalledWith(
      'https://hooks.cupoflow.tech/tg',
      'valid_secret-456',
    );
  });

  it('returns failed without throwing when Telegram API rejects registration', async () => {
    const { bootstrap, setWebhook } = buildFixture({
      TELEGRAM_BOT_TOKEN: '123456:fake-token',
      API_PUBLIC_URL: 'https://api.cupoflow.tech',
    });
    setWebhook.mockRejectedValueOnce(new Error('Telegram setWebhook failed (401): Unauthorized'));

    await expect(bootstrap.syncWebhook()).resolves.toBe('failed');
  });
});
