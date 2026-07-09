import { describe, it, expect } from "vitest";
import { levelFromXp } from "../xp";
import { scheduleNext, NEW_CARD } from "../srs";
import { isMcqCorrect, scoreAttempt } from "../quiz";
import { computeStreak, computeSkillProgress } from "../progress";
import type { Manifest } from "../content/schemas";

const LEVELS = [
  { level: 1, name: "Novice", minXp: 0 },
  { level: 2, name: "Curieux", minXp: 100 },
  { level: 3, name: "Apprenti", minXp: 250 },
];

describe("levelFromXp", () => {
  it("retourne le premier niveau à 0 XP", () => {
    const info = levelFromXp(LEVELS, 0);
    expect(info.current.level).toBe(1);
    expect(info.next?.level).toBe(2);
    expect(info.progressPct).toBe(0);
  });

  it("franchit les seuils exacts", () => {
    expect(levelFromXp(LEVELS, 99).current.level).toBe(1);
    expect(levelFromXp(LEVELS, 100).current.level).toBe(2);
    expect(levelFromXp(LEVELS, 250).current.level).toBe(3);
  });

  it("plafonne au dernier niveau", () => {
    const info = levelFromXp(LEVELS, 9999);
    expect(info.current.level).toBe(3);
    expect(info.next).toBeNull();
    expect(info.progressPct).toBe(100);
  });
});

describe("scheduleNext (répétition espacée)", () => {
  const now = 1_700_000_000_000;

  it("nouvelle carte réussie → revue à 1 jour", () => {
    const result = scheduleNext(NEW_CARD, "good", now);
    expect(result.intervalDays).toBe(1);
    expect(result.dueAt).toBe(now + 86_400_000);
  });

  it("les intervalles croissent avec les réussites", () => {
    let state = scheduleNext(NEW_CARD, "good", now);
    const second = scheduleNext(state, "good", now);
    expect(second.intervalDays).toBeGreaterThan(state.intervalDays);
  });

  it("un oubli réinitialise l'intervalle et pénalise la facilité", () => {
    const mature = { intervalDays: 10, ease: 2.5, lapses: 0, reps: 4 };
    const result = scheduleNext(mature, "again", now);
    expect(result.intervalDays).toBe(0);
    expect(result.ease).toBeLessThan(2.5);
    expect(result.lapses).toBe(1);
    expect(result.dueAt - now).toBeLessThan(3_600_000);
  });

  it("la facilité ne descend jamais sous 1,3", () => {
    let state = { intervalDays: 0, ease: 1.35, lapses: 0, reps: 0 };
    const result = scheduleNext(state, "again", now);
    expect(result.ease).toBe(1.3);
  });
});

describe("quiz", () => {
  it("QCM : égalité d'ensembles, pas d'ordre", () => {
    expect(isMcqCorrect(["a", "c"], ["c", "a"])).toBe(true);
    expect(isMcqCorrect(["a", "c"], ["a"])).toBe(false);
    expect(isMcqCorrect(["a"], ["a", "b"])).toBe(false);
  });

  it("le score compte les partiels à 0,5", () => {
    const score = scoreAttempt([
      { questionId: "1", given: [], correct: true },
      { questionId: "2", given: [], correct: false, partial: true },
      { questionId: "3", given: [], correct: false },
      { questionId: "4", given: [], correct: true },
    ]);
    expect(score).toBe(63);
  });
});

describe("computeStreak", () => {
  it("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    const days = new Set(["2026-07-07", "2026-07-08", "2026-07-09"]);
    expect(computeStreak(days, "2026-07-09")).toBe(3);
  });

  it("tolère « pas encore étudié aujourd'hui »", () => {
    const days = new Set(["2026-07-07", "2026-07-08"]);
    expect(computeStreak(days, "2026-07-09")).toBe(2);
  });

  it("retourne 0 si la série est cassée", () => {
    const days = new Set(["2026-07-01", "2026-07-02"]);
    expect(computeStreak(days, "2026-07-09")).toBe(0);
  });
});

describe("computeSkillProgress", () => {
  const manifest = {
    generatedAt: "",
    domains: [],
    skills: [],
    levels: [],
    badges: [],
    labs: [],
    modules: [
      {
        id: "m1",
        title: "Module",
        description: "",
        order: 1,
        prerequisites: [],
        domainId: "networking",
        lessons: [
          {
            id: "l1",
            title: "Leçon 1",
            order: 1,
            xp: 50,
            estimatedMinutes: 20,
            summary: "",
            prerequisites: [],
            skills: [{ id: "net.osi", weight: 1 }],
            path: "x",
            quiz: { path: "q", questionCount: 5, xp: 40 },
          },
        ],
      },
    ],
  } as unknown as Manifest;

  it("0 % sans activité", () => {
    const pct = computeSkillProgress(manifest, {
      completedLessons: new Set(),
      inProgressLessons: new Set(),
      bestQuizByLesson: new Map(),
      completedLabs: new Set(),
    });
    expect(pct.get("net.osi")).toBe(0);
  });

  it("100 % avec leçon terminée et quiz parfait", () => {
    const pct = computeSkillProgress(manifest, {
      completedLessons: new Set(["l1"]),
      inProgressLessons: new Set(),
      bestQuizByLesson: new Map([["l1", 1]]),
      completedLabs: new Set(),
    });
    expect(pct.get("net.osi")).toBe(100);
  });

  it("60 % avec leçon terminée mais quiz raté", () => {
    const pct = computeSkillProgress(manifest, {
      completedLessons: new Set(["l1"]),
      inProgressLessons: new Set(),
      bestQuizByLesson: new Map([["l1", 0]]),
      completedLabs: new Set(),
    });
    expect(pct.get("net.osi")).toBe(60);
  });
});
