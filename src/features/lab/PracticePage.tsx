import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { FlaskConical, Compass, CheckCircle2, Clock, Zap, ChevronRight } from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { db } from "@/db/db";
import type { LabEntry } from "@/core/content/schemas";
import { Card, PageHeader, Chip, DifficultyStars, EmptyState } from "@/components/ui";

function LabCard({ lab, done }: { lab: LabEntry; done: boolean }) {
  return (
    <Link to={`/lab/${lab.id}`}>
      <Card className="group mb-3 flex items-center gap-4 p-4 transition-colors hover:border-emerald-500/50">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            done ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-800/80 text-zinc-400"
          }`}
        >
          {done ? <CheckCircle2 size={20} /> : lab.kind === "mission" ? <Compass size={20} /> : <FlaskConical size={20} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-zinc-100">{lab.title}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <DifficultyStars value={lab.difficulty} />
            <Chip>
              <Clock size={11} /> ≈ {lab.estimatedMinutes} min
            </Chip>
            <Chip color="indigo">
              <Zap size={11} /> {lab.xp} XP
            </Chip>
            {done && <Chip color="emerald">Réussi</Chip>}
          </div>
        </div>
        <ChevronRight size={16} className="shrink-0 text-zinc-600 group-hover:text-emerald-400" />
      </Card>
    </Link>
  );
}

export function PracticePage() {
  const manifest = useContent();
  const labProgress = useLiveQuery(() => db.labProgress.toArray(), []);
  const doneIds = new Set(
    (labProgress ?? []).filter((l) => l.status === "completed").map((l) => l.labId),
  );

  const labs = manifest.labs.filter((l) => l.kind === "lab");
  const missions = manifest.labs.filter((l) => l.kind === "mission");

  return (
    <div className="fade-up">
      <PageHeader
        title="Labs & missions"
        subtitle="La pratique se fait sur ton vrai matériel (Wireshark, VMs, Packet Tracer…) — ici tu as le scénario, les étapes, les indices et la validation."
      />

      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-zinc-100">
        <FlaskConical size={18} className="text-emerald-400" /> Laboratoires
      </h2>
      {labs.length === 0 ? (
        <EmptyState title="Aucun lab" message="Les labs sont attachés aux leçons dans public/content/." />
      ) : (
        labs.map((lab) => <LabCard key={lab.id} lab={lab} done={doneIds.has(lab.id)} />)
      )}

      <h2 className="mt-8 mb-3 flex items-center gap-2 text-lg font-bold text-zinc-100">
        <Compass size={18} className="text-amber-400" /> Missions — scénarios réels
      </h2>
      {missions.length === 0 ? (
        <EmptyState title="Aucune mission" message="Ajoute un dossier dans public/content/missions/." />
      ) : (
        missions.map((lab) => <LabCard key={lab.id} lab={lab} done={doneIds.has(lab.id)} />)
      )}
    </div>
  );
}
