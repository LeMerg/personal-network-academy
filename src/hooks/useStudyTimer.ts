import { useEffect } from "react";
import { addStudyTime } from "@/db/repos";

/**
 * Comptabilise automatiquement le temps passé sur une page d'étude.
 * Le temps est mis en pause quand l'onglet est masqué, et enregistré
 * toutes les 60 s ainsi qu'à la sortie de la page.
 */
export function useStudyTimer(refId: string | undefined): void {
  useEffect(() => {
    if (!refId) return;

    let accumulatedMs = 0;
    let lastTick = Date.now();
    let visible = !document.hidden;

    const collect = () => {
      const now = Date.now();
      if (visible) accumulatedMs += now - lastTick;
      lastTick = now;
    };

    const flush = () => {
      collect();
      const seconds = accumulatedMs / 1000;
      accumulatedMs = 0;
      if (seconds >= 5) void addStudyTime(refId, seconds);
    };

    const onVisibility = () => {
      collect();
      visible = !document.hidden;
    };

    const interval = window.setInterval(flush, 60_000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", flush);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, [refId]);
}
