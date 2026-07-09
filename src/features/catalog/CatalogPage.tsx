import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronRight, BookOpen, Lock } from "lucide-react";
import { useContent } from "@/app/ContentContext";
import { getProgressInputs } from "@/db/queries";
import { moduleProgressPct } from "@/core/progress";
import { Card, PageHeader, ProgressBar, Chip, EmptyState } from "@/components/ui";

export function CatalogPage() {
  const manifest = useContent();
  const inputs = useLiveQuery(getProgressInputs, []);
  const completed = inputs?.completedLessons ?? new Set<string>();

  const domains = [...manifest.domains].sort((a, b) => a.order - b.order);
  const modulesByDomain = new Map(
    domains.map((domain) => [
      domain.id,
      manifest.modules.filter((m) => m.domainId === domain.id).sort((a, b) => a.order - b.order),
    ]),
  );

  const isModuleComplete = (moduleId: string) => {
    const module = manifest.modules.find((m) => m.id === moduleId);
    return module ? moduleProgressPct(module, completed) === 100 : false;
  };

  return (
    <div className="fade-up">
      <PageHeader
        title="Parcours d'apprentissage"
        subtitle="Domaines et modules disponibles. Ajoute un dossier dans public/content/ pour enrichir le catalogue."
      />

      <div className="space-y-8">
        {domains.map((domain) => {
          const modules = modulesByDomain.get(domain.id) ?? [];
          return (
            <section key={domain.id}>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full" style={{ background: domain.color }} />
                <h2 className="text-lg font-bold text-zinc-100">{domain.title}</h2>
                <span className="text-xs text-zinc-500">{domain.description}</span>
              </div>

              {modules.length === 0 ? (
                <Card className="border-dashed p-4 text-sm text-zinc-600">
                  Aucun module pour l'instant — bientôt dans ton parcours.
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {modules.map((module) => {
                    const pct = moduleProgressPct(module, completed);
                    const missingPrereqs = module.prerequisites.filter((p) => !isModuleComplete(p));
                    return (
                      <Link key={module.id} to={`/module/${module.id}`}>
                        <Card className="group h-full p-5 transition-colors hover:border-indigo-500/50">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 font-semibold text-zinc-100">
                              <BookOpen size={16} className="text-indigo-400" />
                              {module.title}
                            </div>
                            <ChevronRight
                              size={16}
                              className="mt-1 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400"
                            />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm text-zinc-400">{module.description}</p>
                          <div className="mt-4 flex items-center gap-3">
                            <ProgressBar value={pct} className="flex-1" />
                            <span className="text-xs font-semibold text-zinc-400">{pct} %</span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <Chip>{module.lessons.length} leçon{module.lessons.length > 1 ? "s" : ""}</Chip>
                            {pct === 100 && <Chip color="emerald">Terminé</Chip>}
                            {missingPrereqs.length > 0 && (
                              <Chip color="amber">
                                <Lock size={11} /> Prérequis conseillé
                              </Chip>
                            )}
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {manifest.modules.length === 0 && (
        <EmptyState
          title="Catalogue vide"
          message="Ajoute un module dans public/content/ puis lance npm run content:scan."
        />
      )}
    </div>
  );
}
