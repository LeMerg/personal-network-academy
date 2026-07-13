import { useLiveQuery } from "dexie-react-hooks";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Clock, Zap, BookOpen, HelpCircle } from "lucide-react";
import { db } from "@/db/db";
import { dayKey, formatDuration } from "@/lib/format";
import { Card, PageHeader, StatCard } from "@/components/ui";

function lastNDays(n: number): string[] {
  const days: string[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(cursor);
    d.setDate(d.getDate() - i);
    days.push(dayKey(d.getTime()));
  }
  return days;
}

function shortLabel(key: string): string {
  const [, m, d] = key.split("-");
  return `${d}/${m}`;
}

export function StatsPage() {
  const xpEvents = useLiveQuery(() => db.xpEvents.toArray(), []);
  const sessions = useLiveQuery(() => db.studySessions.toArray(), []);
  const attempts = useLiveQuery(() => db.quizAttempts.toArray(), []);
  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []);

  if (!xpEvents || !sessions || !attempts || !lessonProgress) {
    return <div className="py-20 text-center text-sm text-zinc-500">Chargement…</div>;
  }

  const days = lastNDays(30);
  const xpByDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const event of xpEvents) {
    const key = dayKey(event.date);
    if (xpByDay.has(key)) xpByDay.set(key, (xpByDay.get(key) ?? 0) + event.amount);
  }
  const minutesByDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const session of sessions) {
    const key = dayKey(session.startedAt);
    if (minutesByDay.has(key)) {
      minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + session.seconds / 60);
    }
  }
  const chartData = days.map((key) => ({
    day: shortLabel(key),
    xp: xpByDay.get(key) ?? 0,
    minutes: Math.round(minutesByDay.get(key) ?? 0),
  }));

  const totalSeconds = sessions.reduce((sum, s) => sum + s.seconds, 0);
  const totalXp = xpEvents.reduce((sum, e) => sum + e.amount, 0);
  const lessonsDone = lessonProgress.filter((l) => l.status === "completed").length;

  const bestByQuiz = new Map<string, number>();
  for (const attempt of attempts) {
    bestByQuiz.set(attempt.quizId, Math.max(bestByQuiz.get(attempt.quizId) ?? 0, attempt.scorePct));
  }
  const avgBest =
    bestByQuiz.size > 0
      ? Math.round([...bestByQuiz.values()].reduce((a, b) => a + b, 0) / bestByQuiz.size)
      : 0;

  const wrongCount = new Map<string, number>();
  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      if (!answer.correct) wrongCount.set(answer.questionId, (wrongCount.get(answer.questionId) ?? 0) + 1);
    }
  }
  const hardest = [...wrongCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const tooltipStyle = {
    background: "#18181b",
    border: "1px solid #3f3f46",
    borderRadius: "10px",
    fontSize: "12px",
    color: "#e4e4e7",
  };

  return (
    <div className="fade-up">
      <PageHeader title="Statistiques" subtitle="Ton activité des 30 derniers jours et ta maîtrise des quiz." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<Clock size={20} />} label="Temps total" value={formatDuration(totalSeconds)} />
        <StatCard icon={<Zap size={20} />} label="XP total" value={totalXp} />
        <StatCard icon={<BookOpen size={20} />} label="Leçons terminées" value={lessonsDone} />
        <StatCard
          icon={<HelpCircle size={20} />}
          label="Score moyen (meilleurs)"
          value={bestByQuiz.size > 0 ? `${avgBest} %` : "·"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-zinc-400 uppercase">XP gagnés par jour</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="day" tick={{ fill: "#71717a", fontSize: 11 }} interval={4} tickLine={false} />
              <YAxis tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="xp" name="XP" stroke="#818cf8" fill="#4f46e5" fillOpacity={0.25} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-zinc-400 uppercase">Minutes étudiées par jour</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="day" tick={{ fill: "#71717a", fontSize: 11 }} interval={4} tickLine={false} />
              <YAxis tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#27272a", opacity: 0.4 }} />
              <Bar dataKey="minutes" name="Minutes" fill="#22d3ee" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-zinc-400 uppercase">
          Questions qui te résistent
        </h2>
        {hardest.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Aucune erreur enregistrée pour l'instant. Les questions ratées en quiz apparaîtront ici.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-800/70">
            {hardest.map(([questionId, count]) => (
              <li key={questionId} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="flex-1 font-mono text-xs text-zinc-400">{questionId}</span>
                <span className="font-semibold text-rose-400">
                  {count} erreur{count > 1 ? "s" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        {hardest.length > 0 && (
          <p className="mt-3 text-xs text-zinc-500">
            Ces questions reviennent automatiquement dans tes révisions espacées jusqu'à ce qu'elles soient acquises.
          </p>
        )}
      </Card>
    </div>
  );
}
