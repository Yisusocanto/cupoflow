import { describe, expect, it } from 'vitest';
import { computeNextReliabilityScore, isLateCancellation } from './reliability-score';

describe('reliability score domain', () => {
  it('detects late cancellations inside the configured threshold', () => {
    const startsAt = new Date('2026-12-20T15:00:00.000Z');
    const twoHoursBefore = new Date('2026-12-20T13:00:00.000Z');
    const exactBoundary = new Date('2026-12-20T09:00:00.000Z');
    const eightHoursBefore = new Date('2026-12-20T07:00:00.000Z');

    expect(isLateCancellation(startsAt, twoHoursBefore, 6)).toBe(true);
    expect(isLateCancellation(startsAt, exactBoundary, 6)).toBe(false);
    expect(isLateCancellation(startsAt, eightHoursBefore, 6)).toBe(false);
  });

  it('computes score updates clamped between 0 and 100', () => {
    expect(computeNextReliabilityScore(98, 'COMPLETED')).toBe(100);
    expect(computeNextReliabilityScore(80, 'COMPLETED')).toBe(85);
    expect(computeNextReliabilityScore(100, 'LATE_CANCEL')).toBe(85);
    expect(computeNextReliabilityScore(100, 'NO_SHOW')).toBe(65);
    expect(computeNextReliabilityScore(20, 'NO_SHOW')).toBe(0);
  });
});
