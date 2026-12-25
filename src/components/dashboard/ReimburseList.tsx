"use client";

import { useState, useTransition } from "react";
import type { Transaction } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils/formatCurrency";
import { Receipt, Check, ArrowRightLeft, Loader2 } from "lucide-react";
import { markAsTransferred } from "@/lib/actions";
import { Toast, type ToastType } from "@/components/ui/Toast";

interface ReimburseListProps {
  transactions: Transaction[];
}

export default function ReimburseList({ transactions }: ReimburseListProps) {
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const pending = transactions.filter((t) => t.is_reimbursable && !t.is_transferred);
  const transferred = transactions.filter((t) => t.is_reimbursable && t.is_transferred);

  const totalPending = pending.reduce((acc, t) => acc + t.amount, 0);

  const handleMarkTransferred = (id: string, description: string) => {
    setPendingId(id);
    startTransition(async () => {
      try {
        await markAsTransferred(id);
        setToast({ message: `"${description}" ditandai sudah ditransfer`, type: "success" });
      } catch {
        setToast({ message: "Gagal memperbarui status", type: "error" });
      } finally {
        setPendingId(null);
      }
    });
  };

  if (pending.length === 0 && transferred.length === 0) {
    return null;
  }

  return (
    <section
      id="reimburse-section"
      className="bg-white dark:bg-dark-surface p-5 md:p-6 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none space-y-6 relative"
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Pending Reimbursable */}
      {pending.length > 0 && (
        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-amber-500/10 dark:bg-amber-500/15 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-none">
                  Reimburse
                </h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 leading-none">
                  Menunggu transfer
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-stone-500 dark:text-zinc-400 leading-none mb-1">
                Total
              </p>
              <p className="text-sm font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 leading-none">
                Rp {formatCurrency(totalPending)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {pending.map((tx) => (
              <div
                key={tx.id}
                className={`flex justify-between items-center gap-3 bg-stone-50 dark:bg-dark-elevated border border-stone-200/70 dark:border-white/[0.06] px-3.5 py-3 rounded-xl transition-opacity ${
                  pendingId === tx.id ? "opacity-50" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900 dark:text-zinc-100 leading-snug truncate">
                    {tx.description}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                    {formatDate(tx.date)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums font-semibold text-sm text-stone-800 dark:text-zinc-200">
                    {formatCurrency(tx.amount)}
                  </span>
                  <button
                    type="button"
                    disabled={isPending && pendingId === tx.id}
                    onClick={() => handleMarkTransferred(tx.id, tx.description)}
                    title="Tandai sudah ditransfer"
                    aria-label={`Tandai ${tx.description} sudah ditransfer`}
                    className="w-8 h-8 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 flex items-center justify-center text-stone-500 dark:text-zinc-400 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white dark:hover:bg-emerald-500 dark:hover:border-emerald-500 dark:hover:text-white transition-colors active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPending && pendingId === tx.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transferred */}
      {transferred.length > 0 && (
        <div
          className={
            pending.length > 0
              ? "pt-5 border-t border-stone-100 dark:border-white/[0.06]"
              : ""
          }
        >
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 bg-emerald-500/10 dark:bg-emerald-500/15 rounded-lg flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-sm font-semibold tracking-tight text-stone-700 dark:text-zinc-300">
              Sudah Ditransfer
            </h3>
          </div>

          <div className="space-y-2">
            {transferred.map((tx) => (
              <div
                key={tx.id}
                className="flex justify-between items-center gap-3 bg-stone-50/70 dark:bg-dark-elevated/60 border border-stone-100 dark:border-white/[0.05] px-3.5 py-2.5 rounded-xl opacity-75"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-600 dark:text-zinc-400 leading-snug line-through decoration-emerald-500/50 truncate">
                    {tx.description}
                  </p>
                  <p className="text-xs text-stone-400 dark:text-zinc-500 mt-0.5">
                    {formatDate(tx.date)}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-medium text-sm text-stone-500 dark:text-zinc-500 shrink-0">
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
