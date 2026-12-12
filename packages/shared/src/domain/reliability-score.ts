export const INITIAL_RELIABILITY_SCORE = 100;
export const MIN_RELIABILITY_SCORE = 0;
export const MAX_RELIABILITY_SCORE = 100;
export const COMPLETED_SCORE_BONUS = 5;
export const LATE_CANCEL_SCORE_PENALTY = 15;
export const NO_SHOW_SCORE_PENALTY = 35;

export type ReliabilityEvent = 'COMPLETED' | 'LATE_CANCEL' | 'NO_SHOW';

export function isLateCancellation(
  startsAt: Date,
  cancelledAt: Date,
  lateCancelHours: number,
): boolean {
  const diffMs = startsAt.getTime() - cancelledAt.getTime();
  return diffMs > 0 && diffMs < lateCancelHours * 3_600_000;
}

export function computeNextReliabilityScore(
  currentScore: number,
  event: ReliabilityEvent,
): number {
  let nextScore = currentScore;

  if (event === 'COMPLETED') {
    nextScore += COMPLETED_SCORE_BONUS;
  } else if (event === 'LATE_CANCEL') {
    nextScore -= LATE_CANCEL_SCORE_PENALTY;
  } else {
    nextScore -= NO_SHOW_SCORE_PENALTY;
  }

  return Math.max(MIN_RELIABILITY_SCORE, Math.min(MAX_RELIABILITY_SCORE, nextScore));
}
