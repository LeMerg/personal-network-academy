import Dexie, { type Table } from "dexie";

export interface LessonProgressRow {
  lessonId: string;
  status: "in_progress" | "completed";
  startedAt: number;
  completedAt?: number;
  timeSpentSec: number;
}

export interface QuizAnswerRow {
  questionId: string;
  given: string[];
  correct: boolean;
  partial?: boolean;
}

export interface QuizAttemptRow {
  id: string;
  quizId: string;
  lessonId: string;
  date: number;
  answers: QuizAnswerRow[];
  scorePct: number;
}

export interface LabProgressRow {
  labId: string;
  status: "in_progress" | "completed";
  checkedCriteria: string[];
  completedAt?: number;
  timeSpentSec: number;
}

export type XpSource = "lesson" | "quiz" | "lab" | "mission" | "review";

export interface XpEventRow {
  id: string;
  date: number;
  amount: number;
  source: XpSource;
  refId: string;
  label: string;
}

export interface BadgeUnlockRow {
  badgeId: string;
  unlockedAt: number;
}

export interface StudySessionRow {
  id: string;
  startedAt: number;
  seconds: number;
  refId?: string;
}

export interface ReviewCardRow {
  questionId: string;
  quizId: string;
  lessonId: string;
  dueAt: number;
  intervalDays: number;
  ease: number;
  lapses: number;
  reps: number;
}

export interface NoteRow {
  id: string;
  refId: string;
  markdown: string;
  updatedAt: number;
}

export interface MetaRow {
  key: string;
  value: unknown;
}

export class PnaDb extends Dexie {
  lessonProgress!: Table<LessonProgressRow, string>;
  quizAttempts!: Table<QuizAttemptRow, string>;
  labProgress!: Table<LabProgressRow, string>;
  xpEvents!: Table<XpEventRow, string>;
  badgesUnlocked!: Table<BadgeUnlockRow, string>;
  studySessions!: Table<StudySessionRow, string>;
  reviewCards!: Table<ReviewCardRow, string>;
  notes!: Table<NoteRow, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super("personal-network-academy");
    this.version(1).stores({
      lessonProgress: "lessonId",
      quizAttempts: "id, quizId, lessonId, date",
      labProgress: "labId",
      xpEvents: "id, date, source",
      badgesUnlocked: "badgeId",
      studySessions: "id, startedAt, refId",
      reviewCards: "questionId, dueAt, lessonId",
      notes: "id, refId",
      meta: "key",
    });
    this.on("populate", () => {
      void this.meta.bulkAdd([
        { key: "schemaVersion", value: 1 },
        { key: "dailyGoalMinutes", value: 30 },
        { key: "reviewsDone", value: 0 },
      ]);
    });
  }
}

export const db = new PnaDb();

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row === undefined ? fallback : (row.value as T);
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

export function uid(): string {
  return crypto.randomUUID();
}
