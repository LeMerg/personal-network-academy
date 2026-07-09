import { db } from "./db";
import { getProgressInputs, getActivityDays, getTotalXp, getReviewsDone } from "./queries";
import { evaluateBadges, type BadgeStats } from "@/core/badges";
import { computeSkillProgress, computeStreak } from "@/core/progress";
import type { Manifest } from "@/core/content/schemas";
import { dayKey } from "@/lib/format";
import { toast } from "@/lib/toast";

/** Évalue toutes les règles de badges et débloque les nouveaux. À appeler après chaque action notable. */
export async function checkBadges(manifest: Manifest): Promise<void> {
  const [inputs, activityDays, totalXp, reviewsDone, attempts, unlocked] = await Promise.all([
    getProgressInputs(),
    getActivityDays(),
    getTotalXp(),
    getReviewsDone(),
    db.quizAttempts.toArray(),
    db.badgesUnlocked.toArray(),
  ]);

  const perfectQuizIds = new Set(
    attempts.filter((a) => a.scorePct === 100).map((a) => a.quizId),
  );

  const stats: BadgeStats = {
    lessonsCompleted: inputs.completedLessons.size,
    labsCompleted: inputs.completedLabs.size,
    perfectQuizzes: perfectQuizIds.size,
    totalXp,
    streakDays: computeStreak(activityDays, dayKey(Date.now())),
    reviewsDone,
    skillPct: computeSkillProgress(manifest, inputs),
  };

  const satisfied = evaluateBadges(manifest.badges, stats);
  const unlockedIds = new Set(unlocked.map((b) => b.badgeId));
  const newlyUnlocked = satisfied.filter((id) => !unlockedIds.has(id));

  for (const badgeId of newlyUnlocked) {
    await db.badgesUnlocked.add({ badgeId, unlockedAt: Date.now() });
    const def = manifest.badges.find((b) => b.id === badgeId);
    if (def) toast(`Succès débloqué : ${def.name}`, "badge");
  }
}
