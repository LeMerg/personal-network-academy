import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Brain, Eye, CheckCircle2 } from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { db, type ReviewCardRow } from "@/db/db";
import { gradeReviewCard } from "@/db/repos";
import { checkBadges } from "@/db/badges";
import { findLesson, loadQuiz } from "@/core/content/loader";
import type { Question } from "@/core/content/schemas";
import { Card, Button, PageHeader, Chip, EmptyState } from "@/components/ui";

function answerText(question: Question): string {
  if (question.type === "mcq") {
    return question.choices
      .filter((c) => question.correct.includes(c.id))
      .map((c) => c.text)
      .join(" · ");
  }
  if (question.type === "truefalse") return question.answer ? "Vrai" : "Faux";
  return question.modelAnswer;
}

export function ReviewPage() {
  const manifest = useContent();
  const dueCards = useLiveQuery(
    () => db.reviewCards.where("dueAt").belowOrEqual(Date.now()).toArray(),
    [],
  );

  const [questions, setQuestions] = useState<Map<string, Question>>(new Map());
  const [revealed, setRevealed] = useState(false);
  const [sessionDone, setSessionDone] = useState(0);

  useEffect(() => {
    if (!dueCards || dueCards.length === 0) return;
    const lessonIds = [...new Set(dueCards.map((c) => c.lessonId))];
    void (async () => {
      const map = new Map<string, Question>();
      for (const lessonId of lessonIds) {
        const ref = findLesson(manifest, lessonId);
        if (!ref?.lesson.quiz) continue;
        const quiz = await loadQuiz(ref.lesson.quiz.path);
        for (const q of quiz.questions) map.set(q.id, q);
      }
      setQuestions(map);
    })();
  }, [dueCards?.length, manifest]);

  if (!dueCards) {
    return <div className="py-20 text-center text-sm text-zinc-500">Chargement…</div>;
  }

  const card: ReviewCardRow | undefined = dueCards[0];
  const question = card ? questions.get(card.questionId) : undefined;
  const lessonRef = card ? findLesson(manifest, card.lessonId) : null;

  const grade = async (value: "again" | "good" | "easy") => {
    if (!card) return;
    setRevealed(false);
    await gradeReviewCard(card.questionId, value);
    if (value !== "again") {
      setSessionDone((n) => n + 1);
      await checkBadges(manifest);
    }
  };

  if (dueCards.length === 0) {
    return (
      <div className="fade-up">
        <PageHeader
          title="Révisions espacées"
          subtitle="Les questions ratées en quiz reviennent ici à intervalles croissants — la méthode la plus efficace pour retenir sur le long terme."
        />
        <EmptyState
          title={sessionDone > 0 ? `Session terminée — ${sessionDone} carte${sessionDone > 1 ? "s" : ""} révisée${sessionDone > 1 ? "s" : ""} !` : "Rien à réviser"}
          message={
            sessionDone > 0
              ? "Reviens demain : les cartes reviendront au bon moment, juste avant que tu ne les oublies."
              : "Aucune carte n'est due. Fais des quiz : chaque erreur devient une carte de révision planifiée."
          }
        />
      </div>
    );
  }

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <PageHeader
        title="Révisions espacées"
        subtitle={`${dueCards.length} carte${dueCards.length > 1 ? "s" : ""} due${dueCards.length > 1 ? "s" : ""} aujourd'hui`}
      />

      {!question ? (
        <div className="py-10 text-center text-sm text-zinc-500">Chargement de la question…</div>
      ) : (
        <Card className="p-6">
          <div className="mb-3 flex items-center justify-between">
            <Chip color="indigo">
              <Brain size={11} /> {lessonRef?.lesson.title ?? card?.lessonId}
            </Chip>
            <span className="text-xs text-zinc-500">
              {card && card.lapses > 0 ? `${card.lapses} oubli${card.lapses > 1 ? "s" : ""}` : "nouvelle carte"}
            </span>
          </div>

          <h1 className="text-lg font-semibold text-zinc-100">{question.prompt}</h1>

          {question.type === "mcq" && !revealed && (
            <ul className="mt-4 space-y-1.5 text-sm text-zinc-400">
              {question.choices.map((choice) => (
                <li key={choice.id} className="rounded-lg border border-zinc-800/70 px-3 py-2">
                  {choice.text}
                </li>
              ))}
            </ul>
          )}

          {!revealed ? (
            <Button className="mt-6" onClick={() => setRevealed(true)}>
              <Eye size={15} /> Voir la réponse
            </Button>
          ) : (
            <>
              <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
                <div className="text-xs font-semibold tracking-wide text-emerald-300 uppercase">Réponse</div>
                <p className="mt-1 text-sm text-zinc-100">{answerText(question)}</p>
                {question.explanation && (
                  <p className="mt-2 text-sm text-zinc-400">{question.explanation}</p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs text-zinc-500">Je la connaissais…</span>
                <Button variant="danger" onClick={() => void grade("again")}>
                  Pas du tout (revoir vite)
                </Button>
                <Button variant="ghost" onClick={() => void grade("good")}>
                  Correctement
                </Button>
                <Button variant="success" onClick={() => void grade("easy")}>
                  <CheckCircle2 size={15} /> Parfaitement
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {sessionDone > 0 && (
        <p className="mt-4 text-center text-xs text-zinc-500">
          {sessionDone} carte{sessionDone > 1 ? "s" : ""} révisée{sessionDone > 1 ? "s" : ""} cette session · +2 XP chacune
        </p>
      )}
    </div>
  );
}
