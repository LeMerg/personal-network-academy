import { z } from "zod";

export const skillRefSchema = z.object({
  id: z.string(),
  weight: z.number().positive().default(1),
});

export const domainSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().default(""),
  order: z.number().int(),
  color: z.string().default("#818cf8"),
});

export const skillSchema = z.object({
  id: z.string(),
  name: z.string(),
  domainId: z.string(),
  description: z.string().default(""),
});

export const levelSchema = z.object({
  level: z.number().int(),
  name: z.string(),
  minXp: z.number().int().nonnegative(),
});

export const badgeRuleSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("lessons_completed"), count: z.number().int().positive() }),
  z.object({ type: z.literal("labs_completed"), count: z.number().int().positive() }),
  z.object({ type: z.literal("quiz_perfect"), count: z.number().int().positive() }),
  z.object({ type: z.literal("xp_reached"), amount: z.number().int().positive() }),
  z.object({ type: z.literal("streak"), days: z.number().int().positive() }),
  z.object({ type: z.literal("skill_completed"), skillId: z.string() }),
  z.object({ type: z.literal("reviews_done"), count: z.number().int().positive() }),
]);

export const badgeDefSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  icon: z.string().default("award"),
  rule: badgeRuleSchema,
});

export const questionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("mcq"),
    id: z.string(),
    prompt: z.string(),
    choices: z.array(z.object({ id: z.string(), text: z.string() })).min(2),
    correct: z.array(z.string()).min(1),
    explanation: z.string(),
    skillIds: z.array(z.string()).default([]),
  }),
  z.object({
    type: z.literal("truefalse"),
    id: z.string(),
    prompt: z.string(),
    answer: z.boolean(),
    explanation: z.string(),
    skillIds: z.array(z.string()).default([]),
  }),
  z.object({
    type: z.literal("open"),
    id: z.string(),
    prompt: z.string(),
    modelAnswer: z.string(),
    explanation: z.string().default(""),
    skillIds: z.array(z.string()).default([]),
  }),
]);

export const quizSchema = z.object({
  id: z.string(),
  title: z.string().default("Quiz"),
  xp: z.number().int().nonnegative().default(40),
  questions: z.array(questionSchema).min(1),
});

export const labStepSchema = z.object({
  title: z.string(),
  instructions: z.string(),
  hint: z.string().optional(),
});

export const labSchema = z.object({
  id: z.string(),
  kind: z.enum(["lab", "mission"]).default("lab"),
  title: z.string(),
  context: z.string(),
  objective: z.string(),
  difficulty: z.number().int().min(1).max(5),
  skillIds: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  estimatedMinutes: z.number().int().positive().default(30),
  xp: z.number().int().nonnegative().default(80),
  steps: z.array(labStepSchema).min(1),
  validation: z.array(z.object({ id: z.string(), criterion: z.string() })).min(1),
  debrief: z.string().optional(),
});

export const lessonFrontmatterSchema = z.object({
  id: z.string(),
  title: z.string(),
  order: z.number().int().default(0),
  xp: z.number().int().nonnegative().default(50),
  estimatedMinutes: z.number().int().positive().default(20),
  summary: z.string().default(""),
  skills: z.array(skillRefSchema).min(1),
  prerequisites: z.array(z.string()).default([]),
});

export const moduleFileSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().default(""),
  order: z.number().int().default(0),
  prerequisites: z.array(z.string()).default([]),
});

export const lessonEntrySchema = lessonFrontmatterSchema.extend({
  path: z.string(),
  quiz: z
    .object({ path: z.string(), questionCount: z.number().int(), xp: z.number().int() })
    .optional(),
  lab: z.object({ id: z.string(), path: z.string() }).optional(),
});

export const moduleEntrySchema = moduleFileSchema.extend({
  domainId: z.string(),
  lessons: z.array(lessonEntrySchema),
});

export const labEntrySchema = z.object({
  id: z.string(),
  kind: z.enum(["lab", "mission"]),
  title: z.string(),
  difficulty: z.number().int(),
  skillIds: z.array(z.string()),
  path: z.string(),
  lessonId: z.string().optional(),
  estimatedMinutes: z.number().int(),
  xp: z.number().int(),
});

export const manifestSchema = z.object({
  generatedAt: z.string(),
  domains: z.array(domainSchema),
  skills: z.array(skillSchema),
  levels: z.array(levelSchema),
  badges: z.array(badgeDefSchema),
  modules: z.array(moduleEntrySchema),
  labs: z.array(labEntrySchema),
});

export type SkillRef = z.infer<typeof skillRefSchema>;
export type Domain = z.infer<typeof domainSchema>;
export type Skill = z.infer<typeof skillSchema>;
export type Level = z.infer<typeof levelSchema>;
export type BadgeRule = z.infer<typeof badgeRuleSchema>;
export type BadgeDef = z.infer<typeof badgeDefSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type Lab = z.infer<typeof labSchema>;
export type LessonEntry = z.infer<typeof lessonEntrySchema>;
export type ModuleEntry = z.infer<typeof moduleEntrySchema>;
export type LabEntry = z.infer<typeof labEntrySchema>;
export type Manifest = z.infer<typeof manifestSchema>;
