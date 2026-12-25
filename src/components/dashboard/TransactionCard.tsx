"use client";

import { useState, useTransition, useCallback } from "react";
import type { Transaction } from "@/types";
import { formatDateFull, formatCurrency } from "@/lib/utils/formatCurrency";
import { getCategoryConfig, CATEGORIES, CHANNELS } from "@/lib/utils/constants";
import { deleteTransaction, updateTransaction } from "@/lib/actions";
import { Trash2, Pencil, Check } from "lucide-react";
import { Toast, type ToastType } from "@/components/ui/Toast";

interface TransactionCardProps {
  transaction: Transaction;
  showDate?: boolean;
}

interface ToastState {
  message: string;
  type: ToastType;
}

export default function TransactionCard({ transaction: tx, showDate = true }: TransactionCardProps) {
  const catConfig = getCategoryConfig(tx.category?.name ?? "");
  const Icon = catConfig?.icon;

  const [mode, setMode] = useState<"view" | "edit" | "confirm-delete">("view");
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastState | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];
  const [editForm, setEditForm] = useState({
    description: tx.description,
    amount: String(tx.amount),
    category: tx.category?.name ?? "",
    channel: tx.channel,
    cost_type: tx.cost_type,
    date: tx.date.split("T")[0],
    is_reimbursable: tx.is_reimbursable || false,
  });

  const showToast = useCallback((message: string, type: ToastType) => {
    setToast({ message, type });
  }, []);

  const handleDelete = () => {
    startTransition(async () => {
      await deleteTransaction(tx.id);
      showToast("Transaksi dihapus", "delete");
    });
  };

  const handleSave = () => {
    startTransition(async () => {
      await updateTransaction(tx.id, {
        description: editForm.description,
        amount: Number(editForm.amount),
        category: editForm.category,
        channel: editForm.channel,
        cost_type: editForm.cost_type,
        is_reimbursable: editForm.is_reimbursable,
        date: editForm.date,
      });
      setMode("view");
      showToast("Transaksi diperbarui", "success");
    });
  };

  return (
    <div className="space-y-1.5">
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}

      {showDate && mode === "view" && (
        <p className="text-xs font-semibold text-stone-500 dark:text-zinc-400 pt-2 first:pt-0 pl-1">
          {formatDateFull(tx.date)}
        </p>
      )}

      {mode === "confirm-delete" ? (
        <div className="bg-rose-50 dark:bg-rose-500/10 p-4 rounded-2xl border border-rose-200 dark:border-rose-500/25">
          <p className="text-sm font-semibold text-stone-900 dark:text-zinc-50 mb-1">{tx.description}</p>
          <p className="text-xs text-rose-700 dark:text-rose-300 mb-3">
            Yakin mau hapus transaksi ini?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setMode("view")}
              className="flex-1 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-300 bg-white dark:bg-dark-elevated rounded-xl border border-stone-200 dark:border-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleDelete}
              disabled={isPending}
              className="flex-1 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer disabled:opacity-60"
            >
              {isPending ? "Menghapus…" : "Hapus"}
            </button>
          </div>
        </div>
      ) : mode === "edit" ? (
        <div className="bg-white dark:bg-dark-surface p-4 rounded-2xl border border-stone-300 dark:border-white/15 space-y-3">
          <p className="text-xs font-semibold text-stone-500 dark:text-zinc-400">Edit Transaksi</p>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1 relative">
              <label className="text-xs text-stone-500 dark:text-zinc-400">Tanggal</label>
              <div className="w-full h-10 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3 flex items-center text-xs font-medium text-stone-900 dark:text-zinc-100 cursor-pointer truncate">
                {formatDateFull(editForm.date)}
              </div>
              <input
                id={`date-edit-${tx.id}`}
                type="date"
                value={editForm.date}
                max={todayStr}
                onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                onClick={(e) => (e.target as HTMLInputElement).showPicker()}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer pointer-events-auto z-10 pt-5"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-stone-500 dark:text-zinc-400">Nominal</label>
              <input
                type="text"
                inputMode="numeric"
                value={editForm.amount ? formatCurrency(Number(editForm.amount)) : ""}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/\D/g, "");
                  setEditForm((f) => ({ ...f, amount: rawValue }));
                }}
                className="w-full h-10 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-mono font-semibold text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-stone-500 dark:text-zinc-400">Keterangan</label>
            <input
              type="text"
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full h-10 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-medium text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs text-stone-500 dark:text-zinc-400">Category</label>
              <select
                value={editForm.category}
                onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full h-10 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3 text-xs font-medium text-stone-900 dark:text-zinc-100 focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-stone-500 dark:text-zinc-400">Channel</label>
              <select
                value={editForm.channel}
                onChange={(e) => setEditForm((f) => ({ ...f, channel: e.target.value }))}
                className="w-full h-10 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3 text-xs font-medium text-stone-900 dark:text-zinc-100 focus:outline-none cursor-pointer"
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2.5 pl-0.5 pt-0.5">
            <input
              type="checkbox"
              id={`reimburse-card-${tx.id}`}
              checked={editForm.is_reimbursable}
              onChange={(e) => setEditForm((f) => ({ ...f, is_reimbursable: e.target.checked }))}
              className="w-4 h-4 rounded accent-stone-900 dark:accent-white cursor-pointer"
            />
            <label
              htmlFor={`reimburse-card-${tx.id}`}
              className="text-xs font-medium text-stone-600 dark:text-zinc-300 cursor-pointer select-none"
            >
              Perlu reimburse?
            </label>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setMode("view")}
              className="flex-1 py-2 text-xs font-semibold text-stone-600 dark:text-zinc-300 bg-stone-100 dark:bg-dark-elevated rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={isPending}
              className="flex-1 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 dark:bg-white dark:text-black rounded-xl cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isPending ? "Menyimpan…" : (<><Check className="w-3.5 h-3.5" /> Simpan</>)}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-surface px-3.5 py-3 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-dark-elevated flex items-center justify-center shrink-0">
              {Icon ? (
                <Icon className="w-4 h-4" style={{ color: catConfig?.color }} />
              ) : (
                <span className="w-2 h-2 rounded-full bg-stone-400" />
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-stone-900 dark:text-zinc-100 truncate">
                {tx.description}
              </h4>
              <p className="text-xs text-stone-500 dark:text-zinc-400 truncate mt-0.5">
                {tx.channel} • {tx.category?.name ?? "-"}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-sm font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-100">
              {formatCurrency(tx.amount)}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMode("edit")}
                className="text-stone-400 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-100 p-1 rounded-md cursor-pointer"
                aria-label="Edit"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMode("confirm-delete")}
                className="text-stone-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md cursor-pointer"
                aria-label="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
