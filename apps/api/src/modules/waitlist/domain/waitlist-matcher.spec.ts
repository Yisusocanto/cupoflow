import { findMatchingWaitlistCandidate, type ServiceSlotSpec } from './waitlist-matcher';

describe('waitlist matcher domain', () => {
  const serviceSpecs = new Map<string, ServiceSlotSpec>([
    [
      'svc-45',
      {
        serviceId: 'svc-45',
        durationMinutes: 45,
        bufferMinutes: 15,
        priceCents: 6500,
        currency: 'USD',
      },
    ],
    [
      'svc-30',
      {
        serviceId: 'svc-30',
        durationMinutes: 30,
        bufferMinutes: 10,
        priceCents: 5000,
        currency: 'USD',
      },
    ],
  ]);

  const gapWindow = {
    startMs: Date.parse('2026-12-20T19:00:00.000Z'),
    endMs: Date.parse('2026-12-20T20:00:00.000Z'),
  };

  it('skips candidates whose specialist preference or duration does not fit and picks first valid match', () => {
    const match = findMatchingWaitlistCandidate({
      gapWindow,
      dateStr: '2026-12-20',
      timezone: 'UTC',
      specialistId: 'spec-1',
      serviceSpecs,
      candidates: [
        {
          id: 'entry-wrong-spec',
          customerId: 'cust-1',
          serviceId: 'svc-45',
          preferredSpecialistId: 'spec-2',
          windowStartLocal: '18:00',
          windowEndLocal: '21:00',
          priorityScore: 100,
          createdAt: new Date('2026-12-10T10:00:00.000Z'),
        },
        {
          id: 'entry-too-late',
          customerId: 'cust-2',
          serviceId: 'svc-45',
          preferredSpecialistId: null,
          windowStartLocal: '19:30',
          windowEndLocal: '21:00',
          priorityScore: 95,
          createdAt: new Date('2026-12-10T11:00:00.000Z'),
        },
        {
          id: 'entry-valid',
          customerId: 'cust-3',
          serviceId: 'svc-30',
          preferredSpecialistId: null,
          windowStartLocal: '19:15',
          windowEndLocal: '21:00',
          priorityScore: 90,
          createdAt: new Date('2026-12-10T12:00:00.000Z'),
        },
      ],
    });

    expect(match).not.toBeNull();
    expect(match?.candidate.id).toBe('entry-valid');
    expect(match?.startsAt.toISOString()).toBe('2026-12-20T19:15:00.000Z');
    expect(match?.endsAt.toISOString()).toBe('2026-12-20T19:45:00.000Z');
    expect(match?.blockedEndsAt.toISOString()).toBe('2026-12-20T19:55:00.000Z');
  });

  it('returns null when no candidate fits inside the freed gap', () => {
    const match = findMatchingWaitlistCandidate({
      gapWindow: {
        startMs: Date.parse('2026-12-20T19:00:00.000Z'),
        endMs: Date.parse('2026-12-20T19:30:00.000Z'),
      },
      dateStr: '2026-12-20',
      timezone: 'UTC',
      specialistId: 'spec-1',
      serviceSpecs,
      candidates: [
        {
          id: 'entry-1',
          customerId: 'cust-1',
          serviceId: 'svc-45',
          preferredSpecialistId: 'spec-1',
          windowStartLocal: '18:00',
          windowEndLocal: '21:00',
          priorityScore: 100,
          createdAt: new Date('2026-12-10T10:00:00.000Z'),
        },
      ],
    });

    expect(match).toBeNull();
  });
});
