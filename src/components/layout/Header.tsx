"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/app/providers";
import CycleSelector from "./CycleSelector";
import NewCycleButton from "./NewCycleButton";
interface HeaderCycle {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  gid?: string | null;
}

interface HeaderProps {
  cycles?: HeaderCycle[];
  activeCycle?: HeaderCycle;
}

export default function Header({ cycles = [], activeCycle }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-50 bg-light-bg/85 dark:bg-black/85 backdrop-blur-xl border-b border-stone-200/70 dark:border-white/[0.08] px-4 md:px-8 py-3 md:py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <h1 className="text-sm sm:text-base md:text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-tight truncate">
            Household Cashflow
          </h1>
          {activeCycle && (
            <CycleSelector cycles={cycles} activeCycleId={activeCycle.id} />
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NewCycleButton cycles={cycles} />

          <button
            onClick={toggleTheme}
            className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 hover:bg-stone-100 dark:hover:bg-dark-elevated text-stone-600 dark:text-zinc-300 transition-colors cursor-pointer"
            aria-label="Toggle Dark Mode"
            title={theme === "light" ? "Dark Mode" : "Light Mode"}
          >
            {theme === "light" ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
