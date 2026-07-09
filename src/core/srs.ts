export type ReviewGrade = "again" | "good" | "easy";

export interface SrsState {
  intervalDays: number;
  ease: number;
  lapses: number;
  reps: number;
}

export interface SrsResult extends SrsState {
  dueAt: number;
}

export const NEW_CARD: SrsState = { intervalDays: 0, ease: 2.5, lapses: 0, reps: 0 };

const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

/** SM-2 simplifié : trois réponses possibles, intervalles en jours. */
export function scheduleNext(state: SrsState, grade: ReviewGrade, now = Date.now()): SrsResult {
  const reps = state.reps + 1;
  if (grade === "again") {
    return {
      intervalDays: 0,
      ease: Math.max(1.3, state.ease - 0.2),
      lapses: state.lapses + 1,
      reps,
      dueAt: now + TEN_MIN_MS,
    };
  }
  if (grade === "good") {
    const intervalDays = state.intervalDays < 1 ? 1 : Math.round(state.intervalDays * state.ease);
    return { intervalDays, ease: state.ease, lapses: state.lapses, reps, dueAt: now + intervalDays * DAY_MS };
  }
  const ease = state.ease + 0.15;
  const intervalDays = state.intervalDays < 1 ? 3 : Math.round(state.intervalDays * ease * 1.3);
  return { intervalDays, ease, lapses: state.lapses, reps, dueAt: now + intervalDays * DAY_MS };
}
