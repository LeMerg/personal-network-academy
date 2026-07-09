import type { Question } from "./content/schemas";

export interface AnswerRecord {
  questionId: string;
  given: string[];
  correct: boolean;
  /** Question ouverte auto-évaluée « partiellement juste » (compte 0,5). */
  partial?: boolean;
}

export function isMcqCorrect(correct: string[], given: string[]): boolean {
  if (correct.length !== given.length) return false;
  const set = new Set(correct);
  return given.every((g) => set.has(g));
}

export function gradeClosedQuestion(question: Question, given: string[]): boolean {
  if (question.type === "mcq") return isMcqCorrect(question.correct, given);
  if (question.type === "truefalse") return given[0] === String(question.answer);
  throw new Error("Les questions ouvertes sont auto-évaluées.");
}

/** Score 0-100, les réponses partielles comptent 0,5. */
export function scoreAttempt(answers: AnswerRecord[]): number {
  if (answers.length === 0) return 0;
  const points = answers.reduce((sum, a) => sum + (a.correct ? 1 : a.partial ? 0.5 : 0), 0);
  return Math.round((points / answers.length) * 100);
}
