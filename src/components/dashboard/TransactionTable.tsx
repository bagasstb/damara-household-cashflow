"use client";

import { Fragment, useState, useTransition, useCallback } from "react";
import type { Transaction } from "@/types";
import { formatDate, formatDateFull, formatCurrency } from "@/lib/utils/formatCurrency";
import { getCategoryConfig, CATEGORIES, CHANNELS } from "@/lib/utils/constants";
import { deleteTransaction, updateTransaction } from "@/lib/actions";
import { Trash2, Pencil } from "lucide-react";
import { Toast, type ToastType } from "@/components/ui/Toast";

interface TransactionTableProps {
  transactions: Transaction[];
}

interface ToastState {
  message: string;
  type: ToastType;
}

export default function TransactionTable({ transactions }: TransactionTableProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastState | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];
  const [editForm, setEditForm] = useState({
    description: "",
    amount: "",
    category: "",
    channel: "",
    cost_type: "",
    date: todayStr,
    is_reimbursable: false,
  });

  const showToast = useCallback((message: string, type: ToastType) => {
    setToast({ message, type });
  }, []);

  const startEdit = (tx: Transaction) => {
    setConfirmId(null);
    setEditId(tx.id);
    setEditForm({
      description: tx.description,
      amount: String(tx.amount),
      category: tx.category?.name ?? "",
      channel: tx.channel,
      cost_type: tx.cost_type,
      date: tx.date.split("T")[0],
      is_reimbursable: tx.is_reimbursable || false,
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteTransaction(id);
      setConfirmId(null);
      showToast("Transaksi dihapus", "delete");
    });
  };

  const handleSave = () => {
    if (!editId) return;
    startTransition(async () => {
      await updateTransaction(editId, {
        description: editForm.description,
        amount: Number(editForm.amount),
        category: editForm.category,
        channel: editForm.channel,
        cost_type: editForm.cost_type,
        is_reimbursable: editForm.is_reimbursable,
        date: editForm.date,
      });
      setEditId(null);
      showToast("Transaksi diperbarui", "success");
    });
  };

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}

      <div className="hidden md:block bg-white dark:bg-dark-surface rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none overflow-hidden">
        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-stone-500 dark:text-zinc-400">
            Belum ada transaksi untuk filter ini.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50/90 dark:bg-dark-elevated/60 text-stone-500 dark:text-zinc-400 text-xs font-medium border-b border-stone-200/70 dark:border-white/[0.08]">
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Keterangan</th>
                <th className="px-5 py-3">Channel</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-right">Nominal</th>
                <th className="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/[0.05]">
              {transactions.map((tx, index) => {
                const catConfig = getCategoryConfig(tx.category?.name ?? "");
                const formattedDate = formatDate(tx.date);
                const prevFormattedDate = index > 0 ? formatDate(transactions[index - 1].date) : null;
                const showDate = formattedDate !== prevFormattedDate;
                const isConfirming = confirmId === tx.id;
                const isEditing = editId === tx.id;

                return (
                  <Fragment key={tx.id}>
                    <tr
                      className={`group transition-colors ${
                        isConfirming
                          ? "bg-rose-50 dark:bg-rose-500/10"
                          : isEditing
                          ? "bg-stone-50 dark:bg-dark-elevated/50"
                          : "hover:bg-stone-50/70 dark:hover:bg-white/[0.02]"
                      }`}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap align-top">
                        {showDate && (
                          <span className="text-xs font-mono text-stone-500 dark:text-zinc-400">
                            {formattedDate}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                          {tx.description}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-zinc-400 capitalize mt-0.5">
                          {tx.cost_type}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-stone-100 dark:bg-dark-elevated text-stone-700 dark:text-zinc-300 border border-stone-200/70 dark:border-white/[0.06]">
                          {tx.channel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-zinc-300">
                          {catConfig && (
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: catConfig.color }}
                            />
                          )}
                          {tx.category?.name}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-sm font-semibold text-stone-900 dark:text-zinc-100 whitespace-nowrap">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="pr-4 py-3.5 text-right">
                        {isConfirming ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setConfirmId(null)}
                              className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 px-2 py-1 rounded cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              onClick={() => handleDelete(tx.id)}
                              disabled={isPending}
                              className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1 rounded-lg cursor-pointer disabled:opacity-60"
                            >
                              {isPending ? "…" : "Hapus"}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => startEdit(tx)}
                              className="text-stone-400 hover:text-stone-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-dark-elevated transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => { setEditId(null); setConfirmId(tx.id); }}
                              className="text-stone-400 hover:text-rose-600 dark:text-zinc-500 dark:hover:text-rose-400 cursor-pointer p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>

                    {isEditing && (
                      <tr className="bg-stone-50/90 dark:bg-dark-elevated/40 border-b border-stone-200/70 dark:border-white/[0.08]">
                        <td colSpan={6} className="px-5 py-4">
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                            <div className="space-y-1 relative">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Date</label>
                              <div className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 flex items-center text-sm font-medium text-stone-900 dark:text-zinc-100 cursor-pointer">
                                {formatDateFull(editForm.date)}
                              </div>
                              <input
                                id={`date-edit-table-${tx.id}`}
                                type="date"
                                value={editForm.date}
                                max={todayStr}
                                onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                                onClick={(e) => (e.target as HTMLInputElement).showPicker()}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer pointer-events-auto z-10 pt-5"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Amount</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={editForm.amount ? formatCurrency(Number(editForm.amount)) : ""}
                                onChange={(e) => {
                                  const rawValue = e.target.value.replace(/\D/g, "");
                                  setEditForm((f) => ({ ...f, amount: rawValue }));
                                }}
                                className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-mono font-semibold text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Description</label>
                              <input
                                type="text"
                                value={editForm.description}
                                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                                className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-medium text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Category</label>
                              <select
                                value={editForm.category}
                                onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                                className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-medium text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30 cursor-pointer"
                              >
                                {CATEGORIES.map((c) => (
                                  <option key={c.name} value={c.name}>{c.name}</option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Channel</label>
                              <select
                                value={editForm.channel}
                                onChange={(e) => setEditForm((f) => ({ ...f, channel: e.target.value }))}
                                className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-medium text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30 cursor-pointer"
                              >
                                {CHANNELS.map((c) => (
                                  <option key={c} value={c}>{c}</option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-stone-500 dark:text-zinc-400">Cost Category</label>
                              <select
                                value={editForm.cost_type}
                                onChange={(e) => setEditForm((f) => ({ ...f, cost_type: e.target.value }))}
                                className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200 dark:border-white/10 rounded-xl px-3 text-sm font-medium text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-500 dark:focus:border-white/30 cursor-pointer"
                              >
                                <option value="fixed cost">Fixed Cost</option>
                                <option value="expense cost">Expense Cost</option>
                                <option value="urgent cost">Urgent Cost</option>
                                <option value="household maintenance">Household Maintenance</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-2.5 pl-1 h-10">
                              <input
                                type="checkbox"
                                id={`reimburse-${tx.id}`}
                                checked={editForm.is_reimbursable}
                                onChange={(e) => setEditForm((f) => ({ ...f, is_reimbursable: e.target.checked }))}
                                className="w-4 h-4 rounded border-stone-300 accent-stone-900 dark:accent-white cursor-pointer"
                              />
                              <label
                                htmlFor={`reimburse-${tx.id}`}
                                className="text-xs font-medium text-stone-600 dark:text-zinc-300 cursor-pointer select-none"
                              >
                                Reimburse?
                              </label>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={() => setEditId(null)}
                              className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 px-3.5 py-2 rounded-xl cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              onClick={handleSave}
                              disabled={isPending}
                              className="text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-zinc-200 dark:text-black px-5 py-2 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {isPending ? "Menyimpan…" : "Simpan"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
        {transactions.length > 0 && (
          <div className="px-5 py-3.5 border-t border-stone-100 dark:border-white/[0.06] flex items-center justify-between text-xs">
            <span className="font-medium text-stone-500 dark:text-zinc-400">
              {transactions.length} transaksi ditampilkan
            </span>
            <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-100">
              Total: Rp {formatCurrency(transactions.reduce((sum, t) => sum + t.amount, 0))}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
