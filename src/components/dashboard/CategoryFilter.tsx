"use client";

import { useState } from "react";
import {
  ALL_CATEGORY_ICON,
  type CategoryConfig,
} from "@/lib/utils/constants";
import { playTapSound } from "@/lib/utils/tapSound";
import AnimatedCategoryIcon from "@/components/ui/AnimatedCategoryIcon";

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
  const [tap, setTap] = useState<{ key: string; n: number }>({ key: "", n: 0 });

  const handleTap = (key: string) => {
    playTapSound();
    setTap((t) => ({ key, n: t.n + 1 }));
    onFilterChange(key);
  };

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar w-full">
      <button
        type="button"
        onClick={() => handleTap("all")}
        className={`filter-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer border active:scale-95 ${
          activeFilter === "all"
            ? "active"
            : "bg-white dark:bg-dark-surface border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-white/20 hover:text-stone-900 dark:hover:text-zinc-100"
        }`}
      >
        <AnimatedCategoryIcon
          icon={ALL_CATEGORY_ICON}
          animation="pop"
          playKey={tap.key === "all" ? tap.n : 0}
        />
        <span>Semua</span>
      </button>
      {categories.map((cat) => {
        const key = cat.name.toLowerCase();
        const isActive = activeFilter === key;
        return (
          <button
            key={cat.name}
            type="button"
            onClick={() => handleTap(key)}
            className={`filter-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer border active:scale-95 ${
              isActive
                ? "active"
                : "bg-white dark:bg-dark-surface border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-white/20 hover:text-stone-900 dark:hover:text-zinc-100"
            }`}
          >
            <AnimatedCategoryIcon
              icon={cat.icon}
              animation={cat.animation}
              playKey={tap.key === key ? tap.n : 0}
              className={
                isActive ? cat.iconActive : `${cat.textLight} ${cat.textDark}`
              }
            />
            <span>{cat.name}</span>
          </button>
        );
      })}
    </div>
  );
}
