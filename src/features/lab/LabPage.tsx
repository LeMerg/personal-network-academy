import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  CheckCircle2,
  Lightbulb,
  Wrench,
  Clock,
  Zap,
  NotebookPen,
  Target,
  BookOpenCheck,
} from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { findLab, loadLab } from "@/core/content/loader";
import type { Lab } from "@/core/content/schemas";
import { db } from "@/db/db";
import { toggleLabCriterion, completeLab, saveNote } from "@/db/repos";
import { checkBadges } from "@/db/badges";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { Markdown } from "@/components/Markdown";
import { Card, Button, Chip, DifficultyStars, EmptyState, PageHeader } from "@/components/ui";

function LabStep({
  index,
  title,
  instructions,
  hint,
}: {
  index: number;
  title: string;
  instructions: string;
  hint?: string;
}) {
  const [showHint, setShowHint] = useState(false);
  return (
    <Card className="mb-3 p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-bold text-indigo-300">
          {index}
        </span>
        <h3 className="font-semibold text-zinc-100">{title}</h3>
      </div>
      <div className="mt-3 ml-10">
        <Markdown>{instructions}</Markdown>
        {hint &&
          (showHint ? (
            <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
                <Lightbulb size={13} /> Indice
              </div>
              {hint}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="mt-2 flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-amber-400/80 hover:text-amber-300"
            >
              <Lightbulb size={13} /> Voir l'indice
            </button>
          ))}
      </div>
    </Card>
  );
}

export function LabPage() {
  const manifest = useContent();
  const { labId } = useParams();
  const entry = labId ? findLab(manifest, labId) : null;

  const [lab, setLab] = useState<Lab | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [showDebrief, setShowDebrief] = useState(false);

  const progress = useLiveQuery(() => (labId ? db.labProgress.get(labId) : undefined), [labId]);
  const note = useLiveQuery(() => (labId ? db.notes.get(`note-${labId}`) : undefined), [labId]);

  useStudyTimer(entry?.id);

  useEffect(() => {
    if (entry) void loadLab(entry.path).then(setLab);
  }, [entry?.path]);

  if (!entry) {
    return <EmptyState title="Lab introuvable" message="Ce lab n'existe pas (ou plus) dans le contenu." />;
  }
  if (!lab) {
    return <div className="py-20 text-center text-sm text-zinc-500">Chargement du lab…</div>;
  }

  const checked = new Set(progress?.checkedCriteria ?? []);
  const allChecked = lab.validation.every((v) => checked.has(v.id));
  const isDone = progress?.status === "completed";
  const skillNames = lab.skillIds
    .map((id) => manifest.skills.find((s) => s.id === id)?.name ?? id)
    .join(", ");

  const onComplete = async () => {
    const awarded = await completeLab(entry);
    if (awarded) await checkBadges(manifest);
  };

  return (
    <div className="fade-up">
      <div className="mb-2 text-xs text-zinc-500">
        <Link to="/pratique" className="hover:text-indigo-400">Labs & missions</Link>
      </div>
      <PageHeader title={lab.title} />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <DifficultyStars value={lab.difficulty} />
        <Chip>
          <Clock size={11} /> ≈ {lab.estimatedMinutes} min
        </Chip>
        <Chip color="indigo">
          <Zap size={11} /> {lab.xp} XP
        </Chip>
        <Chip color="cyan">{skillNames}</Chip>
        {isDone && (
          <Chip color="emerald">
            <CheckCircle2 size={11} /> Réussi
          </Chip>
        )}
      </div>

      <Card className="mb-4 p-5">
        <Markdown>{lab.context}</Markdown>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3.5 text-sm text-indigo-200">
          <Target size={16} className="mt-0.5 shrink-0" />
          <div>
            <span className="font-bold">Objectif : </span>
            {lab.objective}
          </div>
        </div>
        {lab.tools.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
            <Wrench size={13} className="text-zinc-500" />
            {lab.tools.map((tool) => (
              <Chip key={tool}>{tool}</Chip>
            ))}
          </div>
        )}
      </Card>

      <h2 className="mt-6 mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">Étapes</h2>
      {lab.steps.map((step, i) => (
        <LabStep key={i} index={i + 1} title={step.title} instructions={step.instructions} hint={step.hint} />
      ))}

      <h2 className="mt-6 mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">
        Validation — coche honnêtement
      </h2>
      <Card className="p-5">
        <div className="space-y-2.5">
          {lab.validation.map((criterion) => (
            <label key={criterion.id} className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={checked.has(criterion.id)}
                disabled={isDone}
                onChange={() => void toggleLabCriterion(entry.id, criterion.id)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
              />
              <span className={checked.has(criterion.id) ? "text-zinc-200" : "text-zinc-400"}>
                {criterion.criterion}
              </span>
            </label>
          ))}
        </div>
        {!isDone && (
          <Button
            variant="success"
            className="mt-5"
            disabled={!allChecked}
            onClick={() => void onComplete()}
          >
            <CheckCircle2 size={16} />
            {allChecked ? `Valider le ${lab.kind === "mission" ? "scénario" : "lab"} (+${lab.xp} XP)` : "Coche tous les critères pour valider"}
          </Button>
        )}
      </Card>

      {lab.debrief && (
        <Card className="mt-4 p-5">
          {isDone || showDebrief ? (
            <>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-violet-300">
                <BookOpenCheck size={15} /> Débriefing
              </div>
              <Markdown>{lab.debrief}</Markdown>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowDebrief(true)}
              className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-violet-400 hover:text-violet-300"
            >
              <BookOpenCheck size={15} /> Voir le débriefing (essaie d'abord par toi-même !)
            </button>
          )}
        </Card>
      )}

      <Card className="mt-4 p-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-300">
          <NotebookPen size={15} className="text-indigo-400" /> Mes notes de lab
        </div>
        <textarea
          value={noteDraft ?? note?.markdown ?? ""}
          onChange={(e) => setNoteDraft(e.target.value)}
          onBlur={() => {
            if (noteDraft !== null) void saveNote(entry.id, noteDraft);
          }}
          placeholder="Constats, valeurs relevées, hypothèses, diagnostic…"
          rows={6}
          className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none"
        />
      </Card>
    </div>
  );
}
