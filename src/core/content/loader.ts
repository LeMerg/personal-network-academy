import {
  manifestSchema,
  quizSchema,
  labSchema,
  type Manifest,
  type Quiz,
  type Lab,
  type LessonEntry,
  type ModuleEntry,
} from "./schemas";

const base = import.meta.env.BASE_URL;

let manifestCache: Manifest | null = null;

export async function loadManifest(): Promise<Manifest> {
  if (manifestCache) return manifestCache;
  const res = await fetch(`${base}content-manifest.json`, { cache: "no-cache" });
  if (!res.ok) {
    throw new Error(
      "Manifest de contenu introuvable. Lance « npm run content:scan » puis recharge la page.",
    );
  }
  manifestCache = manifestSchema.parse(await res.json());
  return manifestCache;
}

export async function loadLessonBody(path: string): Promise<string> {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`Leçon introuvable : ${path}`);
  const text = await res.text();
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
}

const quizCache = new Map<string, Quiz>();
export async function loadQuiz(path: string): Promise<Quiz> {
  const cached = quizCache.get(path);
  if (cached) return cached;
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`Quiz introuvable : ${path}`);
  const quiz = quizSchema.parse(await res.json());
  quizCache.set(path, quiz);
  return quiz;
}

const labCache = new Map<string, Lab>();
export async function loadLab(path: string): Promise<Lab> {
  const cached = labCache.get(path);
  if (cached) return cached;
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`Lab introuvable : ${path}`);
  const lab = labSchema.parse(await res.json());
  labCache.set(path, lab);
  return lab;
}

export interface LessonRef {
  lesson: LessonEntry;
  module: ModuleEntry;
}

export function findLesson(manifest: Manifest, lessonId: string): LessonRef | null {
  for (const module of manifest.modules) {
    const lesson = module.lessons.find((l) => l.id === lessonId);
    if (lesson) return { lesson, module };
  }
  return null;
}

export function allLessons(manifest: Manifest): LessonRef[] {
  const sortedModules = [...manifest.modules].sort((a, b) => a.order - b.order);
  return sortedModules.flatMap((module) =>
    [...module.lessons].sort((a, b) => a.order - b.order).map((lesson) => ({ lesson, module })),
  );
}

export function findLab(manifest: Manifest, labId: string) {
  return manifest.labs.find((l) => l.id === labId) ?? null;
}
