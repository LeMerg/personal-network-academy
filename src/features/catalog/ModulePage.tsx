import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, Circle, CircleDot, HelpCircle, FlaskConical, Clock, Zap } from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { getProgressInputs } from "@/db/queries";
import { moduleProgressPct } from "@/core/progress";
import { Card, PageHeader, ProgressBar, Chip, EmptyState } from "@/components/ui";

export function ModulePage() {
  const manifest = useContent();
  const { moduleId } = useParams();
  const inputs = useLiveQuery(getProgressInputs, []);

  const module = manifest.modules.find((m) => m.id === moduleId);
  if (!module) {
    return <EmptyState title="Module introuvable" message="Ce module n'existe pas (ou plus) dans le contenu." />;
  }

  const completed = inputs?.completedLessons ?? new Set<string>();
  const inProgress = inputs?.inProgressLessons ?? new Set<string>();
  const pct = moduleProgressPct(module, completed);
  const lessons = [...module.lessons].sort((a, b) => a.order - b.order);
  const domain = manifest.domains.find((d) => d.id === module.domainId);

  return (
    <div className="fade-up">
      <div className="mb-2 text-xs text-zinc-500">
        <Link to="/parcours" className="hover:text-indigo-400">Parcours</Link>
        {" / "}
        {domain?.title}
      </div>
      <PageHeader title={module.title} subtitle={module.description} />

      <Card className="mb-6 flex items-center gap-4 p-4">
        <ProgressBar value={pct} className="flex-1" />
        <span className="text-sm font-bold text-zinc-300">{pct} %</span>
      </Card>

      <div className="space-y-3">
        {lessons.map((lesson, index) => {
          const isDone = completed.has(lesson.id);
          const isStarted = inProgress.has(lesson.id);
          const missingPrereq = lesson.prerequisites.some((p) => !completed.has(p));
          return (
            <Link key={lesson.id} to={`/lecon/${lesson.id}`}>
              <Card className="group mb-3 flex items-center gap-4 p-4 transition-colors hover:border-indigo-500/50">
                <div className="shrink-0">
                  {isDone ? (
                    <CheckCircle2 size={22} className="text-emerald-400" />
                  ) : isStarted ? (
                    <CircleDot size={22} className="text-indigo-400" />
                  ) : (
                    <Circle size={22} className="text-zinc-700" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-zinc-100">
                    <span className="mr-2 text-zinc-600">{index + 1}.</span>
                    {lesson.title}
                  </div>
                  {lesson.summary && <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500">{lesson.summary}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Chip>
                      <Clock size={11} /> {lesson.estimatedMinutes} min
                    </Chip>
                    <Chip color="indigo">
                      <Zap size={11} /> {lesson.xp} XP
                    </Chip>
                    {lesson.quiz && (
                      <Chip color="cyan">
                        <HelpCircle size={11} /> Quiz ({lesson.quiz.questionCount})
                      </Chip>
                    )}
                    {lesson.lab && (
                      <Chip color="emerald">
                        <FlaskConical size={11} /> Lab
                      </Chip>
                    )}
                    {missingPrereq && <Chip color="amber">Prérequis conseillé</Chip>}
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
