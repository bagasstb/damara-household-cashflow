import { ArrowUpRight } from "lucide-react";

export default function TrendInsights() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-white dark:bg-dark-surface p-4 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none">
        <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-1.5">
          Tren Mingguan
        </p>
        <div className="flex items-center gap-1">
          <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            +12%
          </span>
          <ArrowUpRight className="w-4 h-4 text-rose-500 dark:text-rose-400" />
        </div>
        <p className="text-xs text-stone-400 dark:text-zinc-500 mt-0.5">
          vs minggu lalu
        </p>
      </div>

      <div className="bg-white dark:bg-dark-surface p-4 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none">
        <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-1.5">
          Rata-rata / Hari
        </p>
        <div className="flex items-baseline gap-1">
          <span className="text-xs font-medium text-stone-400 dark:text-zinc-500">
            Rp
          </span>
          <span className="text-lg font-bold font-mono tabular-nums text-stone-900 dark:text-zinc-50">
            218k
          </span>
        </div>
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
          Terkendali
        </p>
      </div>
    </div>
  );
}
