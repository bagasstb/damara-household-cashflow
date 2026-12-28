"use client";

import { useState } from "react";
import { Home, User, type LucideIcon } from "lucide-react";
import type { BudgetLimit } from "@/types";
import BudgetCard from "./BudgetCard";
import SyncLimitButton from "./SyncLimitButton";

interface BudgetLimitsProps {
  budgets: BudgetLimit[];
}

type SegmentKey = "bagas" | "dean" | "shared";

export default function BudgetLimits({ budgets }: BudgetLimitsProps) {
  const bagasBudgets = budgets
    .filter((b) => b.category_id.includes("bagas") || b.label.toLowerCase().includes("bagas"))
    .sort((a, b) => a.label.localeCompare(b.label));

  const deanBudgets = budgets
    .filter((b) => b.category_id.includes("dean") || b.label.toLowerCase().includes("dean"))
    .sort((a, b) => a.label.localeCompare(b.label));

  const sharedBudgets = budgets.filter(
    (b) =>
      !b.category_id.includes("bagas") &&
      !b.label.toLowerCase().includes("bagas") &&
      !b.category_id.includes("dean") &&
      !b.label.toLowerCase().includes("dean")
  );

  const allSegments: {
    key: SegmentKey;
    label: string;
    icon: LucideIcon;
    iconColor: string;
    accent: "blue" | "pink" | "emerald";
    items: BudgetLimit[];
  }[] = [
    { key: "bagas", label: "Bagas", icon: User, iconColor: "text-blue-500", accent: "blue", items: bagasBudgets },
    { key: "dean", label: "Dean", icon: User, iconColor: "text-pink-500", accent: "pink", items: deanBudgets },
    { key: "shared", label: "Shared", icon: Home, iconColor: "text-emerald-500", accent: "emerald", items: sharedBudgets },
  ];
  const segments = allSegments.filter((s) => s.items.length > 0);

  const [activeSegment, setActiveSegment] = useState<SegmentKey>(
    segments[0]?.key ?? "bagas"
  );

  if (budgets.length === 0) return null;

  const currentSegment =
    segments.find((s) => s.key === activeSegment) ?? segments[0];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base md:text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50">
          Budget Limits
        </h2>
        <SyncLimitButton />
      </div>

      {/* Mobile: Segmented Control */}
      <div className="md:hidden space-y-3">
        {segments.length > 1 && (
          <div className="bg-stone-200/60 dark:bg-dark-surface border border-stone-200/70 dark:border-white/[0.08] p-1 rounded-full flex">
            {segments.map((seg) => {
              const isActive = currentSegment?.key === seg.key;
              const SegIcon = seg.icon;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setActiveSegment(seg.key)}
                  className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-full transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    isActive
                      ? "bg-white dark:bg-dark-elevated text-stone-900 dark:text-zinc-50 shadow-sm"
                      : "text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200"
                  }`}
                >
                  <SegIcon
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 shrink-0 ${seg.iconColor}`}
                    strokeWidth={2}
                  />
                  {seg.label}
                </button>
              );
            })}
          </div>
        )}

        {currentSegment && (
          <div className={`grid gap-3 ${currentSegment.items.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
            {currentSegment.items.map((budget) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                accentColor={currentSegment.accent}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop: All groups displayed cleanly */}
      <div className="hidden md:grid grid-cols-2 gap-5">
        {bagasBudgets.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 flex items-center gap-2">
              <User aria-hidden="true" className="w-3.5 h-3.5 text-blue-500" strokeWidth={2} />
              Personal (Bagas)
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {bagasBudgets.map((budget) => (
                <BudgetCard key={budget.id} budget={budget} accentColor="blue" />
              ))}
            </div>
          </div>
        )}

        {deanBudgets.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 flex items-center gap-2">
              <User aria-hidden="true" className="w-3.5 h-3.5 text-pink-500" strokeWidth={2} />
              Personal (Dean)
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {deanBudgets.map((budget) => (
                <BudgetCard key={budget.id} budget={budget} accentColor="pink" />
              ))}
            </div>
          </div>
        )}

        {sharedBudgets.length > 0 && (
          <div className="space-y-2.5 md:col-span-2">
            <h3 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 flex items-center gap-2">
              <Home aria-hidden="true" className="w-3.5 h-3.5 text-emerald-500" strokeWidth={2} />
              Shared / Household
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {sharedBudgets.map((budget) => (
                <BudgetCard key={budget.id} budget={budget} accentColor="emerald" />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
