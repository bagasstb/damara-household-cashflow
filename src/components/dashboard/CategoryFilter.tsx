"use client";

import type { CategoryConfig } from "@/lib/utils/constants";

interface CategoryFilterProps {
  categories: CategoryConfig[];
  activeFilter: string;
  onFilterChange: (category: string) => void;
}

export default function CategoryFilter({
  categories,
  activeFilter,
  onFilterChange,
}: CategoryFilterProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar w-full">
      <button
        type="button"
        onClick={() => onFilterChange("all")}
        className={`filter-btn px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer border ${
          activeFilter === "all"
            ? "active"
            : "bg-white dark:bg-dark-surface border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-white/20 hover:text-stone-900 dark:hover:text-zinc-100"
        }`}
      >
        Semua
      </button>
      {categories.map((cat) => (
        <button
          key={cat.name}
          type="button"
          onClick={() => onFilterChange(cat.name.toLowerCase())}
          className={`filter-btn px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer border ${
            activeFilter === cat.name.toLowerCase()
              ? "active"
              : "bg-white dark:bg-dark-surface border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-white/20 hover:text-stone-900 dark:hover:text-zinc-100"
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
