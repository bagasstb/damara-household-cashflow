export type RefillStatus = "Habis" | "Available (≦50%)" | "Available (100%)";
export type RefillPriority = "BUY" | "NEXT MONTH";

export const REFILL_STATUSES: RefillStatus[] = [
  "Habis",
  "Available (≦50%)",
  "Available (100%)",
];

export const REFILL_PRIORITIES: RefillPriority[] = ["BUY", "NEXT MONTH"];

export interface RefillItem {
  id: string;
  product_name: string;
  status: RefillStatus;
  priority: RefillPriority;
  estimation: number | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface RefillFormData {
  product_name: string;
  status: RefillStatus;
  priority: RefillPriority;
  estimation: number | null;
}

export interface RefillStats {
  buyTotal: number;
  buyCount: number;
  buyMissingEstCount: number;
  habisCount: number;
  lowCount: number;
  availableCount: number;
  totalCount: number;
}

export function computeRefillStats(items: RefillItem[]): RefillStats {
  let buyTotal = 0;
  let buyCount = 0;
  let buyMissingEstCount = 0;
  let habisCount = 0;
  let lowCount = 0;
  let availableCount = 0;

  for (const item of items) {
    if (item.priority === "BUY") {
      buyCount++;
      if (item.estimation && item.estimation > 0) {
        buyTotal += item.estimation;
      } else {
        buyMissingEstCount++;
      }
    }

    if (item.status === "Habis") {
      habisCount++;
    } else if (item.status === "Available (≦50%)") {
      lowCount++;
    } else {
      availableCount++;
    }
  }

  return {
    buyTotal,
    buyCount,
    buyMissingEstCount,
    habisCount,
    lowCount,
    availableCount,
    totalCount: items.length,
  };
}
