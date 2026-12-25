import type { CategorySpending } from "@/types";
import { getCategoryConfig } from "@/lib/utils/constants";
import { formatCompact } from "@/lib/utils/formatCurrency";

interface CategoryTrendGridProps {
  spending: CategorySpending[];
}

export default function CategoryTrendGrid({ spending }: CategoryTrendGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {spending.map((s) => {
        const config = getCategoryConfig(s.category);
        const Icon = config?.icon;
        const isUp = s.trend === "up";

        return (
          <div
            key={s.category}
            className="hover-card p-3.5 bg-white dark:bg-dark-surface rounded-2xl border border-stone-200/80 dark:border-white/[0.08] flex flex-col gap-2"
          >
            <div className="flex justify-between items-center gap-2">
              {config && Icon && (
                <div
                  className={`w-7 h-7 rounded-lg ${config.bgLight} ${config.bgDark} flex items-center justify-center ${config.textLight}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
              )}
              <span
                className={`text-xs font-semibold font-mono tabular-nums ${
                  isUp
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {s.trend_value}
              </span>
            </div>
            <div className="text-xs font-medium text-stone-500 dark:text-zinc-400 truncate">
              {s.category}
            </div>
            <div className="text-sm font-bold font-mono tabular-nums text-stone-900 dark:text-zinc-50">
              Rp {formatCompact(s.total_spent)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
