"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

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
    // If there's only 1 cycle, no need for a dropdown
    return null;
  }

  return (
    <div className="relative mt-1 inline-flex items-center gap-1.5">
      <select
        value={activeCycleId}
        onChange={handleCycleChange}
        disabled={isPending}
        className={`appearance-none bg-slate-100 dark:bg-white/5 text-[10px] text-secondary dark:text-slate-300 font-bold uppercase tracking-[0.2em] py-1 pl-2 pr-6 rounded-md hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer outline-none border border-transparent focus:border-primary/50 ${
          isPending ? "opacity-60 cursor-wait" : ""
        }`}
      >
        {cycles.map((c) => (
          <option key={c.id} value={c.id} className="text-slate-900 dark:text-slate-900 tracking-normal">
            {c.name}
          </option>
        ))}
      </select>
      {isPending && (
        <Loader2 className="w-3.5 h-3.5 text-primary dark:text-blue-400 animate-spin shrink-0" />
      )}
    </div>
  );
}
