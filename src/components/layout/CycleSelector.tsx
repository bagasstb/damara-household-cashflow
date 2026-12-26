"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";

interface Cycle {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
}

interface CycleSelectorProps {
  cycles: Cycle[];
  activeCycleId: string;
}

export default function CycleSelector({ cycles, activeCycleId }: CycleSelectorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleCycleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cycleId = e.target.value;
    startTransition(() => {
      router.push(`/?cycle=${cycleId}`);
    });
  };

  if (cycles.length <= 1) {
    return null;
  }

  return (
    <div className="relative inline-flex items-center gap-1.5 min-w-0 max-w-full">
      <div className="relative inline-flex items-center min-w-0 max-w-full">
        <select
          value={activeCycleId}
          onChange={handleCycleChange}
          disabled={isPending}
          className={`appearance-none bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 text-xs font-semibold text-stone-700 dark:text-zinc-200 py-1.5 pl-3 pr-7 rounded-full hover:bg-stone-100 dark:hover:bg-dark-elevated cursor-pointer outline-none focus:border-stone-400 dark:focus:border-white/25 transition-colors max-w-full sm:max-w-none truncate ${
            isPending ? "opacity-60 cursor-wait" : ""
          }`}
        >
          {cycles.map((c) => (
            <option key={c.id} value={c.id} className="text-stone-900 bg-white">
              {c.name}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 pointer-events-none absolute right-2.5" />
      </div>
      {isPending && (
        <Loader2 className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 animate-spin shrink-0" />
      )}
    </div>
  );
}
