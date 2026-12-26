"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "./supabase/server";
import type { RefillItem, RefillPriority, RefillStatus } from "@/types/refill";

const REFILL_SPREADSHEET_ID = "1a1QSLARqopFNV7AGWic06KPfluPgeO2LhhJbM8V2bnc";

function getRefillGid(): string {
  return process.env.GOOGLE_SHEET_REFILL_GID?.trim() || "142541508";
}

function getRefillWebhookUrl(): string | undefined {
  return (
    process.env.GOOGLE_SHEET_2027_WEBHOOK_URL?.trim() ||
    process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim()
  );
}

function formatRefillRow(item: RefillItem): (string | number)[] {
  return [
    item.id,
    item.product_name,
    item.status,
    item.priority,
    item.estimation && item.estimation > 0 ? item.estimation : "",
  ];
}

async function postToRefillWebhook(
  payload: Record<string, unknown>
): Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }> {
  const webhookUrl = getRefillWebhookUrl();
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET?.trim();

  if (!webhookUrl || !secret) {
    return { ok: false, error: "Webhook Google Sheet belum dikonfigurasi." };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, gid: getRefillGid(), ...payload }),
      cache: "no-store",
    });

    if (!res.ok) {
      const msg = `HTTP ${res.status} dari Apps Script`;
      console.error(`[refill-sheet-sync] ${msg}`);
      return { ok: false, error: msg };
    }

    const result = (await res.json()) as Record<string, unknown>;
    if (!result?.ok) {
      const msg = String(result?.error || "Unknown Apps Script error");
      console.error("[refill-sheet-sync] Apps Script error:", msg);
      return { ok: false, error: msg };
    }

    return { ok: true, data: result };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[refill-sheet-sync] Failed to sync:", msg);
    return { ok: false, error: msg };
  }
}

export async function syncRefillSetup(items: RefillItem[]) {
  return postToRefillWebhook({
    action: "refill_setup",
    rows: items.map(formatRefillRow),
  });
}

export async function syncRefillAppend(item: RefillItem) {
  return postToRefillWebhook({
    action: "refill_append",
    row: formatRefillRow(item),
  });
}

export async function syncRefillUpdate(item: RefillItem, fallbackName?: string) {
  return postToRefillWebhook({
    action: "refill_update",
    refillId: item.id,
    fallbackName: fallbackName ?? item.product_name,
    row: formatRefillRow(item),
  });
}

export async function syncRefillDelete(refillId: string, fallbackName?: string) {
  return postToRefillWebhook({
    action: "refill_delete",
    refillId,
    fallbackName,
  });
}

// ===== CSV Import (Sheet → Supabase) =====

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols: string[] = [];
    let inQuote = false;
    let cur = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuote = !inQuote;
        }
      } else if (ch === "," && !inQuote) {
        cols.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    rows.push(cols);
  }
  return rows;
}

function normalizeStatus(raw: string): RefillStatus {
  const lower = raw.toLowerCase().trim();
  if (lower.includes("habis")) return "Habis";
  if (lower.includes("50")) return "Available (≦50%)";
  return "Available (100%)";
}

function normalizePriority(raw: string): RefillPriority {
  const lower = raw.toLowerCase().trim();
  if (lower === "buy") return "BUY";
  return "NEXT MONTH";
}

function parseEstimation(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  const num = parseInt(digits, 10);
  return num > 0 ? num : null;
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());
}

export async function importRefillsFromSheet(): Promise<{
  imported: number;
  updated: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let imported = 0;
  let updated = 0;

  try {
    const gid = getRefillGid();
    let rows: string[][] | null = null;

    // 1. Primary: authenticated read via Apps Script (works when sheet is Restricted)
    const webhookRes = await postToRefillWebhook({ action: "read_sheet" });
    if (webhookRes.ok && Array.isArray(webhookRes.data?.rows)) {
      rows = (webhookRes.data.rows as unknown[][]).map((r) =>
        r.map((cell) => (cell === null || cell === undefined ? "" : String(cell)))
      );
    } else if (
      webhookRes.error === "Unknown action" ||
      webhookRes.error === "Webhook Google Sheet belum dikonfigurasi."
    ) {
      // Transitional fallback only before Apps Script is updated with read_sheet
      const url = `https://docs.google.com/spreadsheets/d/${REFILL_SPREADSHEET_ID}/export?format=csv&gid=${gid}`;
      const res = await fetch(url, { cache: "no-store", redirect: "follow" });
      if (!res.ok) {
        return { imported: 0, updated: 0, errors: [`Gagal fetch sheet (HTTP ${res.status})`] };
      }
      rows = parseCSV(await res.text());
    } else {
      return {
        imported: 0,
        updated: 0,
        errors: [webhookRes.error || "Gagal membaca sheet via Apps Script."],
      };
    }

    // Dynamically locate header row containing "product name"
    let headerRowIdx = -1;
    let nameIdx = -1;
    let idIdx = -1;

    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const idx = rows[i].findIndex((c) => {
        const lower = c.trim().toLowerCase();
        return lower === "product name" || lower.includes("product name");
      });
      if (idx !== -1) {
        headerRowIdx = i;
        nameIdx = idx;
        if (idx > 0 && rows[i][idx - 1].trim().toLowerCase() === "refill_id") {
          idIdx = idx - 1;
        }
        break;
      }
    }

    if (headerRowIdx === -1 || nameIdx === -1) {
      return {
        imported: 0,
        updated: 0,
        errors: ['Header "Product Name" tidak ditemukan di sheet Montly Refill.'],
      };
    }

    const statusIdx = nameIdx + 1;
    const priorityIdx = nameIdx + 2;
    const estIdx = nameIdx + 3;

    const supabase = await createClient();
    const { data: existingRows, error: fetchError } = await supabase
      .from("monthly_refills")
      .select("id, product_name, status, priority, estimation, sort_order");

    if (fetchError) {
      return { imported: 0, updated: 0, errors: [fetchError.message] };
    }

    const byId = new Map<string, (typeof existingRows)[number]>();
    const byName = new Map<string, (typeof existingRows)[number]>();
    let maxSortOrder = 0;

    for (const r of existingRows ?? []) {
      byId.set(r.id, r);
      byName.set(r.product_name.trim().toLowerCase(), r);
      if (Number(r.sort_order ?? 0) > maxSortOrder) {
        maxSortOrder = Number(r.sort_order ?? 0);
      }
    }

    const dataRows = rows.slice(headerRowIdx + 1);
    for (const cols of dataRows) {
      const rawId = idIdx >= 0 ? (cols[idIdx] ?? "").trim() : "";
      const productName = (cols[nameIdx] ?? "").trim();
      if (!productName) continue;

      const status = normalizeStatus(cols[statusIdx] ?? "");
      const priority = normalizePriority(cols[priorityIdx] ?? "");
      const estimation = parseEstimation(cols[estIdx] ?? "");

      const match =
        (rawId && isUuid(rawId) ? byId.get(rawId) : undefined) ||
        byName.get(productName.toLowerCase());

      if (match) {
        const existingEst =
          match.estimation !== null && match.estimation !== undefined
            ? Number(match.estimation)
            : null;
        const changed =
          match.product_name !== productName ||
          match.status !== status ||
          match.priority !== priority ||
          existingEst !== estimation;

        if (changed) {
          const { error: updErr } = await supabase
            .from("monthly_refills")
            .update({
              product_name: productName,
              status,
              priority,
              estimation,
              updated_at: new Date().toISOString(),
            })
            .eq("id", match.id);

          if (updErr) {
            errors.push(`[${productName}] ${updErr.message}`);
          } else {
            updated++;
          }
        }
      } else {
        maxSortOrder++;
        const { data: inserted, error: insErr } = await supabase
          .from("monthly_refills")
          .insert({
            product_name: productName,
            status,
            priority,
            estimation,
            sort_order: maxSortOrder,
          })
          .select("id, product_name, status, priority, estimation, sort_order")
          .single();

        if (insErr) {
          errors.push(`[${productName}] ${insErr.message}`);
        } else if (inserted) {
          byId.set(inserted.id, inserted);
          byName.set(inserted.product_name.trim().toLowerCase(), inserted);
          imported++;
        }
      }
    }

    revalidatePath("/refill");
    return { imported, updated, errors };
  } catch (err) {
    return {
      imported,
      updated,
      errors: [err instanceof Error ? err.message : String(err)],
    };
  }
}
