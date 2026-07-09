import { db, getMeta, setMeta, uid, type XpSource } from "./db";
import type { LessonEntry, Quiz, LabEntry } from "@/core/content/schemas";
import type { AnswerRecord } from "@/core/quiz";
import { scheduleNext, NEW_CARD } from "@/core/srs";
import { toast } from "@/lib/toast";

export async function awardXp(
  amount: number,
  source: XpSource,
  refId: string,
  label: string,
): Promise<void> {
  if (amount <= 0) return;
  await db.xpEvents.add({ id: uid(), date: Date.now(), amount, source, refId, label });
  toast(`+${amount} XP — ${label}`, "xp");
}

export async function ensureLessonStarted(lessonId: string): Promise<void> {
  const existing = await db.lessonProgress.get(lessonId);
  if (!existing) {
    await db.lessonProgress.add({
      lessonId,
      status: "in_progress",
      startedAt: Date.now(),
      timeSpentSec: 0,
    });
  }
}

export async function completeLesson(lesson: LessonEntry): Promise<boolean> {
  const existing = await db.lessonProgress.get(lesson.id);
  if (existing?.status === "completed") return false;
  await db.lessonProgress.put({
    lessonId: lesson.id,
    status: "completed",
    startedAt: existing?.startedAt ?? Date.now(),
    completedAt: Date.now(),
    timeSpentSec: existing?.timeSpentSec ?? 0,
  });
  await awardXp(lesson.xp, "lesson", lesson.id, `Leçon « ${lesson.title} »`);
  return true;
}

export async function addStudyTime(refId: string, seconds: number): Promise<void> {
  const rounded = Math.round(seconds);
  if (rounded < 5) return;
  await db.studySessions.add({
    id: uid(),
    startedAt: Date.now() - rounded * 1000,
    seconds: rounded,
    refId,
  });
  const lesson = await db.lessonProgress.get(refId);
  if (lesson) {
    await db.lessonProgress.update(refId, { timeSpentSec: lesson.timeSpentSec + rounded });
    return;
  }
  const lab = await db.labProgress.get(refId);
  if (lab) {
    await db.labProgress.update(refId, { timeSpentSec: lab.timeSpentSec + rounded });
  }
}

/** Enregistre une tentative, crée/avance les cartes de révision, attribue l'XP sur amélioration du meilleur score. */
export async function saveQuizAttempt(
  lesson: LessonEntry,
  quiz: Quiz,
  answers: AnswerRecord[],
  scorePct: number,
): Promise<number> {
  const previous = await db.quizAttempts.where("quizId").equals(quiz.id).toArray();
  const previousBest = previous.reduce((max, a) => Math.max(max, a.scorePct), 0);

  await db.quizAttempts.add({
    id: uid(),
    quizId: quiz.id,
    lessonId: lesson.id,
    date: Date.now(),
    answers,
    scorePct,
  });

  for (const answer of answers) {
    const card = await db.reviewCards.get(answer.questionId);
    if (!answer.correct) {
      const base = card ?? { ...NEW_CARD, questionId: answer.questionId };
      await db.reviewCards.put({
        questionId: answer.questionId,
        quizId: quiz.id,
        lessonId: lesson.id,
        dueAt: Date.now(),
        intervalDays: 0,
        ease: Math.max(1.3, base.ease - (card ? 0.2 : 0)),
        lapses: card ? card.lapses + 1 : 0,
        reps: card?.reps ?? 0,
      });
    } else if (card) {
      const next = scheduleNext(card, "good");
      await db.reviewCards.update(answer.questionId, {
        dueAt: next.dueAt,
        intervalDays: next.intervalDays,
        ease: next.ease,
        reps: next.reps,
      });
    }
  }

  const gained = Math.round((quiz.xp * Math.max(0, scorePct - previousBest)) / 100);
  if (gained > 0) await awardXp(gained, "quiz", quiz.id, `Quiz « ${lesson.title} »`);
  return gained;
}

export async function toggleLabCriterion(labId: string, criterionId: string): Promise<void> {
  const existing = await db.labProgress.get(labId);
  if (!existing) {
    await db.labProgress.add({
      labId,
      status: "in_progress",
      checkedCriteria: [criterionId],
      timeSpentSec: 0,
    });
    return;
  }
  const checked = existing.checkedCriteria.includes(criterionId)
    ? existing.checkedCriteria.filter((c) => c !== criterionId)
    : [...existing.checkedCriteria, criterionId];
  await db.labProgress.update(labId, { checkedCriteria: checked });
}

export async function completeLab(lab: LabEntry): Promise<boolean> {
  const existing = await db.labProgress.get(lab.id);
  if (existing?.status === "completed") return false;
  await db.labProgress.put({
    labId: lab.id,
    status: "completed",
    checkedCriteria: existing?.checkedCriteria ?? [],
    completedAt: Date.now(),
    timeSpentSec: existing?.timeSpentSec ?? 0,
  });
  const source = lab.kind === "mission" ? "mission" : "lab";
  const label = lab.kind === "mission" ? `Mission « ${lab.title} »` : `Lab « ${lab.title} »`;
  await awardXp(lab.xp, source, lab.id, label);
  return true;
}

export async function saveNote(refId: string, markdown: string): Promise<void> {
  const id = `note-${refId}`;
  await db.notes.put({ id, refId, markdown, updatedAt: Date.now() });
}

export async function gradeReviewCard(
  questionId: string,
  grade: "again" | "good" | "easy",
): Promise<void> {
  const card = await db.reviewCards.get(questionId);
  if (!card) return;
  const next = scheduleNext(card, grade);
  await db.reviewCards.update(questionId, {
    dueAt: next.dueAt,
    intervalDays: next.intervalDays,
    ease: next.ease,
    lapses: next.lapses,
    reps: next.reps,
  });
  if (grade !== "again") {
    const done = await getMeta("reviewsDone", 0);
    await setMeta("reviewsDone", done + 1);
    await awardXp(2, "review", questionId, "Révision réussie");
  }
}
