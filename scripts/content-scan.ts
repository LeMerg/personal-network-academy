/**
 * Scanne public/content/, valide chaque fichier avec les schémas Zod
 * et génère public/content-manifest.json consommé par l'application.
 *
 * Usage : npm run content:scan
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  domainSchema,
  skillSchema,
  levelSchema,
  badgeDefSchema,
  moduleFileSchema,
  lessonFrontmatterSchema,
  quizSchema,
  labSchema,
  type Manifest,
  type ModuleEntry,
  type LessonEntry,
  type LabEntry,
} from "../src/core/content/schemas";

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, "public", "content");
const OUTPUT = join(ROOT, "public", "content-manifest.json");

const errors: string[] = [];

function fail(message: string): void {
  errors.push(message);
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch (err) {
    fail(`${path} — JSON invalide : ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

function validate<S extends z.ZodTypeAny>(schema: S, data: unknown, path: string): z.output<S> | null {
  const result = schema.safeParse(data);
  if (!result.success) {
    for (const issue of result.error.issues) {
      fail(`${path} — ${issue.path.join(".") || "(racine)"} : ${issue.message}`);
    }
    return null;
  }
  return result.data;
}

function listDirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path).filter((name) => statSync(join(path, name)).isDirectory());
}

function extractFrontmatter(markdown: string, path: string): unknown {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(markdown);
  if (!match) {
    fail(`${path} — frontmatter YAML manquant (bloc --- en tête de fichier).`);
    return null;
  }
  try {
    return parseYaml(match[1]);
  } catch (err) {
    fail(`${path} — frontmatter YAML invalide : ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

function relPath(...segments: string[]): string {
  return ["content", ...segments].join("/");
}

// ---------- Métadonnées globales ----------
const domains =
  validate(z.array(domainSchema), readJson(join(CONTENT_DIR, "_meta", "domains.json")), "_meta/domains.json") ?? [];
const skills =
  validate(z.array(skillSchema), readJson(join(CONTENT_DIR, "_meta", "skills.json")), "_meta/skills.json") ?? [];
const levels =
  validate(z.array(levelSchema), readJson(join(CONTENT_DIR, "_meta", "levels.json")), "_meta/levels.json") ?? [];
const badges =
  validate(z.array(badgeDefSchema), readJson(join(CONTENT_DIR, "_meta", "badges.json")), "_meta/badges.json") ?? [];

const domainIds = new Set(domains.map((d) => d.id));
const skillIds = new Set(skills.map((s) => s.id));

// ---------- Modules et leçons ----------
const modules: ModuleEntry[] = [];
const labs: LabEntry[] = [];
const seenIds = new Set<string>();

function checkUniqueId(id: string, path: string): void {
  if (seenIds.has(id)) fail(`${path} — identifiant en double : « ${id} »`);
  seenIds.add(id);
}

for (const domainDir of listDirs(CONTENT_DIR)) {
  if (domainDir === "_meta" || domainDir === "missions") continue;
  if (!domainIds.has(domainDir)) {
    fail(`${domainDir}/ — le dossier ne correspond à aucun domaine de _meta/domains.json`);
    continue;
  }

  for (const moduleDir of listDirs(join(CONTENT_DIR, domainDir))) {
    const modulePath = join(CONTENT_DIR, domainDir, moduleDir);
    const moduleJsonPath = join(modulePath, "module.json");
    if (!existsSync(moduleJsonPath)) {
      fail(`${domainDir}/${moduleDir}/ — module.json manquant`);
      continue;
    }
    const moduleFile = validate(moduleFileSchema, readJson(moduleJsonPath), `${domainDir}/${moduleDir}/module.json`);
    if (!moduleFile) continue;
    checkUniqueId(moduleFile.id, moduleJsonPath);

    const lessons: LessonEntry[] = [];
    for (const lessonDir of listDirs(modulePath)) {
      const lessonPath = join(modulePath, lessonDir);
      const lessonMd = join(lessonPath, "lesson.md");
      if (!existsSync(lessonMd)) continue;

      const displayPath = `${domainDir}/${moduleDir}/${lessonDir}/lesson.md`;
      const raw = readFileSync(lessonMd, "utf-8");
      const frontmatter = extractFrontmatter(raw, displayPath);
      if (frontmatter === null) continue;
      const meta = validate(lessonFrontmatterSchema, frontmatter, displayPath);
      if (!meta) continue;
      checkUniqueId(meta.id, displayPath);

      for (const skill of meta.skills) {
        if (!skillIds.has(skill.id)) {
          fail(`${displayPath} — compétence inconnue : « ${skill.id} » (absente de _meta/skills.json)`);
        }
      }

      const entry: LessonEntry = {
        ...meta,
        path: relPath(domainDir, moduleDir, lessonDir, "lesson.md"),
      };

      const quizPath = join(lessonPath, "quiz.json");
      if (existsSync(quizPath)) {
        const quiz = validate(quizSchema, readJson(quizPath), `${domainDir}/${moduleDir}/${lessonDir}/quiz.json`);
        if (quiz) {
          checkUniqueId(quiz.id, quizPath);
          entry.quiz = {
            path: relPath(domainDir, moduleDir, lessonDir, "quiz.json"),
            questionCount: quiz.questions.length,
            xp: quiz.xp,
          };
        }
      }

      const labPath = join(lessonPath, "lab.json");
      if (existsSync(labPath)) {
        const lab = validate(labSchema, readJson(labPath), `${domainDir}/${moduleDir}/${lessonDir}/lab.json`);
        if (lab) {
          checkUniqueId(lab.id, labPath);
          entry.lab = { id: lab.id, path: relPath(domainDir, moduleDir, lessonDir, "lab.json") };
          labs.push({
            id: lab.id,
            kind: lab.kind,
            title: lab.title,
            difficulty: lab.difficulty,
            skillIds: lab.skillIds,
            path: relPath(domainDir, moduleDir, lessonDir, "lab.json"),
            lessonId: meta.id,
            estimatedMinutes: lab.estimatedMinutes,
            xp: lab.xp,
          });
          for (const id of lab.skillIds) {
            if (!skillIds.has(id)) fail(`${labPath} — compétence inconnue : « ${id} »`);
          }
        }
      }

      lessons.push(entry);
    }

    lessons.sort((a, b) => a.order - b.order);
    modules.push({ ...moduleFile, domainId: domainDir, lessons });
  }
}

// ---------- Missions ----------
const missionsDir = join(CONTENT_DIR, "missions");
for (const missionDir of listDirs(missionsDir)) {
  const missionJson = join(missionsDir, missionDir, "mission.json");
  if (!existsSync(missionJson)) {
    fail(`missions/${missionDir}/ — mission.json manquant`);
    continue;
  }
  const mission = validate(labSchema, readJson(missionJson), `missions/${missionDir}/mission.json`);
  if (!mission) continue;
  checkUniqueId(mission.id, missionJson);
  for (const id of mission.skillIds) {
    if (!skillIds.has(id)) fail(`missions/${missionDir}/mission.json — compétence inconnue : « ${id} »`);
  }
  labs.push({
    id: mission.id,
    kind: "mission",
    title: mission.title,
    difficulty: mission.difficulty,
    skillIds: mission.skillIds,
    path: relPath("missions", missionDir, "mission.json"),
    estimatedMinutes: mission.estimatedMinutes,
    xp: mission.xp,
  });
}

// ---------- Vérification des prérequis ----------
const allLessonIds = new Set(modules.flatMap((m) => m.lessons.map((l) => l.id)));
const allModuleIds = new Set(modules.map((m) => m.id));
for (const module of modules) {
  for (const prereq of module.prerequisites) {
    if (!allModuleIds.has(prereq)) {
      fail(`module « ${module.id} » — prérequis inconnu : « ${prereq} »`);
    }
  }
  for (const lesson of module.lessons) {
    for (const prereq of lesson.prerequisites) {
      if (!allLessonIds.has(prereq)) {
        fail(`leçon « ${lesson.id} » — prérequis inconnu : « ${prereq} »`);
      }
    }
  }
}

// ---------- Sortie ----------
if (errors.length > 0) {
  console.error(`\nContenu invalide — ${errors.length} erreur(s) :\n`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  console.error("\nCorrige les fichiers ci-dessus puis relance : npm run content:scan\n");
  process.exit(1);
}

const manifest: Manifest = {
  generatedAt: new Date().toISOString(),
  domains,
  skills,
  levels,
  badges,
  modules,
  labs,
};

writeFileSync(OUTPUT, JSON.stringify(manifest, null, 2), "utf-8");

const lessonCount = modules.reduce((sum, m) => sum + m.lessons.length, 0);
console.log(
  `Manifest généré : ${modules.length} module(s), ${lessonCount} leçon(s), ${labs.length} lab(s)/mission(s), ${skills.length} compétence(s), ${badges.length} badge(s).`,
);
