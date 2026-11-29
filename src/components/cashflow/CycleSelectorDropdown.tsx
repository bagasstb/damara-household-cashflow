"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface CycleSelectorDropdownProps {
  cycles: { id: string; name: string }[];
  activeCycleId: string;
}

export default function CycleSelectorDropdown({
  cycles,
  activeCycleId,
}: CycleSelectorDropdownProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="inline-flex items-center gap-1.5">
      <select
        value={activeCycleId}
        disabled={isPending}
        onChange={(e) => {
          const val = (e.target as HTMLSelectElement).value;
          startTransition(() => {
            router.push(val ? `/cashflow?cycle=${val}` : "/cashflow");
          });
        }}
        className={`text-xs font-black bg-slate-100 dark:bg-slate-800 border-0 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer ${
          isPending ? "opacity-60 cursor-wait" : ""
        }`}
      >
        {cycles.map((c) => (
          <option key={c.id} value={c.id}>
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
