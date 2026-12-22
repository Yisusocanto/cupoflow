import type { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';
import type { NotificationMessage } from './notification-transport.port';
import { ResendEmailAdapter } from './resend-email.adapter';

describe('ResendEmailAdapter', () => {
  const originalFetch = globalThis.fetch;

  const baseMessage: NotificationMessage = {
    tenantId: 'tenant-1',
    channel: 'EMAIL',
    recipient: 'cliente@cupoflow.tech',
    template: 'PASSWORD_RESET',
    subject: 'Restablece tu contraseña',
    idempotencyKey: 'password-reset:abc-123',
    textBody: 'Enlace de prueba',
    htmlBody: '<p>Enlace de prueba</p>',
    payload: {},
  };

  const buildConfig = (overrides: Partial<Record<keyof EnvConfig, string>> = {}) =>
    ({
      get: jest.fn((key: keyof EnvConfig) => {
        if (key in overrides) {
          return overrides[key];
        }
        if (key === 'RESEND_API_KEY') {
          return 're_test_key_123';
        }
        if (key === 'EMAIL_FROM') {
          return 'CupoFlow <no-reply@cupoflow.tech>';
        }
        if (key === 'SMTP_FROM') {
          return 'CupoFlow <fallback@cupoflow.local>';
        }
        return undefined;
      }),
    }) as unknown as ConfigService<EnvConfig, true>;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('sends email payload with bearer auth and idempotency key', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: jest.fn().mockResolvedValue(JSON.stringify({ id: 'resend-msg-42' })),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new ResendEmailAdapter(buildConfig());
    const result = await adapter.send(baseMessage);

    expect(result).toEqual({ externalId: 'resend-msg-42' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer re_test_key_123',
          'Content-Type': 'application/json',
          'Idempotency-Key': 'password-reset:abc-123',
        },
      }),
    );

    const callInit = fetchMock.mock.calls[0]?.[1] as { body: string };
    expect(JSON.parse(callInit.body)).toEqual({
      from: 'CupoFlow <no-reply@cupoflow.tech>',
      to: ['cliente@cupoflow.tech'],
      subject: 'Restablece tu contraseña',
      text: 'Enlace de prueba',
      html: '<p>Enlace de prueba</p>',
    });
  });

  it('throws descriptive error when Resend returns non-2xx', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 422,
      statusText: 'Unprocessable Entity',
      text: jest.fn().mockResolvedValue('{"message":"Domain not verified"}'),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new ResendEmailAdapter(buildConfig());
    await expect(adapter.send(baseMessage)).rejects.toThrow(
      'Resend API error (422): {"message":"Domain not verified"}',
    );
  });
});
