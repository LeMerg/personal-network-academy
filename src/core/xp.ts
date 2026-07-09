import type { Level } from "./content/schemas";

export interface LevelInfo {
  current: Level;
  next: Level | null;
  /** Progression vers le prochain niveau, 0-100. */
  progressPct: number;
}

export function levelFromXp(levels: Level[], totalXp: number): LevelInfo {
  const sorted = [...levels].sort((a, b) => a.minXp - b.minXp);
  let current = sorted[0];
  let next: Level | null = null;
  for (const lvl of sorted) {
    if (totalXp >= lvl.minXp) {
      current = lvl;
    } else {
      next = lvl;
      break;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((totalXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, progressPct };
}
