import { describe, expect, it } from 'vitest';
import {
  createTimeOffBlockSchema,
  replaceWorkingHoursSchema,
  workingHourBlockSchema,
} from './catalog.schema';

describe('catalog schemas', () => {
  it('accepts non-overlapping working hour blocks on the same day', () => {
    const result = replaceWorkingHoursSchema.safeParse({
      blocks: [
        { dayOfWeek: 1, startLocalTime: '09:00', endLocalTime: '13:00' },
        { dayOfWeek: 1, startLocalTime: '14:00', endLocalTime: '18:00' },
      ],
    });

    expect(result.success).toBe(true);
  });

  it('rejects overlapping working hour blocks on the same day', () => {
    const result = replaceWorkingHoursSchema.safeParse({
      blocks: [
        { dayOfWeek: 2, startLocalTime: '09:00', endLocalTime: '13:00' },
        { dayOfWeek: 2, startLocalTime: '12:30', endLocalTime: '17:00' },
      ],
    });

    expect(result.success).toBe(false);
  });

  it('rejects invalid time formats or inverted ranges', () => {
    expect(
      workingHourBlockSchema.safeParse({
        dayOfWeek: 1,
        startLocalTime: '14:00',
        endLocalTime: '13:00',
      }).success,
    ).toBe(false);

    expect(
      workingHourBlockSchema.safeParse({
        dayOfWeek: 1,
        startLocalTime: '25:00',
        endLocalTime: '26:00',
      }).success,
    ).toBe(false);

    expect(
      createTimeOffBlockSchema.safeParse({
        startsAt: '2026-12-20T15:00:00.000Z',
        endsAt: '2026-12-20T14:00:00.000Z',
      }).success,
    ).toBe(false);
  });
});
