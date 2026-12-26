import { createClient } from "./supabase/server";
import type { RefillItem, RefillPriority, RefillStatus } from "@/types/refill";

export { computeRefillStats } from "@/types/refill";

function normalizeItem(row: Record<string, unknown>): RefillItem {
  return {
    id: String(row.id),
    product_name: String(row.product_name ?? ""),
    status: (row.status as RefillStatus) || "Available (100%)",
    priority: (row.priority as RefillPriority) || "NEXT MONTH",
    estimation:
      row.estimation !== null && row.estimation !== undefined && row.estimation !== ""
        ? Number(row.estimation)
        : null,
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

export async function getRefillItems(): Promise<{
  items: RefillItem[];
  tableMissing: boolean;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("monthly_refills")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    const isMissingTable =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      (error.message ?? "").toLowerCase().includes("monthly_refills");

    if (isMissingTable) {
      return { items: [], tableMissing: true };
    }

    console.error("Error fetching monthly refills:", error);
    return { items: [], tableMissing: false };
  }

  return {
    items: (data ?? []).map((row) => normalizeItem(row as Record<string, unknown>)),
    tableMissing: false,
  };
}
