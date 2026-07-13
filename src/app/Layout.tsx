import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  LayoutDashboard,
  Map,
  Brain,
  FlaskConical,
  Network,
  BarChart3,
  Trophy,
  Settings,
  Flame,
  Clock,
  Zap,
  Award,
} from "lucide-react";
import { useContent } from "./ContentContext";
import { getTotalXp, getDueReviewCount, getSecondsToday, getActivityDays } from "@/db/queries";
import { levelFromXp } from "@/core/xp";
import { computeStreak } from "@/core/progress";
import { dayKey, formatDuration } from "@/lib/format";
import type { ToastDetail } from "@/lib/toast";

const NAV = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { to: "/parcours", label: "Parcours", icon: Map },
  { to: "/revision", label: "Révisions", icon: Brain },
  { to: "/pratique", label: "Labs & missions", icon: FlaskConical },
  { to: "/competences", label: "Compétences", icon: Network },
  { to: "/stats", label: "Statistiques", icon: BarChart3 },
  { to: "/succes", label: "Succès", icon: Trophy },
  { to: "/parametres", label: "Paramètres", icon: Settings },
];

interface ToastItem extends ToastDetail {
  id: number;
}

function Toasts() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    let counter = 0;
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      const id = ++counter;
      setItems((prev) => [...prev, { ...detail, id }]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    };
    window.addEventListener("pna-toast", onToast);
    return () => window.removeEventListener("pna-toast", onToast);
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`fade-up flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-lg backdrop-blur ${
            item.kind === "badge"
              ? "border-amber-500/50 bg-amber-950/80 text-amber-200"
              : item.kind === "xp"
                ? "border-indigo-500/50 bg-indigo-950/80 text-indigo-200"
                : "border-zinc-700 bg-zinc-900/90 text-zinc-200"
          }`}
        >
          {item.kind === "badge" ? <Award size={16} /> : <Zap size={16} />}
          {item.message}
        </div>
      ))}
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const manifest = useContent();

  const totalXp = useLiveQuery(getTotalXp, [], 0);
  const dueCount = useLiveQuery(() => getDueReviewCount(), [], 0);
  const secondsToday = useLiveQuery(getSecondsToday, [], 0);
  const streak = useLiveQuery(
    async () => computeStreak(await getActivityDays(), dayKey(Date.now())),
    [],
    0,
  );

  const levelInfo = levelFromXp(manifest.levels, totalXp);

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-zinc-800/80 bg-zinc-950/95">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
            <Network size={18} className="text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold text-zinc-100">Network Academy</div>
            <div className="text-[11px] text-zinc-500">Ton lab personnel</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-500/15 text-indigo-300"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                }`
              }
            >
              <Icon size={17} />
              <span className="flex-1">{label}</span>
              {to === "/revision" && dueCount > 0 && (
                <span className="rounded-full bg-rose-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {dueCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-zinc-800/80 p-4">
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-xs font-semibold text-indigo-300">
              Niv. {levelInfo.current.level} · {levelInfo.current.name}
            </span>
            <span className="text-[11px] text-zinc-500">{totalXp} XP</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          {levelInfo.next && (
            <div className="mt-1.5 text-[11px] text-zinc-500">
              {levelInfo.next.minXp - totalXp} XP avant « {levelInfo.next.name} »
            </div>
          )}
        </div>
      </aside>

      <div className="ml-60 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-end gap-4 border-b border-zinc-800/60 bg-zinc-950/80 px-6 backdrop-blur">
          <div className="flex items-center gap-1.5 text-sm text-zinc-400" title="Temps étudié aujourd'hui">
            <Clock size={15} className="text-cyan-400" />
            {formatDuration(secondsToday)} aujourd'hui
          </div>
          <div
            className={`flex items-center gap-1.5 text-sm font-semibold ${streak > 0 ? "text-amber-400" : "text-zinc-600"}`}
            title="Jours d'étude consécutifs"
          >
            <Flame size={15} />
            {streak} j
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl min-w-0 px-6 py-8">{children}</main>
      </div>

      <Toasts />
    </div>
  );
}
