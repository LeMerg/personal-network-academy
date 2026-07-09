import type { BadgeDef, BadgeRule } from "./content/schemas";

export interface BadgeStats {
  lessonsCompleted: number;
  labsCompleted: number;
  perfectQuizzes: number;
  totalXp: number;
  streakDays: number;
  reviewsDone: number;
  skillPct: Map<string, number>;
}

function ruleSatisfied(rule: BadgeRule, stats: BadgeStats): boolean {
  switch (rule.type) {
    case "lessons_completed":
      return stats.lessonsCompleted >= rule.count;
    case "labs_completed":
      return stats.labsCompleted >= rule.count;
    case "quiz_perfect":
      return stats.perfectQuizzes >= rule.count;
    case "xp_reached":
      return stats.totalXp >= rule.amount;
    case "streak":
      return stats.streakDays >= rule.days;
    case "skill_completed":
      return (stats.skillPct.get(rule.skillId) ?? 0) >= 100;
    case "reviews_done":
      return stats.reviewsDone >= rule.count;
  }
}

export function evaluateBadges(defs: BadgeDef[], stats: BadgeStats): string[] {
  return defs.filter((def) => ruleSatisfied(def.rule, stats)).map((def) => def.id);
}

export function ruleLabel(rule: BadgeRule): string {
  switch (rule.type) {
    case "lessons_completed":
      return rule.count === 1 ? "Terminer une leçon" : `Terminer ${rule.count} leçons`;
    case "labs_completed":
      return rule.count === 1 ? "Réussir un laboratoire" : `Réussir ${rule.count} laboratoires`;
    case "quiz_perfect":
      return rule.count === 1 ? "Un quiz à 100 %" : `${rule.count} quiz à 100 %`;
    case "xp_reached":
      return `Atteindre ${rule.amount.toLocaleString("fr-FR")} XP`;
    case "streak":
      return `Étudier ${rule.days} jours d'affilée`;
    case "skill_completed":
      return "Maîtriser une compétence à 100 %";
    case "reviews_done":
      return `Réussir ${rule.count} révisions`;
  }
}
