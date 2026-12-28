"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Loader2, Pencil, Wallet, X } from "lucide-react";
import type { BudgetLimit } from "@/types";
import { getCategoryConfig } from "@/lib/utils/constants";
import { formatCurrency, formatCompact } from "@/lib/utils/formatCurrency";
import { updateBudgetLimit } from "@/lib/actions";
import { Toast, type ToastType } from "@/components/ui/Toast";

interface BudgetCardProps {
  budget: BudgetLimit;
  accentColor?: "blue" | "pink" | "emerald";
}

const ICON_COLORS = {
  blue: "text-blue-500",
  pink: "text-pink-500",
  emerald: "text-emerald-500",
};

const BAR_COLORS = {
  blue: "bg-blue-500",
  pink: "bg-pink-500",
  emerald: "bg-emerald-500",
};

export default function BudgetCard({ budget, accentColor = "blue" }: BudgetCardProps) {
  const [limitAmount, setLimitAmount] = useState<number>(budget.limit_amount);
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setLimitAmount(budget.limit_amount);
  }, [budget.limit_amount]);

  const spent = budget.spent ?? 0;
  const remaining = limitAmount - spent;
  const isOverLimit = remaining < 0;
  const percentage =
    limitAmount > 0
      ? Math.min(100, Math.round((spent / limitAmount) * 100))
      : spent > 0
      ? 100
      : 0;

  const catConfig =
    getCategoryConfig(budget.category?.name ?? "") ??
    getCategoryConfig(budget.label);
  const Icon = catConfig?.icon ?? Wallet;

  const startEditing = () => {
    setInputValue(
      limitAmount > 0 ? new Intl.NumberFormat("id-ID").format(limitAmount) : ""
    );
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setInputValue("");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = inputValue.replace(/\D/g, "");
    const nextLimit = digits ? Number(digits) : 0;

    if (nextLimit === limitAmount) {
      setIsEditing(false);
      return;
    }

    const prevLimit = limitAmount;
    setLimitAmount(nextLimit);
    setIsEditing(false);

    startTransition(async () => {
      try {
        const res = await updateBudgetLimit(budget.id, nextLimit);
        setLimitAmount(res.limit_amount);
        setToast({ message: `Limit ${budget.label} diperbarui`, type: "success" });
      } catch {
        setLimitAmount(prevLimit);
        setToast({ message: "Gagal memperbarui budget limit", type: "error" });
      }
    });
  };

  return (
    <div
      className={`hover-card bg-white dark:bg-dark-surface p-4 rounded-2xl border shadow-[0_1px_2px_rgba(28,25,23,0.03)] dark:shadow-none ${
        isOverLimit
          ? "border-rose-200/80 dark:border-rose-500/25"
          : "border-stone-200/80 dark:border-white/[0.08]"
      } ${isPending ? "opacity-75" : ""}`}
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Row 1: Icon + full label | spent / editable limit */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon
            aria-hidden="true"
            className={`w-3.5 h-3.5 shrink-0 ${
              isOverLimit ? "text-rose-500" : ICON_COLORS[accentColor]
            }`}
            strokeWidth={2}
          />
          <h3 className="text-xs font-semibold text-stone-700 dark:text-zinc-200 leading-snug">
            {budget.label}
          </h3>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-xs font-mono tabular-nums">
          <span
            className={`font-semibold ${
              isOverLimit
                ? "text-rose-600 dark:text-rose-400"
                : "text-stone-700 dark:text-zinc-300"
            }`}
          >
            {formatCompact(spent)}
          </span>
          <button
            type="button"
            onClick={startEditing}
            disabled={isPending}
            title="Edit total budget"
            aria-label={`Edit limit ${budget.label}`}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-100 dark:hover:bg-dark-elevated cursor-pointer transition-colors disabled:opacity-50"
          >
            <span>/ {formatCompact(limitAmount)}</span>
            <Pencil className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>

      {/* Row 2: Inline edit form OR Remaining amount | status label */}
      {isEditing ? (
        <form onSubmit={handleSave} className="flex items-center gap-1.5 mb-3">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400 dark:text-zinc-500 select-none">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={inputValue}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                setInputValue(
                  raw ? new Intl.NumberFormat("id-ID").format(Number(raw)) : ""
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelEditing();
              }}
              placeholder="0"
              autoFocus
              aria-label={`Total budget ${budget.label}`}
              className="w-full h-9 bg-stone-50 dark:bg-dark-elevated border border-stone-300 dark:border-white/25 focus:border-stone-900 dark:focus:border-white/50 rounded-xl pl-9 pr-3 text-sm font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-50 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            aria-label="Simpan limit"
            className="w-9 h-9 rounded-xl bg-stone-900 hover:bg-stone-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={cancelEditing}
            aria-label="Batal edit limit"
            className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-dark-elevated hover:bg-stone-200 dark:hover:bg-white/10 text-stone-600 dark:text-zinc-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <p
            className={`text-base font-mono tabular-nums font-bold tracking-tight ${
              isOverLimit
                ? "text-rose-600 dark:text-rose-400"
                : "text-stone-900 dark:text-zinc-50"
            }`}
          >
            {isOverLimit
              ? `-Rp ${formatCurrency(Math.abs(remaining))}`
              : `Rp ${formatCurrency(remaining)}`}
          </p>
          <p className="text-xs text-stone-500 dark:text-zinc-400 shrink-0">
            {isOverLimit ? "Melebihi limit" : "Tersisa"}
          </p>
        </div>
      )}

      {/* Row 3: Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-dark-elevated overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isOverLimit ? "bg-rose-500" : BAR_COLORS[accentColor]
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
