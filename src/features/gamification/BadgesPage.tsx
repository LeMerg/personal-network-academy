import { useLiveQuery } from "dexie-react-hooks";
import {
  Award,
  Footprints,
  Book,
  Target,
  Crown,
  Flame,
  Zap,
  Layers,
  Wrench,
  Brain,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { db } from "@/db/db";
import { ruleLabel } from "@/core/badges";
import { Card, PageHeader } from "@/components/ui";

const ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  book: Book,
  target: Target,
  crown: Crown,
  flame: Flame,
  zap: Zap,
  layers: Layers,
  wrench: Wrench,
  brain: Brain,
  award: Award,
};

export function BadgesPage() {
  const manifest = useContent();
  const unlocked = useLiveQuery(() => db.badgesUnlocked.toArray(), []);
  const unlockedMap = new Map((unlocked ?? []).map((b) => [b.badgeId, b.unlockedAt]));

  const unlockedCount = manifest.badges.filter((b) => unlockedMap.has(b.id)).length;

  return (
    <div className="fade-up">
      <PageHeader
        title="Succès"
        subtitle={`${unlockedCount} sur ${manifest.badges.length} débloqués. Chaque badge se gagne en travaillant, pas en cliquant.`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {manifest.badges.map((badge) => {
          const unlockedAt = unlockedMap.get(badge.id);
          const Icon = ICONS[badge.icon] ?? Award;
          return (
            <Card
              key={badge.id}
              className={`p-5 ${unlockedAt ? "border-amber-500/40" : "opacity-70"}`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    unlockedAt ? "bg-amber-500/20 text-amber-400" : "bg-zinc-800/80 text-zinc-600"
                  }`}
                >
                  {unlockedAt ? <Icon size={22} /> : <Lock size={20} />}
                </div>
                <div className="min-w-0">
                  <div className={`font-bold ${unlockedAt ? "text-amber-300" : "text-zinc-400"}`}>
                    {badge.name}
                  </div>
                  <p className="mt-0.5 text-sm text-zinc-500">{badge.description}</p>
                  <p className="mt-1.5 text-xs text-zinc-600">
                    {unlockedAt
                      ? `Débloqué le ${new Date(unlockedAt).toLocaleDateString("fr-FR")}`
                      : ruleLabel(badge.rule)}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
