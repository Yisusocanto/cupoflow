import type { DemoPolicyService } from '../database/demo-policy.service';
import type { PrismaService } from '../database/prisma.service';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import type { NotificationMessage, NotificationTransport } from './notification-transport.port';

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

    const emailTransport: NotificationTransport = {
      channel: 'EMAIL',
      send: jest.fn().mockResolvedValue({ externalId: 'email-123' }),
    };

    const telegramTransport: NotificationTransport = {
      channel: 'TELEGRAM',
      send: jest.fn().mockResolvedValue({ externalId: 'tg-123' }),
    };

    return {
      dispatcher: new NotificationDispatcherService(
        prisma,
        demoPolicy,
        emailTransport,
        telegramTransport,
      ),
      emailTransport,
      telegramTransport,
      updateMock,
    };
  };

  it('suppresses outbound email and telegram delivery for the demo tenant', async () => {
    const emailCase = buildDispatcher('clinica-aura');
    await emailCase.dispatcher.dispatch(baseMessage);
    expect(emailCase.emailTransport.send).not.toHaveBeenCalled();
    expect(emailCase.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'demo-suppressed' }),
      }),
    );

    const tgCase = buildDispatcher('clinica-aura');
    await tgCase.dispatcher.dispatch({ ...baseMessage, channel: 'TELEGRAM' });
    expect(tgCase.telegramTransport.send).not.toHaveBeenCalled();
    expect(tgCase.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'demo-suppressed' }),
      }),
    );
  });

  it('delivers outbound notifications normally for non-demo tenants', async () => {
    const { dispatcher, emailTransport, updateMock } = buildDispatcher('clinica-real');
    await dispatcher.dispatch(baseMessage);
    expect(emailTransport.send).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT', externalId: 'email-123' }),
      }),
    );
  });
});
