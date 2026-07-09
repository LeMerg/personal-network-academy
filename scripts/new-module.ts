/**
 * Génère le squelette d'un nouveau module de contenu.
 *
 * Usage : npm run content:new -- <domaine> <slug-du-module> "Titre du module"
 * Exemple : npm run content:new -- networking adressage-ipv4 "Adressage IPv4"
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [domain, slug, title] = process.argv.slice(2);

if (!domain || !slug || !title) {
  console.error('Usage : npm run content:new -- <domaine> <slug-du-module> "Titre du module"');
  process.exit(1);
}

const moduleDir = join(process.cwd(), "public", "content", domain, slug);
if (existsSync(moduleDir)) {
  console.error(`Le module existe déjà : ${moduleDir}`);
  process.exit(1);
}

const moduleId = `${domain.slice(0, 3)}.${slug.replace(/-/g, "")}`;
const lessonDir = join(moduleDir, "01-premiere-lecon");
mkdirSync(lessonDir, { recursive: true });

writeFileSync(
  join(moduleDir, "module.json"),
  JSON.stringify(
    { id: moduleId, title, description: "À compléter.", order: 99, prerequisites: [] },
    null,
    2,
  ),
  "utf-8",
);

writeFileSync(
  join(lessonDir, "lesson.md"),
  `---
id: ${moduleId}.lecon1
title: Première leçon
order: 1
xp: 50
estimatedMinutes: 20
summary: À compléter.
skills:
  - id: CHANGE-MOI
    weight: 1
prerequisites: []
---

## Introduction

À rédiger.

:::objectifs
- Objectif 1
- Objectif 2
:::

## Théorie

## Explication détaillée

## Schémas

## Exemples réels

## Erreurs fréquentes

:::erreur
Une erreur classique à documenter.
:::

## Résumé

:::resume
- Point clé 1
:::

## Validation
`,
  "utf-8",
);

writeFileSync(
  join(lessonDir, "quiz.json"),
  JSON.stringify(
    {
      id: `${moduleId}.lecon1.quiz`,
      title: `Quiz — ${title}`,
      xp: 40,
      questions: [
        {
          type: "mcq",
          id: `${slug}-q1`,
          prompt: "Question à rédiger ?",
          choices: [
            { id: "a", text: "Réponse A" },
            { id: "b", text: "Réponse B" },
          ],
          correct: ["a"],
          explanation: "Explication détaillée à rédiger.",
          skillIds: [],
        },
      ],
    },
    null,
    2,
  ),
  "utf-8",
);

console.log(`Module créé : ${moduleDir}`);
console.log("N'oublie pas : renseigne une vraie compétence (skills) puis lance npm run content:scan.");
