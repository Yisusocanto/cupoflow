import type { DemoPolicyService } from '../database/demo-policy.service';
import type { PrismaService } from '../database/prisma.service';
import type { EmailNotificationAdapter } from './email-notification.adapter';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import type { NotificationMessage } from './notification-transport.port';
import type { TelegramNotificationAdapter } from './telegram-notification.adapter';

describe('NotificationDispatcherService demo lockdown', () => {
  const baseMessage: NotificationMessage = {
    tenantId: 'tenant-1',
    channel: 'EMAIL',
    recipient: 'cliente@example.com',
    template: 'BOOKING_CONFIRMED',
    subject: 'Confirmación',
    idempotencyKey: 'idem-1',
    textBody: 'Hola',
    payload: {},
  };

  const buildDispatcher = (tenantSlug: string) => {
    const updateMock = jest.fn().mockResolvedValue({ id: 'log-1' });
    const prisma = {
      notificationLog: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
        update: updateMock,
      },
      tenant: {
        findUnique: jest.fn().mockResolvedValue({ id: 'tenant-1', slug: tenantSlug }),
      },
    } as unknown as PrismaService;

    const demoPolicy = {
      isDemoSlug: jest.fn((slug: string | null | undefined) => slug === 'clinica-aura'),
    } as unknown as DemoPolicyService;

    const emailAdapter = {
      channel: 'EMAIL',
      send: jest.fn().mockResolvedValue({ externalId: 'email-123' }),
    } as unknown as EmailNotificationAdapter;

    const telegramAdapter = {
      channel: 'TELEGRAM',
      send: jest.fn().mockResolvedValue({ externalId: 'tg-123' }),
    } as unknown as TelegramNotificationAdapter;

    return {
      dispatcher: new NotificationDispatcherService(prisma, demoPolicy, emailAdapter, telegramAdapter),
      emailAdapter,
      telegramAdapter,
      updateMock,
    };
  };

  it('suppresses outbound email and telegram delivery for the demo tenant', async () => {
    const emailCase = buildDispatcher('clinica-aura');
    await emailCase.dispatcher.dispatch(baseMessage);
    expect(emailCase.emailAdapter.send).not.toHaveBeenCalled();
    expect(emailCase.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'demo-suppressed' }),
      }),
    );

    const tgCase = buildDispatcher('clinica-aura');
    await tgCase.dispatcher.dispatch({ ...baseMessage, channel: 'TELEGRAM' });
    expect(tgCase.telegramAdapter.send).not.toHaveBeenCalled();
    expect(tgCase.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'demo-suppressed' }),
      }),
    );
  });

  it('delivers outbound notifications normally for non-demo tenants', async () => {
    const { dispatcher, emailAdapter, updateMock } = buildDispatcher('clinica-real');
    await dispatcher.dispatch(baseMessage);
    expect(emailAdapter.send).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'email-123' }),
      }),
    );
  });
});
