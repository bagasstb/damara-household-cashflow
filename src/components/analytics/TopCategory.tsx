import { formatCurrency } from "@/lib/utils/formatCurrency";
import { getCategoryConfig } from "@/lib/utils/constants";
import type { CategorySpending } from "@/types";

interface TopCategoryProps {
  category?: CategorySpending | null;
}

export default function TopCategory({ category }: TopCategoryProps) {
  if (!category) {
    return (
      <div className="bg-white dark:bg-dark-surface p-5 rounded-2xl border border-dashed border-stone-300 dark:border-white/15 h-28 flex items-center justify-center">
        <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
          Belum ada pengeluaran
        </p>
      </div>
    );
  }

  const config = getCategoryConfig(category.category);
  const Icon = config?.icon;

  return (
    <div className="bg-white dark:bg-dark-surface p-5 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none">
      <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-3">
        Kategori Terbesar
      </p>
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            config
              ? `${config.bgLight} ${config.bgDark} ${config.textLight}`
              : "bg-stone-100 dark:bg-dark-elevated text-stone-700 dark:text-zinc-200"
          }`}
        >
          {Icon ? <Icon className="w-5 h-5" /> : null}
        </div>
        <div className="min-w-0">
          <h4 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 truncate">
            {category.category}
          </h4>
          <p className="text-xs font-medium font-mono tabular-nums text-stone-500 dark:text-zinc-400 mt-0.5">
            Rp {formatCurrency(category.total_spent)} siklus ini
          </p>
        </div>
      </div>
    </div>
  );
}
