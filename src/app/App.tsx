import { useEffect, useState } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { loadManifest } from "@/core/content/loader";
import type { Manifest } from "@/core/content/schemas";
import { ContentContext } from "./ContentContext";
import { Layout } from "./Layout";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { CatalogPage } from "@/features/catalog/CatalogPage";
import { ModulePage } from "@/features/catalog/ModulePage";
import { LessonPage } from "@/features/lesson/LessonPage";
import { QuizPage } from "@/features/quiz/QuizPage";
import { PracticePage } from "@/features/lab/PracticePage";
import { LabPage } from "@/features/lab/LabPage";
import { SkillsPage } from "@/features/skills/SkillsPage";
import { ReviewPage } from "@/features/review/ReviewPage";
import { StatsPage } from "@/features/stats/StatsPage";
import { BadgesPage } from "@/features/gamification/BadgesPage";
import { SettingsPage } from "@/features/settings/SettingsPage";

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    loadManifest()
      .then(setManifest)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center">
          <div className="text-lg font-bold text-rose-300">Impossible de charger le contenu</div>
          <p className="mt-2 text-sm text-zinc-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-zinc-500">Chargement du contenu…</div>
      </div>
    );
  }

  return (
    <ContentContext.Provider value={manifest}>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/parcours" element={<CatalogPage />} />
            <Route path="/module/:moduleId" element={<ModulePage />} />
            <Route path="/lecon/:lessonId" element={<LessonPage />} />
            <Route path="/quiz/:lessonId" element={<QuizPage />} />
            <Route path="/pratique" element={<PracticePage />} />
            <Route path="/lab/:labId" element={<LabPage />} />
            <Route path="/competences" element={<SkillsPage />} />
            <Route path="/revision" element={<ReviewPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/succes" element={<BadgesPage />} />
            <Route path="/parametres" element={<SettingsPage />} />
          </Routes>
        </Layout>
      </HashRouter>
    </ContentContext.Provider>
  );
}
