import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-50 flex flex-col selection:bg-primary/20 relative">
      {/* Top Animated Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[9999] overflow-hidden bg-slate-200 dark:bg-white/10">
        <div className="h-full w-full bg-gradient-to-r from-primary via-blue-400 to-indigo-500 animate-loading-bar" />
      </div>

      {/* Floating Status Pill */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/95 dark:bg-dark-surface/95 border border-slate-200/80 dark:border-white/10 shadow-xl backdrop-blur-md">
        <Loader2 className="w-4 h-4 text-primary dark:text-blue-400 animate-spin" />
        <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
          Memuat data...
        </span>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 space-y-8 md:space-y-12 pb-8 animate-pulse">
        {/* Quick Access Menu Cards Skeleton */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3 md:gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-24 md:h-28 bg-slate-100 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-white/5 rounded-2xl md:rounded-[1.75rem] p-4 flex flex-col items-center justify-center gap-2"
            >
              <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-white/10" />
              <div className="w-12 h-3 rounded-md bg-slate-200 dark:bg-white/10" />
            </div>
          ))}
        </div>

        {/* Main Content Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10">
          {/* Left Column Skeleton */}
          <div className="lg:col-span-8 space-y-8">
            {/* Budget limits skeleton */}
            <div className="h-44 bg-slate-100 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-white/5 rounded-[2rem] p-6 space-y-4">
              <div className="w-36 h-5 rounded-lg bg-slate-200 dark:bg-white/10" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-20 rounded-2xl bg-slate-200/70 dark:bg-white/5" />
                ))}
              </div>
            </div>

            {/* Daily Cashflow Skeleton */}
            <div className="h-96 bg-slate-100 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-white/5 rounded-[2rem] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div className="w-48 h-6 rounded-lg bg-slate-200 dark:bg-white/10" />
                <div className="w-24 h-6 rounded-lg bg-slate-200 dark:bg-white/10" />
              </div>
              <div className="space-y-3 pt-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-14 rounded-2xl bg-slate-200/70 dark:bg-white/5" />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column Skeleton */}
          <div className="lg:col-span-4 space-y-8">
            <div className="h-80 bg-slate-100 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-white/5 rounded-[2rem] p-6 space-y-4">
              <div className="w-32 h-5 rounded-lg bg-slate-200 dark:bg-white/10" />
              <div className="space-y-3 pt-2">
                <div className="h-10 rounded-xl bg-slate-200/70 dark:bg-white/5" />
                <div className="h-10 rounded-xl bg-slate-200/70 dark:bg-white/5" />
                <div className="h-10 rounded-xl bg-slate-200/70 dark:bg-white/5" />
                <div className="h-12 rounded-2xl bg-slate-200/70 dark:bg-white/5 mt-4" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
