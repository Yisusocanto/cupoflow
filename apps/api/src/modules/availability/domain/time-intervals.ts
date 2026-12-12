import { DateTime } from 'luxon';

export interface TimeInterval {
  startMs: number;
  endMs: number;
}

export interface LocalWorkingBlock {
  startLocalTime: string;
  endLocalTime: string;
}

export interface ComputedSlot {
  startsAt: string;
  endsAt: string;
  blockedEndsAt: string;
}

export interface CalculateAvailableSlotsParams {
  workingWindows: readonly TimeInterval[];
  busyIntervals: readonly TimeInterval[];
  durationMinutes: number;
  bufferMinutes: number;
  granularityMinutes: number;
  minStartUtcMs?: number;
}

function parseLocalDate(dateStr: string, timezone: string): DateTime {
  const dt = DateTime.fromISO(dateStr, { zone: timezone });
  if (!dt.isValid) {
    throw new Error(`Invalid date or timezone: ${dateStr} (${timezone})`);
  }
  return dt.startOf('day');
}

export function getDayOfWeekInTimezone(dateStr: string, timezone: string): number {
  const dt = parseLocalDate(dateStr, timezone);
  return dt.weekday % 7;
}

export function getUtcBoundsForLocalDate(dateStr: string, timezone: string): TimeInterval {
  const start = parseLocalDate(dateStr, timezone);
  const end = start.plus({ days: 1 });
  return {
    startMs: start.toMillis(),
    endMs: end.toMillis(),
  };
}

export function projectWorkingHoursToUtc(
  dateStr: string,
  timezone: string,
  workingBlocks: readonly LocalWorkingBlock[],
): TimeInterval[] {
  parseLocalDate(dateStr, timezone);
  const projected: TimeInterval[] = [];

  for (const block of workingBlocks) {
    const start = DateTime.fromISO(`${dateStr}T${block.startLocalTime}`, { zone: timezone });
    const end = DateTime.fromISO(`${dateStr}T${block.endLocalTime}`, { zone: timezone });
    if (!start.isValid || !end.isValid) {
      throw new Error(`Invalid local working hours: ${block.startLocalTime}-${block.endLocalTime}`);
    }
    const startMs = start.toMillis();
    const endMs = end.toMillis();
    if (startMs < endMs) {
      projected.push({ startMs, endMs });
    }
  }

  return mergeIntervals(projected);
}

export function mergeIntervals(intervals: readonly TimeInterval[]): TimeInterval[] {
  const valid = intervals
    .filter((interval) => interval.startMs < interval.endMs)
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);

  const merged: TimeInterval[] = [];
  for (const current of valid) {
    const previous = merged[merged.length - 1];
    if (!previous || current.startMs > previous.endMs) {
      merged.push({ startMs: current.startMs, endMs: current.endMs });
    } else if (current.endMs > previous.endMs) {
      previous.endMs = current.endMs;
    }
  }
  return merged;
}

export function subtractIntervals(
  baseIntervals: readonly TimeInterval[],
  busyIntervals: readonly TimeInterval[],
): TimeInterval[] {
  const normalizedBase = mergeIntervals(baseIntervals);
  const normalizedBusy = mergeIntervals(busyIntervals);
  if (normalizedBusy.length === 0) {
    return normalizedBase;
  }

  const free: TimeInterval[] = [];
  for (const base of normalizedBase) {
    let cursor = base.startMs;

    for (const busy of normalizedBusy) {
      if (busy.endMs <= cursor) {
        continue;
      }
      if (busy.startMs >= base.endMs) {
        break;
      }
      if (busy.startMs > cursor) {
        free.push({ startMs: cursor, endMs: busy.startMs });
      }
      cursor = Math.max(cursor, busy.endMs);
      if (cursor >= base.endMs) {
        break;
      }
    }

    if (cursor < base.endMs) {
      free.push({ startMs: cursor, endMs: base.endMs });
    }
  }

  return free;
}

export function calculateAvailableSlots(params: CalculateAvailableSlotsParams): ComputedSlot[] {
  const {
    workingWindows,
    busyIntervals,
    durationMinutes,
    bufferMinutes,
    granularityMinutes,
    minStartUtcMs,
  } = params;

  const durationMs = durationMinutes * 60_000;
  const totalBlockedMs = (durationMinutes + bufferMinutes) * 60_000;
  const stepMs = granularityMinutes * 60_000;
  if (durationMs <= 0 || totalBlockedMs <= 0 || stepMs <= 0) {
    return [];
  }

  const freeWindows = subtractIntervals(workingWindows, busyIntervals);
  const slots: ComputedSlot[] = [];

  for (const window of freeWindows) {
    let cursor = window.startMs;
    while (cursor + totalBlockedMs <= window.endMs) {
      if (minStartUtcMs === undefined || cursor >= minStartUtcMs) {
        slots.push({
          startsAt: new Date(cursor).toISOString(),
          endsAt: new Date(cursor + durationMs).toISOString(),
          blockedEndsAt: new Date(cursor + totalBlockedMs).toISOString(),
        });
      }
      cursor += stepMs;
    }
  }

  return slots;
}

export function isIntervalWithinFreeWindows(
  startMs: number,
  endMs: number,
  workingWindows: readonly TimeInterval[],
  busyIntervals: readonly TimeInterval[],
): boolean {
  if (startMs >= endMs) {
    return false;
  }
  const freeWindows = subtractIntervals(workingWindows, busyIntervals);
  return freeWindows.some((window) => window.startMs <= startMs && endMs <= window.endMs);
}

export function findContiguousFreeWindow(
  targetStartMs: number,
  targetEndMs: number,
  workingWindows: readonly TimeInterval[],
  busyIntervals: readonly TimeInterval[],
): TimeInterval | null {
  const freeWindows = subtractIntervals(workingWindows, busyIntervals);
  const containing = freeWindows.find(
    (window) => window.startMs <= targetStartMs && targetEndMs <= window.endMs,
  );
  if (containing) {
    return containing;
  }

  const overlapping = freeWindows.find(
    (window) => window.startMs < targetEndMs && window.endMs > targetStartMs,
  );
  return overlapping ?? null;
}
