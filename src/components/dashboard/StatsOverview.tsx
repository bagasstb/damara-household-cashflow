import { formatCurrency } from "@/lib/utils/formatCurrency";
import type { CycleSummary } from "@/types";

interface StatsOverviewProps {
  summary: CycleSummary;
  cycleRange?: string;
}

export default function StatsOverview({ summary, cycleRange }: StatsOverviewProps) {
  return (
    <section className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 md:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none">
      <div className="space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
            Total Pengeluaran Siklus
          </p>
          {cycleRange && (
            <span className="shrink-0 text-xs font-medium text-stone-500 dark:text-zinc-400 bg-stone-100/90 dark:bg-dark-elevated border border-stone-200/70 dark:border-white/[0.06] px-2.5 py-0.5 rounded-full whitespace-nowrap">
              {cycleRange}
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-sm font-semibold text-stone-400 dark:text-zinc-500">
            Rp
          </span>
          <span className="text-3xl md:text-4xl font-bold font-mono tabular-nums tracking-tight text-stone-900 dark:text-zinc-50">
            {formatCurrency(summary.total_spent)}
          </span>
        </div>
        {summary.comparison_text && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {summary.comparison_text}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-8 mt-5 pt-4 border-t border-stone-100 dark:border-white/[0.06]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
              Fixed Costs
            </span>
            <span className="text-xs font-mono text-stone-400 dark:text-zinc-500">
              {summary.fixed_percentage}%
            </span>
          </div>
          <p className="text-sm sm:text-base md:text-lg font-semibold font-mono tabular-nums text-stone-900 dark:text-zinc-100">
            Rp {formatCurrency(summary.fixed_costs)}
          </p>
        </div>

        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
              Expense Costs
            </span>
            <span className="text-xs font-mono text-stone-400 dark:text-zinc-500">
              {summary.expense_percentage}%
            </span>
          </div>
          <p className="text-sm sm:text-base md:text-lg font-semibold font-mono tabular-nums text-stone-900 dark:text-zinc-100">
            Rp {formatCurrency(summary.expense_costs)}
          </p>
        </div>
      </div>
    </section>
  );
}
