"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "./supabase/server";
import type { RefillFormData, RefillItem, RefillPriority, RefillStatus } from "@/types/refill";
import {
  syncRefillAppend,
  syncRefillDelete,
  syncRefillSetup,
  syncRefillUpdate,
} from "./refill-sheet-sync";

function mapItem(row: Record<string, unknown>): RefillItem {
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

export async function addRefillItem(data: RefillFormData): Promise<{
  item: RefillItem;
  sheetSynced: boolean;
}> {
  const supabase = await createClient();

  const productName = data.product_name.trim();
  if (!productName) {
    throw new Error("Nama produk wajib diisi.");
  }

  // Place new items at the end of existing sort order
  const { data: lastRow } = await supabase
    .from("monthly_refills")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (Number(lastRow?.[0]?.sort_order ?? 0) || 0) + 1;

  const { data: inserted, error } = await supabase
    .from("monthly_refills")
    .insert({
      product_name: productName,
      status: data.status,
      priority: data.priority,
      estimation: data.estimation && data.estimation > 0 ? data.estimation : null,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    console.error("Error adding refill item:", error);
    throw new Error("Gagal menambahkan produk.");
  }

  const item = mapItem(inserted as Record<string, unknown>);
  const syncRes = await syncRefillAppend(item);

  revalidatePath("/refill");
  return { item, sheetSynced: syncRes.ok };
}

export async function updateRefillItem(
  id: string,
  patch: Partial<RefillFormData>
): Promise<{ item: RefillItem; sheetSynced: boolean }> {
  const supabase = await createClient();

  const { data: prev } = await supabase
    .from("monthly_refills")
    .select("product_name")
    .eq("id", id)
    .single();

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (patch.product_name !== undefined) {
    const trimmed = patch.product_name.trim();
    if (!trimmed) throw new Error("Nama produk tidak boleh kosong.");
    updatePayload.product_name = trimmed;
  }
  if (patch.status !== undefined) updatePayload.status = patch.status;
  if (patch.priority !== undefined) updatePayload.priority = patch.priority;
  if (patch.estimation !== undefined) {
    updatePayload.estimation =
      patch.estimation && patch.estimation > 0 ? patch.estimation : null;
  }

  const { data: updated, error } = await supabase
    .from("monthly_refills")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    console.error("Error updating refill item:", error);
    throw new Error("Gagal memperbarui produk.");
  }

  const item = mapItem(updated as Record<string, unknown>);
  const syncRes = await syncRefillUpdate(item, prev?.product_name);

  revalidatePath("/refill");
  return { item, sheetSynced: syncRes.ok };
}

export async function markRefillBought(id: string) {
  return updateRefillItem(id, {
    status: "Available (100%)",
    priority: "NEXT MONTH",
  });
}

export async function deleteRefillItem(id: string): Promise<{ sheetSynced: boolean }> {
  const supabase = await createClient();

  const { data: deleted, error } = await supabase
    .from("monthly_refills")
    .delete()
    .eq("id", id)
    .select("id, product_name")
    .single();

  if (error) {
    console.error("Error deleting refill item:", error);
    throw new Error("Gagal menghapus produk.");
  }

  const syncRes = await syncRefillDelete(id, deleted?.product_name);
  revalidatePath("/refill");
  return { sheetSynced: syncRes.ok };
}

export async function pushAllRefillsToSheet(): Promise<{
  ok: boolean;
  count: number;
  error?: string;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monthly_refills")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return { ok: false, count: 0, error: error.message };
  }

  const items = (data ?? []).map((row) => mapItem(row as Record<string, unknown>));
  const res = await syncRefillSetup(items);

  return { ok: res.ok, count: items.length, error: res.error };
}
