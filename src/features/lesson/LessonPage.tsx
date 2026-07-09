import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  CheckCircle2,
  HelpCircle,
  FlaskConical,
  ArrowLeft,
  ArrowRight,
  Clock,
  Zap,
  NotebookPen,
} from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { findLesson, allLessons, loadLessonBody } from "@/core/content/loader";
import { db } from "@/db/db";
import { completeLesson, ensureLessonStarted, saveNote } from "@/db/repos";
import { checkBadges } from "@/db/badges";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { Markdown } from "@/components/Markdown";
import { Card, Button, Chip, EmptyState } from "@/components/ui";

export function LessonPage() {
  const manifest = useContent();
  const { lessonId } = useParams();
  const ref = lessonId ? findLesson(manifest, lessonId) : null;

  const [body, setBody] = useState<string>("");
  const [loadError, setLoadError] = useState<string>("");
  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  const progress = useLiveQuery(
    () => (lessonId ? db.lessonProgress.get(lessonId) : undefined),
    [lessonId],
  );
  const note = useLiveQuery(
    () => (lessonId ? db.notes.get(`note-${lessonId}`) : undefined),
    [lessonId],
  );
  const bestAttempt = useLiveQuery(
    async () => {
      if (!lessonId) return 0;
      const attempts = await db.quizAttempts.where("lessonId").equals(lessonId).toArray();
      return attempts.reduce((max, a) => Math.max(max, a.scorePct), 0);
    },
    [lessonId],
    0,
  );

  useStudyTimer(ref?.lesson.id);

  useEffect(() => {
    if (!ref) return;
    setBody("");
    setLoadError("");
    void ensureLessonStarted(ref.lesson.id);
    loadLessonBody(ref.lesson.path)
      .then(setBody)
      .catch((err: unknown) => setLoadError(err instanceof Error ? err.message : String(err)));
  }, [ref?.lesson.id, ref?.lesson.path]);

  if (!ref) {
    return <EmptyState title="Leçon introuvable" message="Cette leçon n'existe pas (ou plus) dans le contenu." />;
  }

  const { lesson, module } = ref;
  const isDone = progress?.status === "completed";
  const skillNames = lesson.skills
    .map((s) => manifest.skills.find((sk) => sk.id === s.id)?.name ?? s.id)
    .join(", ");

  const flat = allLessons(manifest);
  const index = flat.findIndex((l) => l.lesson.id === lesson.id);
  const previous = index > 0 ? flat[index - 1] : null;
  const next = index < flat.length - 1 ? flat[index + 1] : null;

  const onComplete = async () => {
    const awarded = await completeLesson(lesson);
    if (awarded) await checkBadges(manifest);
  };

  return (
    <div className="fade-up">
      <div className="mb-2 text-xs text-zinc-500">
        <Link to="/parcours" className="hover:text-indigo-400">Parcours</Link>
        {" / "}
        <Link to={`/module/${module.id}`} className="hover:text-indigo-400">{module.title}</Link>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Chip>
          <Clock size={11} /> ≈ {lesson.estimatedMinutes} min
        </Chip>
        <Chip color="indigo">
          <Zap size={11} /> {lesson.xp} XP
        </Chip>
        <Chip color="cyan">{skillNames}</Chip>
        {isDone && (
          <Chip color="emerald">
            <CheckCircle2 size={11} /> Terminée
          </Chip>
        )}
      </div>

      {loadError ? (
        <EmptyState title="Erreur de chargement" message={loadError} />
      ) : body === "" ? (
        <div className="py-20 text-center text-sm text-zinc-500">Chargement de la leçon…</div>
      ) : (
        <>
          <h1 className="mb-4 text-3xl font-bold text-zinc-50">{lesson.title}</h1>
          <Markdown>{body}</Markdown>
        </>
      )}

      {body !== "" && (
        <>
          <Card className="mt-8 p-5">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-300">
              <NotebookPen size={15} className="text-indigo-400" /> Mes notes sur cette leçon
            </div>
            <textarea
              value={noteDraft ?? note?.markdown ?? ""}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => {
                if (noteDraft !== null) void saveNote(lesson.id, noteDraft);
              }}
              placeholder="Ce que je veux retenir, mes questions, mes exemples à moi…"
              rows={4}
              className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none"
            />
          </Card>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {lesson.quiz && (
              <Link to={`/quiz/${lesson.id}`}>
                <Card className="group flex h-full items-center gap-4 p-5 transition-colors hover:border-cyan-500/50">
                  <HelpCircle size={24} className="text-cyan-400" />
                  <div className="flex-1">
                    <div className="font-semibold text-zinc-100">Quiz de validation</div>
                    <div className="text-sm text-zinc-500">
                      {lesson.quiz.questionCount} questions · +{lesson.quiz.xp} XP
                      {bestAttempt > 0 && ` · meilleur score : ${bestAttempt} %`}
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-zinc-600 group-hover:text-cyan-400" />
                </Card>
              </Link>
            )}
            {lesson.lab && (
              <Link to={`/lab/${lesson.lab.id}`}>
                <Card className="group flex h-full items-center gap-4 p-5 transition-colors hover:border-emerald-500/50">
                  <FlaskConical size={24} className="text-emerald-400" />
                  <div className="flex-1">
                    <div className="font-semibold text-zinc-100">Laboratoire pratique</div>
                    <div className="text-sm text-zinc-500">Mets la théorie en pratique</div>
                  </div>
                  <ArrowRight size={16} className="text-zinc-600 group-hover:text-emerald-400" />
                </Card>
              </Link>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <div>
              {previous && (
                <Link to={`/lecon/${previous.lesson.id}`}>
                  <Button variant="ghost">
                    <ArrowLeft size={15} /> {previous.lesson.title}
                  </Button>
                </Link>
              )}
            </div>
            {!isDone ? (
              <Button variant="success" onClick={() => void onComplete()}>
                <CheckCircle2 size={16} /> Marquer comme terminée (+{lesson.xp} XP)
              </Button>
            ) : next ? (
              <Link to={`/lecon/${next.lesson.id}`}>
                <Button>
                  {next.lesson.title} <ArrowRight size={15} />
                </Button>
              </Link>
            ) : (
              <Chip color="emerald">
                <CheckCircle2 size={11} /> Module à jour
              </Chip>
            )}
          </div>
        </>
      )}
    </div>
  );
}
