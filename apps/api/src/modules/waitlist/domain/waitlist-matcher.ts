import { DateTime } from 'luxon';
import type { TimeInterval } from '../../availability/domain/time-intervals';

export interface ServiceSlotSpec {
  serviceId: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
  currency: string;
}

export interface WaitlistCandidateInput {
  id: string;
  customerId: string;
  serviceId: string;
  preferredSpecialistId: string | null;
  windowStartLocal: string;
  windowEndLocal: string;
  priorityScore: number;
  createdAt: Date;
}

export interface WaitlistMatchResult<TCandidate extends WaitlistCandidateInput> {
  candidate: TCandidate;
  startsAt: Date;
  endsAt: Date;
  blockedEndsAt: Date;
  priceCentsSnapshot: number;
  currency: string;
}

export interface FindMatchingWaitlistParams<TCandidate extends WaitlistCandidateInput> {
  gapWindow: TimeInterval;
  dateStr: string;
  timezone: string;
  specialistId: string;
  serviceSpecs: ReadonlyMap<string, ServiceSlotSpec>;
  candidates: readonly TCandidate[];
}

export function findMatchingWaitlistCandidate<TCandidate extends WaitlistCandidateInput>(
  params: FindMatchingWaitlistParams<TCandidate>,
): WaitlistMatchResult<TCandidate> | null {
  const { gapWindow, dateStr, timezone, specialistId, serviceSpecs, candidates } = params;

  for (const candidate of candidates) {
    if (
      candidate.preferredSpecialistId !== null &&
      candidate.preferredSpecialistId !== specialistId
    ) {
      continue;
    }

    const spec = serviceSpecs.get(candidate.serviceId);
    if (!spec) {
      continue;
    }

    const windowStart = DateTime.fromISO(`${dateStr}T${candidate.windowStartLocal}`, {
      zone: timezone,
    });
    const windowEnd = DateTime.fromISO(`${dateStr}T${candidate.windowEndLocal}`, {
      zone: timezone,
    });
    if (!windowStart.isValid || !windowEnd.isValid) {
      continue;
    }

    const windowStartMs = windowStart.toMillis();
    const windowEndMs = windowEnd.toMillis();
    if (windowStartMs >= windowEndMs) {
      continue;
    }

    const offerStartMs = Math.max(gapWindow.startMs, windowStartMs);
    const limitEndMs = Math.min(gapWindow.endMs, windowEndMs);

    const durationMs = spec.durationMinutes * 60_000;
    const totalBlockedMs = (spec.durationMinutes + spec.bufferMinutes) * 60_000;

    if (offerStartMs + totalBlockedMs <= limitEndMs) {
      return {
        candidate,
        startsAt: new Date(offerStartMs),
        endsAt: new Date(offerStartMs + durationMs),
        blockedEndsAt: new Date(offerStartMs + totalBlockedMs),
        priceCentsSnapshot: spec.priceCents,
        currency: spec.currency,
      };
    }
  }

  return null;
}
