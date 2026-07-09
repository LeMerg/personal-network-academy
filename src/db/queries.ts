import { db, getMeta } from "./db";
import { EMPTY_INPUTS, type ProgressInputs } from "@/core/progress";
import { dayKey } from "@/lib/format";

/** Reconstruit les entrées du calcul de progression depuis la base. À utiliser dans un useLiveQuery. */
export async function getProgressInputs(): Promise<ProgressInputs> {
  const [lessonRows, attemptRows, labRows] = await Promise.all([
    db.lessonProgress.toArray(),
    db.quizAttempts.toArray(),
    db.labProgress.toArray(),
  ]);

  const inputs: ProgressInputs = {
    completedLessons: new Set(),
    inProgressLessons: new Set(),
    bestQuizByLesson: new Map(),
    completedLabs: new Set(),
  };

  for (const row of lessonRows) {
    if (row.status === "completed") inputs.completedLessons.add(row.lessonId);
    else inputs.inProgressLessons.add(row.lessonId);
  }
  for (const attempt of attemptRows) {
    const best = inputs.bestQuizByLesson.get(attempt.lessonId) ?? 0;
    inputs.bestQuizByLesson.set(attempt.lessonId, Math.max(best, attempt.scorePct / 100));
  }
  for (const row of labRows) {
    if (row.status === "completed") inputs.completedLabs.add(row.labId);
  }
  return inputs;
}

export { EMPTY_INPUTS };

/** Jours (clés YYYY-MM-DD) ayant eu une activité — sessions d'étude ou gains d'XP. */
export async function getActivityDays(): Promise<Set<string>> {
  const [sessions, events] = await Promise.all([
    db.studySessions.toArray(),
    db.xpEvents.toArray(),
  ]);
  const days = new Set<string>();
  for (const s of sessions) days.add(dayKey(s.startedAt));
  for (const e of events) days.add(dayKey(e.date));
  return days;
}

export async function getTotalXp(): Promise<number> {
  const events = await db.xpEvents.toArray();
  return events.reduce((sum, e) => sum + e.amount, 0);
}

export async function getDueReviewCount(now = Date.now()): Promise<number> {
  return db.reviewCards.where("dueAt").belowOrEqual(now).count();
}

export async function getSecondsToday(): Promise<number> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const sessions = await db.studySessions.where("startedAt").aboveOrEqual(start.getTime()).toArray();
  return sessions.reduce((sum, s) => sum + s.seconds, 0);
}

export async function getReviewsDone(): Promise<number> {
  return getMeta("reviewsDone", 0);
}
