import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg flex flex-col relative">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-0.5 z-[9999] overflow-hidden bg-stone-200 dark:bg-white/10">
        <div className="h-full w-full bg-stone-900 dark:bg-zinc-100 animate-loading-bar" />
      </div>

      {/* Floating Status Pill */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-dark-surface/95 border border-stone-200/80 dark:border-white/10 shadow-sm backdrop-blur-md">
        <Loader2 className="w-3.5 h-3.5 text-stone-700 dark:text-zinc-200 animate-spin" />
        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-200">
          Memuat data...
        </span>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 lg:px-8 pt-4 md:pt-6 space-y-5 md:space-y-6 pb-28 lg:pb-12 animate-pulse">
        {/* Verdict Card Skeleton */}
        <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="space-y-2.5">
              <div className="w-36 h-3.5 rounded bg-stone-200 dark:bg-zinc-800" />
              <div className="w-52 h-9 rounded-lg bg-stone-200 dark:bg-zinc-800" />
            </div>
            <div className="w-28 h-6 rounded-full bg-stone-200 dark:bg-zinc-800" />
          </div>
          <div className="grid grid-cols-2 gap-6 pt-4 border-t border-stone-100 dark:border-white/[0.06]">
            <div className="space-y-2">
              <div className="w-20 h-3 rounded bg-stone-200 dark:bg-zinc-800" />
              <div className="w-28 h-5 rounded bg-stone-200 dark:bg-zinc-800" />
            </div>
            <div className="space-y-2">
              <div className="w-24 h-3 rounded bg-stone-200 dark:bg-zinc-800" />
              <div className="w-28 h-5 rounded bg-stone-200 dark:bg-zinc-800" />
            </div>
          </div>
        </div>

        {/* Horizontal Pill Strip Skeleton */}
        <div className="flex items-center gap-2 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-8 w-24 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] shrink-0"
            />
          ))}
        </div>

        {/* Main Content Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-8 space-y-6">
            {/* Budget Limits Skeleton */}
            <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 space-y-4">
              <div className="w-32 h-4 rounded bg-stone-200 dark:bg-zinc-800" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 rounded-xl bg-stone-100 dark:bg-dark-elevated" />
                ))}
              </div>
            </div>

            {/* Daily Cashflow Skeleton */}
            <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <div className="w-40 h-4 rounded bg-stone-200 dark:bg-zinc-800" />
                <div className="w-20 h-4 rounded bg-stone-200 dark:bg-zinc-800" />
              </div>
              <div className="space-y-2.5">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-14 rounded-xl bg-stone-100 dark:bg-dark-elevated" />
                ))}
              </div>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-4">
            <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 space-y-4">
              <div className="w-36 h-4 rounded bg-stone-200 dark:bg-zinc-800" />
              <div className="h-12 rounded-xl bg-stone-100 dark:bg-dark-elevated" />
              <div className="h-10 rounded-xl bg-stone-100 dark:bg-dark-elevated" />
              <div className="h-10 rounded-xl bg-stone-100 dark:bg-dark-elevated" />
              <div className="h-12 rounded-xl bg-stone-200 dark:bg-zinc-800 mt-2" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
