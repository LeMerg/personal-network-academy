import { useLiveQuery } from "dexie-react-hooks";
import { useContent } from "@/app/ContentContext";
import { getProgressInputs } from "@/db/queries";
import { computeSkillProgress, EMPTY_INPUTS } from "@/core/progress";
import { Card, PageHeader, ProgressBar, Chip } from "@/components/ui";

export function SkillsPage() {
  const manifest = useContent();
  const inputs = useLiveQuery(getProgressInputs, []);
  const skillPct = computeSkillProgress(manifest, inputs ?? EMPTY_INPUTS);

  const coveredSkillIds = new Set<string>();
  for (const module of manifest.modules) {
    for (const lesson of module.lessons) {
      for (const skill of lesson.skills) coveredSkillIds.add(skill.id);
    }
  }
  for (const lab of manifest.labs) {
    for (const id of lab.skillIds) coveredSkillIds.add(id);
  }

  const domains = [...manifest.domains].sort((a, b) => a.order - b.order);

  return (
    <div className="fade-up">
      <PageHeader
        title="Compétences"
        subtitle="La progression combine leçons terminées, maîtrise des quiz et labs réussis. Les compétences grisées attendent leur contenu."
      />

      <div className="space-y-6">
        {domains.map((domain) => {
          const skills = manifest.skills.filter((s) => s.domainId === domain.id);
          if (skills.length === 0) return null;
          const covered = skills.filter((s) => coveredSkillIds.has(s.id));
          const upcoming = skills.filter((s) => !coveredSkillIds.has(s.id));
          return (
            <Card key={domain.id} className="p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full" style={{ background: domain.color }} />
                <h2 className="text-lg font-bold text-zinc-100">{domain.title}</h2>
              </div>

              {covered.length > 0 && (
                <div className="space-y-4">
                  {covered.map((skill) => {
                    const pct = skillPct.get(skill.id) ?? 0;
                    return (
                      <div key={skill.id}>
                        <div className="mb-1 flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-zinc-200">{skill.name}</span>
                          <span
                            className={`text-xs font-bold ${
                              pct >= 100 ? "text-emerald-400" : pct > 0 ? "text-indigo-300" : "text-zinc-600"
                            }`}
                          >
                            {pct} %
                          </span>
                        </div>
                        <ProgressBar value={pct} />
                        <div className="mt-1 text-xs text-zinc-500">{skill.description}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {upcoming.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-zinc-800/70 pt-4">
                  {upcoming.map((skill) => (
                    <Chip key={skill.id}>{skill.name} — à venir</Chip>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
