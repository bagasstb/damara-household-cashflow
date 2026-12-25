"use client";

import type { CategorySpending } from "@/types";
import DonutChart from "./DonutChart";
import TopCategory from "./TopCategory";
import TrendInsights from "./TrendInsights";
import CategoryTrendGrid from "./CategoryTrendGrid";

interface CategoryAnalyticsProps {
  spending: CategorySpending[];
  cycleName?: string;
}

export default function CategoryAnalytics({ spending, cycleName }: CategoryAnalyticsProps) {
  const topCategory =
    spending.length > 0
      ? spending.reduce(
          (max, cat) => (cat.total_spent > max.total_spent ? cat : max),
          spending[0]
        )
      : null;

  return (
    <section id="analytics-section" className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base md:text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50">
          Category Analytics
        </h2>
        {cycleName && (
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
            {cycleName}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DonutChart spending={spending} cycleName={cycleName} />

        <div className="space-y-4">
          <TopCategory category={topCategory} />
          <TrendInsights />
        </div>
      </div>

      <CategoryTrendGrid spending={spending} />
    </section>
  );
}
