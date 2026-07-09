import type { ReactNode } from "react";
import { Star } from "lucide-react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-zinc-800 bg-zinc-900/50 ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-zinc-50">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function ProgressBar({
  value,
  className = "",
  color,
}: {
  value: number;
  className?: string;
  color?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-zinc-800 ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
        style={{ width: `${pct}%`, ...(color ? { background: color } : {}) }}
      />
    </div>
  );
}

export function Chip({
  children,
  color = "zinc",
}: {
  children: ReactNode;
  color?: "zinc" | "indigo" | "emerald" | "amber" | "rose" | "cyan";
}) {
  const palette: Record<string, string> = {
    zinc: "border-zinc-700 bg-zinc-800/60 text-zinc-300",
    indigo: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
    emerald: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    rose: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    cyan: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${palette[color]}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "success" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const variants: Record<string, string> = {
    primary:
      "bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500",
    ghost:
      "border border-zinc-700 bg-transparent text-zinc-300 hover:border-zinc-500 hover:text-zinc-100",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500",
    danger: "bg-rose-600/90 text-white hover:bg-rose-500",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium tracking-wide text-zinc-500 uppercase">{label}</div>
        <div className="truncate text-lg font-bold text-zinc-100">{value}</div>
        {hint && <div className="text-xs text-zinc-500">{hint}</div>}
      </div>
    </Card>
  );
}

export function DifficultyStars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`Difficulté ${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={13}
          className={i <= value ? "fill-amber-400 text-amber-400" : "text-zinc-700"}
        />
      ))}
    </span>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <Card className="p-10 text-center">
      <div className="text-lg font-semibold text-zinc-300">{title}</div>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">{message}</p>
    </Card>
  );
}
