"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { syncBudgetLimitsFromSheet } from "@/lib/sheet-import";

export default function SyncLimitButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSync = () => {
    startTransition(async () => {
      try {
        await syncBudgetLimitsFromSheet();
        router.refresh();
      } catch (e) {
        console.error("Failed to sync limits:", e);
      }
    });
  };

  return (
    <button
      onClick={handleSync}
      disabled={isPending}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 cursor-pointer transition-colors ${
        isPending ? "opacity-50 cursor-not-allowed" : ""
      }`}
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`} />
      <span>{isPending ? "Syncing..." : "Sync Limit"}</span>
    </button>
  );
}
