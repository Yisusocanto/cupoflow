import {
  calculateAvailableSlots,
  findContiguousFreeWindow,
  getDayOfWeekInTimezone,
  getUtcBoundsForLocalDate,
  isIntervalWithinFreeWindows,
  projectWorkingHoursToUtc,
} from './time-intervals';

describe('availability time intervals domain', () => {
  it('projects local working hours accurately across IANA timezones and DST shifts', () => {
    const bogota = projectWorkingHoursToUtc('2026-12-15', 'America/Bogota', [
      { startLocalTime: '09:00', endLocalTime: '12:00' },
    ]);
    expect(bogota).toEqual([
      {
        startMs: Date.parse('2026-12-15T14:00:00.000Z'),
        endMs: Date.parse('2026-12-15T17:00:00.000Z'),
      },
    ]);

    const nyWinter = projectWorkingHoursToUtc('2026-01-15', 'America/New_York', [
      { startLocalTime: '09:00', endLocalTime: '10:00' },
    ]);
    const nySummer = projectWorkingHoursToUtc('2026-07-15', 'America/New_York', [
      { startLocalTime: '09:00', endLocalTime: '10:00' },
    ]);
    expect(nyWinter[0]?.startMs).toBe(Date.parse('2026-01-15T14:00:00.000Z'));
    expect(nySummer[0]?.startMs).toBe(Date.parse('2026-07-15T13:00:00.000Z'));

    expect(getDayOfWeekInTimezone('2026-12-13', 'America/Bogota')).toBe(0);
    expect(getDayOfWeekInTimezone('2026-12-14', 'America/Bogota')).toBe(1);
    const bounds = getUtcBoundsForLocalDate('2026-12-15', 'America/Bogota');
    expect(bounds).toEqual({
      startMs: Date.parse('2026-12-15T05:00:00.000Z'),
      endMs: Date.parse('2026-12-16T05:00:00.000Z'),
    });
  });

  it('respects lunch breaks, buffers, and adjacent appointments', () => {
    const workingWindows = projectWorkingHoursToUtc('2026-12-15', 'UTC', [
      { startLocalTime: '09:00', endLocalTime: '12:00' },
      { startLocalTime: '13:00', endLocalTime: '15:00' },
    ]);

    const busyIntervals = [
      {
        startMs: Date.parse('2026-12-15T10:00:00.000Z'),
        endMs: Date.parse('2026-12-15T11:00:00.000Z'),
      },
    ];

    const slots = calculateAvailableSlots({
      workingWindows,
      busyIntervals,
      durationMinutes: 45,
      bufferMinutes: 15,
      granularityMinutes: 30,
    });

    expect(slots).toEqual([
      {
        startsAt: '2026-12-15T09:00:00.000Z',
        endsAt: '2026-12-15T09:45:00.000Z',
        blockedEndsAt: '2026-12-15T10:00:00.000Z',
      },
      {
        startsAt: '2026-12-15T11:00:00.000Z',
        endsAt: '2026-12-15T11:45:00.000Z',
        blockedEndsAt: '2026-12-15T12:00:00.000Z',
      },
      {
        startsAt: '2026-12-15T13:00:00.000Z',
        endsAt: '2026-12-15T13:45:00.000Z',
        blockedEndsAt: '2026-12-15T14:00:00.000Z',
      },
      {
        startsAt: '2026-12-15T13:30:00.000Z',
        endsAt: '2026-12-15T14:15:00.000Z',
        blockedEndsAt: '2026-12-15T14:30:00.000Z',
      },
      {
        startsAt: '2026-12-15T14:00:00.000Z',
        endsAt: '2026-12-15T14:45:00.000Z',
        blockedEndsAt: '2026-12-15T15:00:00.000Z',
      },
    ]);
  });

  it('filters slots before minStartUtcMs and validates partial time-off overlaps', () => {
    const workingWindows = projectWorkingHoursToUtc('2026-12-15', 'UTC', [
      { startLocalTime: '09:00', endLocalTime: '12:00' },
    ]);
    const busyIntervals = [
      {
        startMs: Date.parse('2026-12-15T10:15:00.000Z'),
        endMs: Date.parse('2026-12-15T10:45:00.000Z'),
      },
    ];

    const slots = calculateAvailableSlots({
      workingWindows,
      busyIntervals,
      durationMinutes: 30,
      bufferMinutes: 0,
      granularityMinutes: 30,
      minStartUtcMs: Date.parse('2026-12-15T09:30:00.000Z'),
    });

    expect(slots.map((slot) => slot.startsAt)).toEqual([
      '2026-12-15T09:30:00.000Z',
      '2026-12-15T10:45:00.000Z',
      '2026-12-15T11:15:00.000Z',
    ]);

    expect(
      isIntervalWithinFreeWindows(
        Date.parse('2026-12-15T09:30:00.000Z'),
        Date.parse('2026-12-15T10:15:00.000Z'),
        workingWindows,
        busyIntervals,
      ),
    ).toBe(true);

    expect(
      isIntervalWithinFreeWindows(
        Date.parse('2026-12-15T10:00:00.000Z'),
        Date.parse('2026-12-15T10:30:00.000Z'),
        workingWindows,
        busyIntervals,
      ),
    ).toBe(false);
  });

  it('finds the contiguous free window surrounding a cancelled appointment', () => {
    const workingWindows = projectWorkingHoursToUtc('2026-12-15', 'UTC', [
      { startLocalTime: '09:00', endLocalTime: '13:00' },
    ]);
    const remainingBusy = [
      {
        startMs: Date.parse('2026-12-15T09:00:00.000Z'),
        endMs: Date.parse('2026-12-15T10:00:00.000Z'),
      },
      {
        startMs: Date.parse('2026-12-15T11:30:00.000Z'),
        endMs: Date.parse('2026-12-15T13:00:00.000Z'),
      },
    ];

    const window = findContiguousFreeWindow(
      Date.parse('2026-12-15T10:30:00.000Z'),
      Date.parse('2026-12-15T11:30:00.000Z'),
      workingWindows,
      remainingBusy,
    );

    expect(window).toEqual({
      startMs: Date.parse('2026-12-15T10:00:00.000Z'),
      endMs: Date.parse('2026-12-15T11:30:00.000Z'),
    });
  });
});
