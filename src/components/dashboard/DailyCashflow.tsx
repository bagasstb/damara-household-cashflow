"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATEGORIES } from "@/lib/utils/constants";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import type { Transaction } from "@/types";
import CategoryFilter from "./CategoryFilter";
import TransactionTable from "./TransactionTable";
import TransactionCard from "./TransactionCard";

const PREVIEW_LIMIT = 8;

interface DailyCashflowProps {
  transactions: Transaction[];
  cycleId?: string;
}

export default function DailyCashflow({ transactions, cycleId }: DailyCashflowProps) {
  const [activeFilter, setActiveFilter] = useState("all");

  const filteredTransactions = transactions.filter((t) => {
    if (activeFilter === "all") return true;
    return t.category?.name.toLowerCase() === activeFilter;
  });

  const previewTransactions = filteredTransactions.slice(0, PREVIEW_LIMIT);
  const filteredTotal = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
  const hasMore = filteredTransactions.length > PREVIEW_LIMIT;
  const seeAllHref = cycleId ? `/cashflow?cycle=${cycleId}` : "/cashflow";

  return (
    <section id="daily-cashflow-section" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base md:text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50">
          Daily Cashflow
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 transition-colors"
        >
          <span>Lihat semua</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <CategoryFilter
        categories={CATEGORIES}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
      />

      {/* Desktop Ledger Table */}
      <TransactionTable transactions={previewTransactions} />

      {/* Mobile Grouped Cards */}
      <div className="md:hidden space-y-2.5">
        {previewTransactions.length === 0 ? (
          <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-6 text-center text-sm text-stone-500 dark:text-zinc-400">
            Belum ada transaksi untuk filter ini.
          </div>
        ) : (
          <>
            <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-xl px-4 py-3 flex items-center justify-between text-xs">
              <span className="font-medium text-stone-500 dark:text-zinc-400">
                {filteredTransactions.length} transaksi
              </span>
              <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-100">
                Total: Rp {formatCurrency(filteredTotal)}
              </span>
            </div>
            {previewTransactions.map((tx, index) => {
              const formattedDate = tx.date.split("T")[0];
              const prevDate = index > 0 ? previewTransactions[index - 1].date.split("T")[0] : null;
              const showDate = formattedDate !== prevDate;
              return <TransactionCard key={tx.id} transaction={tx} showDate={showDate} />;
            })}
          </>
        )}
      </div>

      {hasMore && (
        <Link
          href={seeAllHref}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-stone-300 dark:border-white/15 text-stone-600 dark:text-zinc-400 hover:border-stone-500 hover:text-stone-900 dark:hover:border-white/30 dark:hover:text-zinc-100 transition-colors text-xs font-semibold group"
        >
          <span>Lihat semua ({filteredTransactions.length} transaksi)</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </section>
  );
}
