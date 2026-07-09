import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Upload, ShieldCheck, Trash2, Database } from "lucide-react";
import { db, getMeta, setMeta } from "@/db/db";
import { exportBackup, importBackup } from "@/db/backup";
import { toast } from "@/lib/toast";
import { Card, PageHeader, Button } from "@/components/ui";

export function SettingsPage() {
  const dailyGoal = useLiveQuery(() => getMeta("dailyGoalMinutes", 30), [], 30);
  const fileInput = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string>("");

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted);
    void navigator.storage?.estimate?.().then((estimate) => {
      if (estimate.usage !== undefined) {
        setUsage(`${(estimate.usage / 1024 / 1024).toFixed(1)} Mo utilisés`);
      }
    });
  }, []);

  const requestPersist = async () => {
    const granted = await navigator.storage?.persist?.();
    setPersisted(granted ?? false);
    toast(
      granted
        ? "Stockage persistant activé : le navigateur ne purgera pas tes données."
        : "Le navigateur a refusé pour l'instant — réessaie après avoir utilisé l'app quelques jours.",
    );
  };

  const onImport = async (file: File) => {
    const confirmed = window.confirm(
      "Importer cette sauvegarde REMPLACERA toute ta progression actuelle. Continuer ?",
    );
    if (!confirmed) return;
    try {
      await importBackup(file);
      toast("Sauvegarde importée avec succès.");
      window.setTimeout(() => window.location.reload(), 800);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Fichier de sauvegarde invalide.");
    }
  };

  const onReset = async () => {
    const first = window.confirm("Effacer TOUTE ta progression (XP, quiz, notes, temps) ?");
    if (!first) return;
    const second = window.confirm("Vraiment sûr ? Cette action est irréversible sans sauvegarde.");
    if (!second) return;
    await db.delete();
    window.location.reload();
  };

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <PageHeader title="Paramètres" />

      <Card className="p-5">
        <h2 className="font-semibold text-zinc-100">Objectif quotidien</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Le temps d'étude visé chaque jour — visible sur ton tableau de bord.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <input
            type="number"
            min={5}
            max={480}
            step={5}
            value={dailyGoal}
            onChange={(e) => void setMeta("dailyGoalMinutes", Math.max(5, Number(e.target.value) || 30))}
            className="w-24 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-sm text-zinc-200 focus:border-indigo-500/60 focus:outline-none"
          />
          <span className="text-sm text-zinc-400">minutes par jour</span>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-zinc-100">
          <Database size={16} className="text-indigo-400" /> Sauvegarde
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Ta progression vit dans le navigateur (IndexedDB). Exporte régulièrement une sauvegarde JSON —
          c'est ton assurance contre un nettoyage de navigateur ou un changement de machine.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => void exportBackup()}>
            <Download size={15} /> Exporter ma progression
          </Button>
          <Button variant="ghost" onClick={() => fileInput.current?.click()}>
            <Upload size={15} /> Importer une sauvegarde
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onImport(file);
              e.target.value = "";
            }}
          />
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-zinc-100">
          <ShieldCheck size={16} className="text-emerald-400" /> Stockage persistant
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Demande au navigateur de ne jamais purger automatiquement les données de l'application.
          {usage && ` ${usage}.`}
        </p>
        <div className="mt-3">
          {persisted ? (
            <span className="text-sm font-semibold text-emerald-400">Activé — tes données sont protégées.</span>
          ) : (
            <Button variant="ghost" onClick={() => void requestPersist()}>
              Activer la protection
            </Button>
          )}
        </div>
      </Card>

      <Card className="mt-4 border-rose-500/30 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-rose-300">
          <Trash2 size={16} /> Zone dangereuse
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Repartir de zéro. Exporte une sauvegarde avant si tu as le moindre doute.
        </p>
        <Button variant="danger" className="mt-3" onClick={() => void onReset()}>
          Réinitialiser toute la progression
        </Button>
      </Card>
    </div>
  );
}
