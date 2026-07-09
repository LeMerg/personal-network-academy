import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Zap,
  Flame,
  Clock,
  Brain,
  Play,
  CheckCircle2,
  BookOpen,
  FlaskConical,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { db, getMeta } from "@/db/db";
import { getProgressInputs, getActivityDays, getTotalXp, getDueReviewCount, getSecondsToday } from "@/db/queries";
import { allLessons } from "@/core/content/loader";
import { levelFromXp } from "@/core/xp";
import { computeSkillProgress, computeStreak, globalProgressPct } from "@/core/progress";
import { dayKey, formatDuration, formatRelativeDate } from "@/lib/format";
import { Card, ProgressBar, StatCard, PageHeader, Chip } from "@/components/ui";

export function DashboardPage() {
  const manifest = useContent();

  const totalXp = useLiveQuery(getTotalXp, [], 0);
  const inputs = useLiveQuery(getProgressInputs, []);
  const dueCount = useLiveQuery(() => getDueReviewCount(), [], 0);
  const secondsToday = useLiveQuery(getSecondsToday, [], 0);
  const dailyGoal = useLiveQuery(() => getMeta("dailyGoalMinutes", 30), [], 30);
  const streak = useLiveQuery(
    async () => computeStreak(await getActivityDays(), dayKey(Date.now())),
    [],
    0,
  );
  const recentEvents = useLiveQuery(
    () => db.xpEvents.orderBy("date").reverse().limit(8).toArray(),
    [],
  );

  const levelInfo = levelFromXp(manifest.levels, totalXp);
  const completed = inputs?.completedLessons ?? new Set<string>();
  const lessons = allLessons(manifest);
  const nextLesson = lessons.find((ref) => !completed.has(ref.lesson.id));
  const globalPct = globalProgressPct(manifest, completed);

  const skillPct = inputs ? computeSkillProgress(manifest, inputs) : new Map<string, number>();
  const activeSkills = manifest.skills
    .map((skill) => ({ skill, pct: skillPct.get(skill.id) ?? 0 }))
    .filter((entry) => entry.pct > 0)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 5);

  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((secondsToday / 60 / dailyGoal) * 100)) : 0;

  return (
    <div className="fade-up">
      <PageHeader
        title="Tableau de bord"
        subtitle={new Date().toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Zap size={20} />}
          label="Niveau"
          value={`${levelInfo.current.level} — ${levelInfo.current.name}`}
          hint={levelInfo.next ? `${totalXp} XP · prochain à ${levelInfo.next.minXp}` : `${totalXp} XP · niveau max`}
        />
        <StatCard
          icon={<Flame size={20} />}
          label="Série"
          value={`${streak} jour${streak > 1 ? "s" : ""}`}
          hint={streak > 0 ? "Continue comme ça !" : "Étudie aujourd'hui pour démarrer"}
        />
        <StatCard
          icon={<Clock size={20} />}
          label="Objectif du jour"
          value={`${goalPct} %`}
          hint={`${formatDuration(secondsToday)} sur ${dailyGoal} min`}
        />
        <StatCard
          icon={<Brain size={20} />}
          label="Révisions dues"
          value={dueCount}
          hint={dueCount > 0 ? <Link to="/revision" className="text-indigo-400 hover:underline">Lancer la session</Link> : "Tout est à jour"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-zinc-400 uppercase">Reprendre</h2>
            <Link to="/parcours" className="flex items-center gap-1 text-xs text-indigo-400 hover:underline">
              Tout le parcours <ArrowRight size={12} />
            </Link>
          </div>
          {nextLesson ? (
            <Link
              to={`/lecon/${nextLesson.lesson.id}`}
              className="group flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-indigo-500/50"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-300 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                <Play size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-zinc-500">{nextLesson.module.title}</div>
                <div className="truncate font-semibold text-zinc-100">{nextLesson.lesson.title}</div>
                <div className="mt-0.5 text-xs text-zinc-500">
                  ≈ {nextLesson.lesson.estimatedMinutes} min · +{nextLesson.lesson.xp} XP
                </div>
              </div>
              <Chip color="indigo">Continuer</Chip>
            </Link>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <Trophy size={18} /> Toutes les leçons disponibles sont terminées. Ajoute du contenu !
            </div>
          )}

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-300">Progression globale du parcours</span>
              <span className="text-zinc-400">{globalPct} %</span>
            </div>
            <ProgressBar value={globalPct} />
            <div className="mt-1.5 text-xs text-zinc-500">
              {completed.size} leçon{completed.size > 1 ? "s" : ""} terminée{completed.size > 1 ? "s" : ""} sur {lessons.length}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">Compétences actives</h2>
          {activeSkills.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Termine ta première leçon pour voir tes compétences progresser.
            </p>
          ) : (
            <div className="space-y-3">
              {activeSkills.map(({ skill, pct }) => (
                <div key={skill.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-zinc-300">{skill.name}</span>
                    <span className="text-zinc-500">{pct} %</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">Activité récente</h2>
        {!recentEvents || recentEvents.length === 0 ? (
          <p className="text-sm text-zinc-500">Aucune activité pour l'instant — ta première leçon t'attend.</p>
        ) : (
          <ul className="divide-y divide-zinc-800/70">
            {recentEvents.map((event) => (
              <li key={event.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="text-indigo-400">
                  {event.source === "lesson" ? (
                    <BookOpen size={15} />
                  ) : event.source === "quiz" ? (
                    <CheckCircle2 size={15} />
                  ) : event.source === "review" ? (
                    <Brain size={15} />
                  ) : (
                    <FlaskConical size={15} />
                  )}
                </span>
                <span className="flex-1 text-zinc-300">{event.label}</span>
                <span className="font-semibold text-indigo-300">+{event.amount} XP</span>
                <span className="w-20 text-right text-xs text-zinc-500">{formatRelativeDate(event.date)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
