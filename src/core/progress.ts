import type { Manifest, ModuleEntry } from "./content/schemas";

export interface ProgressInputs {
  completedLessons: Set<string>;
  inProgressLessons: Set<string>;
  /** Meilleur score de quiz par leçon, 0-1. */
  bestQuizByLesson: Map<string, number>;
  completedLabs: Set<string>;
}

export const EMPTY_INPUTS: ProgressInputs = {
  completedLessons: new Set(),
  inProgressLessons: new Set(),
  bestQuizByLesson: new Map(),
  completedLabs: new Set(),
};

/**
 * Progression par compétence, 0-100.
 * Chaque leçon/lab contribue au prorata de son poids ; la valeur d'une leçon
 * combine sa complétion (60 %) et la maîtrise de son quiz (40 %).
 */
export function computeSkillProgress(
  manifest: Manifest,
  inputs: ProgressInputs,
): Map<string, number> {
  const weightBySkill = new Map<string, number>();
  const valueBySkill = new Map<string, number>();

  const add = (skillId: string, weight: number, value: number) => {
    weightBySkill.set(skillId, (weightBySkill.get(skillId) ?? 0) + weight);
    valueBySkill.set(skillId, (valueBySkill.get(skillId) ?? 0) + weight * value);
  };

  for (const module of manifest.modules) {
    for (const lesson of module.lessons) {
      const done = inputs.completedLessons.has(lesson.id) ? 1 : 0;
      const started = inputs.inProgressLessons.has(lesson.id) ? 0.15 : 0;
      const completion = Math.max(done, started);
      let value: number;
      if (lesson.quiz) {
        const mastery = inputs.bestQuizByLesson.get(lesson.id) ?? 0;
        value = 0.6 * completion + 0.4 * mastery;
      } else {
        value = completion;
      }
      for (const skill of lesson.skills) add(skill.id, skill.weight, value);
    }
  }

  for (const lab of manifest.labs) {
    const done = inputs.completedLabs.has(lab.id) ? 1 : 0;
    for (const skillId of lab.skillIds) add(skillId, 0.8, done);
  }

  const result = new Map<string, number>();
  for (const [skillId, weight] of weightBySkill) {
    const value = valueBySkill.get(skillId) ?? 0;
    result.set(skillId, Math.round((value / weight) * 100));
  }
  return result;
}

export function moduleProgressPct(module: ModuleEntry, completedLessons: Set<string>): number {
  if (module.lessons.length === 0) return 0;
  const done = module.lessons.filter((l) => completedLessons.has(l.id)).length;
  return Math.round((done / module.lessons.length) * 100);
}

export function globalProgressPct(manifest: Manifest, completedLessons: Set<string>): number {
  const lessons = manifest.modules.flatMap((m) => m.lessons);
  if (lessons.length === 0) return 0;
  const done = lessons.filter((l) => completedLessons.has(l.id)).length;
  return Math.round((done / lessons.length) * 100);
}

/** Série de jours consécutifs avec activité, se terminant aujourd'hui ou hier. */
export function computeStreak(activityDays: Set<string>, todayKey: string): number {
  const toDate = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const dayBefore = (key: string) => {
    const date = toDate(key);
    date.setDate(date.getDate() - 1);
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${mm}-${dd}`;
  };

  let cursor = todayKey;
  if (!activityDays.has(cursor)) {
    cursor = dayBefore(cursor);
    if (!activityDays.has(cursor)) return 0;
  }
  let streak = 0;
  while (activityDays.has(cursor)) {
    streak += 1;
    cursor = dayBefore(cursor);
  }
  return streak;
}
