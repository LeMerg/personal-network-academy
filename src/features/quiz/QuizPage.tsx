import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  ArrowRight,
  RotateCcw,
  ArrowLeft,
  HelpCircle,
} from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { findLesson, loadQuiz } from "@/core/content/loader";
import type { Quiz, Question } from "@/core/content/schemas";
import { gradeClosedQuestion, scoreAttempt, type AnswerRecord } from "@/core/quiz";
import { saveQuizAttempt } from "@/db/repos";
import { checkBadges } from "@/db/badges";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { Card, Button, EmptyState, ProgressBar } from "@/components/ui";

type Phase = "intro" | "running" | "done";

function questionAnswerText(question: Question): string {
  if (question.type === "mcq") {
    return question.choices
      .filter((c) => question.correct.includes(c.id))
      .map((c) => c.text)
      .join(" · ");
  }
  if (question.type === "truefalse") return question.answer ? "Vrai" : "Faux";
  return question.modelAnswer;
}

export function QuizPage() {
  const manifest = useContent();
  const { lessonId } = useParams();
  const ref = lessonId ? findLesson(manifest, lessonId) : null;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [openText, setOpenText] = useState("");
  const [validated, setValidated] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [xpGained, setXpGained] = useState<number | null>(null);

  useStudyTimer(ref ? `${ref.lesson.id}` : undefined);

  useEffect(() => {
    if (ref?.lesson.quiz) {
      void loadQuiz(ref.lesson.quiz.path).then(setQuiz);
    }
  }, [ref?.lesson.quiz?.path]);

  const question = quiz?.questions[index];
  const currentRecord = answers[index];

  const scorePct = useMemo(() => scoreAttempt(answers), [answers]);

  if (!ref || !ref.lesson.quiz) {
    return <EmptyState title="Quiz introuvable" message="Cette leçon n'a pas de quiz associé." />;
  }
  if (!quiz) {
    return <div className="py-20 text-center text-sm text-zinc-500">Chargement du quiz…</div>;
  }

  const restart = () => {
    setPhase("running");
    setIndex(0);
    setSelected([]);
    setOpenText("");
    setValidated(false);
    setAnswers([]);
    setXpGained(null);
  };

  const validateClosed = () => {
    if (!question || question.type === "open" || selected.length === 0) return;
    const correct = gradeClosedQuestion(question, selected);
    setAnswers((prev) => [...prev, { questionId: question.id, given: selected, correct }]);
    setValidated(true);
  };

  const gradeOpen = (grade: "juste" | "partiel" | "faux") => {
    if (!question) return;
    setAnswers((prev) => [
      ...prev,
      {
        questionId: question.id,
        given: [openText],
        correct: grade === "juste",
        partial: grade === "partiel",
      },
    ]);
  };

  const goNext = async () => {
    if (index + 1 < quiz.questions.length) {
      setIndex(index + 1);
      setSelected([]);
      setOpenText("");
      setValidated(false);
    } else {
      const finalScore = scoreAttempt(answers);
      const gained = await saveQuizAttempt(ref.lesson, quiz, answers, finalScore);
      setXpGained(gained);
      setPhase("done");
      await checkBadges(manifest);
    }
  };

  if (phase === "intro") {
    return (
      <div className="fade-up mx-auto max-w-2xl">
        <div className="mb-2 text-xs text-zinc-500">
          <Link to={`/lecon/${ref.lesson.id}`} className="hover:text-indigo-400">
            ← Retour à la leçon
          </Link>
        </div>
        <Card className="p-8 text-center">
          <HelpCircle size={40} className="mx-auto text-cyan-400" />
          <h1 className="mt-4 text-2xl font-bold text-zinc-50">{quiz.title}</h1>
          <p className="mt-2 text-sm text-zinc-400">
            {quiz.questions.length} questions · jusqu'à +{quiz.xp} XP · les erreurs alimentent tes
            révisions espacées.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            L'XP est attribuée sur ton meilleur score : tu peux recommencer autant que tu veux.
          </p>
          <Button className="mt-6" onClick={restart}>
            Commencer le quiz
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === "done") {
    const wrong = answers.filter((a) => !a.correct);
    return (
      <div className="fade-up mx-auto max-w-2xl">
        <Card className="p-8 text-center">
          <div
            className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 text-2xl font-black ${
              scorePct >= 80
                ? "border-emerald-500 text-emerald-400"
                : scorePct >= 50
                  ? "border-amber-500 text-amber-400"
                  : "border-rose-500 text-rose-400"
            }`}
          >
            {scorePct} %
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-50">
            {scorePct === 100
              ? "Sans faute. Impressionnant !"
              : scorePct >= 80
                ? "Très solide."
                : scorePct >= 50
                  ? "Bonne base — revois les corrections ci-dessous."
                  : "C'est en forgeant… Relis la leçon et retente."}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {xpGained && xpGained > 0
              ? `+${xpGained} XP gagnés (amélioration de ton meilleur score).`
              : "Pas de nouvel XP — améliore ton meilleur score pour en gagner."}
            {wrong.length > 0 && ` ${wrong.length} question${wrong.length > 1 ? "s" : ""} ajoutée${wrong.length > 1 ? "s" : ""} aux révisions.`}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="ghost" onClick={restart}>
              <RotateCcw size={15} /> Refaire le quiz
            </Button>
            <Link to={`/lecon/${ref.lesson.id}`}>
              <Button>
                <ArrowLeft size={15} /> Retour à la leçon
              </Button>
            </Link>
          </div>
        </Card>

        <h2 className="mt-8 mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">
          Corrections détaillées
        </h2>
        <div className="space-y-3">
          {quiz.questions.map((q, i) => {
            const record = answers[i];
            return (
              <Card key={q.id} className="p-4">
                <div className="flex items-start gap-3">
                  {record?.correct ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                  ) : record?.partial ? (
                    <MinusCircle size={18} className="mt-0.5 shrink-0 text-amber-400" />
                  ) : (
                    <XCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-200">{q.prompt}</div>
                    <div className="mt-1 text-sm text-emerald-300/90">
                      Réponse : {questionAnswerText(q)}
                    </div>
                    {q.explanation && <p className="mt-1.5 text-sm text-zinc-400">{q.explanation}</p>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (!question) return null;
  const isMulti = question.type === "mcq" && question.correct.length > 1;

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={((index + (validated || currentRecord ? 1 : 0)) / quiz.questions.length) * 100} className="flex-1" />
        <span className="text-xs font-semibold text-zinc-500">
          {index + 1} / {quiz.questions.length}
        </span>
      </div>

      <Card className="p-6">
        <div className="mb-1 text-xs font-semibold tracking-wide text-cyan-400 uppercase">
          {question.type === "open"
            ? "Question ouverte"
            : question.type === "truefalse"
              ? "Vrai ou faux"
              : isMulti
                ? "Choix multiples — plusieurs réponses"
                : "Choix unique"}
        </div>
        <h1 className="text-lg font-semibold text-zinc-100">{question.prompt}</h1>

        {question.type === "mcq" && (
          <div className="mt-5 space-y-2">
            {question.choices.map((choice) => {
              const isSelected = selected.includes(choice.id);
              const isCorrectChoice = question.correct.includes(choice.id);
              const showState = validated;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={validated}
                  onClick={() =>
                    setSelected((prev) =>
                      isMulti
                        ? isSelected
                          ? prev.filter((id) => id !== choice.id)
                          : [...prev, choice.id]
                        : [choice.id],
                    )
                  }
                  className={`block w-full cursor-pointer rounded-xl border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${
                    showState && isCorrectChoice
                      ? "border-emerald-500/70 bg-emerald-500/10 text-emerald-200"
                      : showState && isSelected && !isCorrectChoice
                        ? "border-rose-500/70 bg-rose-500/10 text-rose-200"
                        : isSelected
                          ? "border-indigo-500/70 bg-indigo-500/15 text-zinc-100"
                          : "border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  {choice.text}
                </button>
              );
            })}
          </div>
        )}

        {question.type === "truefalse" && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            {(["true", "false"] as const).map((value) => {
              const label = value === "true" ? "Vrai" : "Faux";
              const isSelected = selected[0] === value;
              const isCorrectChoice = String(question.answer) === value;
              return (
                <button
                  key={value}
                  type="button"
                  disabled={validated}
                  onClick={() => setSelected([value])}
                  className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-default ${
                    validated && isCorrectChoice
                      ? "border-emerald-500/70 bg-emerald-500/10 text-emerald-200"
                      : validated && isSelected
                        ? "border-rose-500/70 bg-rose-500/10 text-rose-200"
                        : isSelected
                          ? "border-indigo-500/70 bg-indigo-500/15 text-zinc-100"
                          : "border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {question.type === "open" && !currentRecord && (
          <textarea
            value={openText}
            onChange={(e) => setOpenText(e.target.value)}
            rows={5}
            placeholder="Rédige ta réponse avec tes mots…"
            className="mt-5 w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none"
          />
        )}

        {question.type === "open" && openText.trim() !== "" && !validated && !currentRecord && (
          <Button className="mt-4" onClick={() => setValidated(true)}>
            Comparer avec la réponse modèle
          </Button>
        )}

        {question.type === "open" && validated && (
          <div className="mt-5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-4">
            <div className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">Réponse modèle</div>
            <p className="mt-1.5 text-sm text-zinc-200">{question.modelAnswer}</p>
            {question.explanation && (
              <p className="mt-2 text-xs text-zinc-400">{question.explanation}</p>
            )}
            {!currentRecord && (
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="mr-1 self-center text-xs text-zinc-400">Auto-évaluation honnête :</span>
                <Button variant="success" onClick={() => gradeOpen("juste")}>Juste</Button>
                <Button variant="ghost" onClick={() => gradeOpen("partiel")}>Partiel</Button>
                <Button variant="danger" onClick={() => gradeOpen("faux")}>Faux</Button>
              </div>
            )}
          </div>
        )}

        {question.type !== "open" && validated && currentRecord && (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              currentRecord.correct
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-rose-500/40 bg-rose-500/10"
            }`}
          >
            <div
              className={`flex items-center gap-2 text-sm font-bold ${
                currentRecord.correct ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {currentRecord.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              {currentRecord.correct ? "Bonne réponse !" : "Ce n'est pas ça."}
            </div>
            <p className="mt-1.5 text-sm text-zinc-300">{question.explanation}</p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          {question.type !== "open" && !validated ? (
            <Button disabled={selected.length === 0} onClick={validateClosed}>
              Valider
            </Button>
          ) : currentRecord ? (
            <Button onClick={() => void goNext()}>
              {index + 1 < quiz.questions.length ? (
                <>
                  Question suivante <ArrowRight size={15} />
                </>
              ) : (
                "Voir mes résultats"
              )}
            </Button>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
