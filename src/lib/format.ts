export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export function startOfToday(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 1) return "moins d'une minute";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} h ${String(rest).padStart(2, "0")}` : `${hours} h`;
}

export function formatRelativeDate(timestamp: number): string {
  const diffDays = Math.floor((startOfToday() - timestamp) / 86_400_000) + 1;
  if (dayKey(timestamp) === dayKey(Date.now())) return "aujourd'hui";
  if (diffDays <= 1) return "hier";
  return new Date(timestamp).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
