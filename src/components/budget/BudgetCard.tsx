import type { BudgetLimit } from "@/types";
import { formatCurrency, formatCompact } from "@/lib/utils/formatCurrency";

interface BudgetCardProps {
  budget: BudgetLimit;
  accentColor?: "blue" | "pink" | "emerald";
}

const DOT_COLORS = {
  blue: "bg-blue-500",
  pink: "bg-pink-500",
  emerald: "bg-emerald-500",
};

const BAR_COLORS = {
  blue: "bg-blue-500",
  pink: "bg-pink-500",
  emerald: "bg-emerald-500",
};

export default function BudgetCard({ budget, accentColor = "blue" }: BudgetCardProps) {
  const spent = budget.spent ?? 0;
  const remaining = budget.limit_amount - spent;
  const isOverLimit = remaining < 0;
  const percentage =
    budget.limit_amount > 0
      ? Math.min(100, Math.round((spent / budget.limit_amount) * 100))
      : spent > 0
      ? 100
      : 0;

  return (
    <div
      className={`hover-card bg-white dark:bg-dark-surface p-4 rounded-2xl border shadow-[0_1px_2px_rgba(28,25,23,0.03)] dark:shadow-none ${
        isOverLimit
          ? "border-rose-200/80 dark:border-rose-500/25"
          : "border-stone-200/80 dark:border-white/[0.08]"
      }`}
    >
      {/* Row 1: Dot + full label | spent / limit */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isOverLimit ? "bg-rose-500" : DOT_COLORS[accentColor]
            }`}
          />
          <h3 className="text-xs font-semibold text-stone-700 dark:text-zinc-200 leading-snug">
            {budget.label}
          </h3>
        </div>

        <div className="flex items-baseline gap-1 shrink-0 text-xs font-mono tabular-nums">
          <span
            className={`font-semibold ${
              isOverLimit
                ? "text-rose-600 dark:text-rose-400"
                : "text-stone-700 dark:text-zinc-300"
            }`}
          >
            {formatCompact(spent)}
          </span>
          <span className="text-stone-400 dark:text-zinc-500">
            / {formatCompact(budget.limit_amount)}
          </span>
        </div>
      </div>

      {/* Row 2: Remaining amount | status label */}
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <p
          className={`text-base font-mono tabular-nums font-bold tracking-tight ${
            isOverLimit
              ? "text-rose-600 dark:text-rose-400"
              : "text-stone-900 dark:text-zinc-50"
          }`}
        >
          {isOverLimit
            ? `-Rp ${formatCurrency(Math.abs(remaining))}`
            : `Rp ${formatCurrency(remaining)}`}
        </p>
        <p className="text-xs text-stone-500 dark:text-zinc-400 shrink-0">
          {isOverLimit ? "Melebihi limit" : "Tersisa"}
        </p>
      </div>

      {/* Row 3: Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-dark-elevated overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isOverLimit ? "bg-rose-500" : BAR_COLORS[accentColor]
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
