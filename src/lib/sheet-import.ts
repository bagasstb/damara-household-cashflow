"use server";

import { createClient } from "@supabase/supabase-js";

const SHEET_ID_2026 = "1LXCb3PtJOds7wZK9gM5r56MpljuZ6Gnkbm5ESNGKnhA";
const SHEET_ID_2027 = "1a1QSLARqopFNV7AGWic06KPfluPgeO2LhhJbM8V2bnc";

function getSpreadsheetConfigForCycle(endDate: string): {
  spreadsheetId: string;
  isVerticalLayout: boolean;
} {
  const is2027OrLater = Boolean(endDate && endDate >= "2027-01-01");
  return {
    spreadsheetId: is2027OrLater ? SHEET_ID_2027 : SHEET_ID_2026,
    isVerticalLayout: is2027OrLater,
  };
}

// Helper to create a supabase client (uses server-side env vars)
function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Sheet tab GID → cycle mapping (fallback / legacy)
export interface SheetConfig {
  name: string;
  gid: string;
  cycleId: string;
  startDate: string;
  endDate: string;
  spreadsheetId?: string;
  isVerticalLayout?: boolean;
}

const SHEETS: SheetConfig[] = [
  {
    name: "Januari",
    gid: "785117583",
    cycleId: "adf25554-3000-45d2-b4c7-32af8ac7d4d1",
    startDate: "2025-12-25",
    endDate: "2026-01-24",
  },
  {
    name: "Februari",
    gid: "1940177080",
    cycleId: "c53e05a8-27b2-4d56-a070-664dc2d88701",
    startDate: "2026-01-25",
    endDate: "2026-02-24",
  },
  {
    name: "Maret",
    gid: "2121841467",
    cycleId: "23bbf648-9c4c-4c6e-821f-cd9f5eac5d21",
    startDate: "2026-02-25",
    endDate: "2026-03-24",
  },
  {
    name: "April",
    gid: "580115797",
    cycleId: "cbe90e1c-a803-4693-be84-e1d7cee2948f",
    startDate: "2026-03-25",
    endDate: "2026-04-24",
  },
  {
    name: "Mei",
    gid: "1745037782",
    cycleId: "ba4003dc-79ec-4e44-8978-3fade9551ed2",
    startDate: "2026-04-25",
    endDate: "2026-05-24",
  },
  {
    name: "Juni",
    gid: "1084811949",
    cycleId: "d55ad3d8-d395-432b-b265-d622fd5bbd2b",
    startDate: "2026-05-25",
    endDate: "2026-06-24",
  },
  {
    name: "Juli",
    gid: "1132619206",
    cycleId: "5ca99fd1-2c26-454f-99de-5aea19d5c756",
    startDate: "2026-06-25",
    endDate: "2026-07-24",
  },
];

export async function getSheetsList(): Promise<SheetConfig[]> {
  const supabase = getSupabase();
  const { data: dbCycles } = await supabase
    .from("cycles")
    .select("id, name, gid, start_date, end_date");

  const map = new Map<string, SheetConfig>();
  // 1. Seed with static sheets
  for (const s of SHEETS) {
    const cfg = getSpreadsheetConfigForCycle(s.endDate);
    map.set(s.cycleId, { ...s, ...cfg });
  }
  // 2. Add or override from database if cycle has gid
  if (dbCycles) {
    for (const c of dbCycles) {
      if (c.gid) {
        const cfg = getSpreadsheetConfigForCycle(c.end_date);
        map.set(c.id, {
          name: c.name,
          gid: c.gid,
          cycleId: c.id,
          startDate: c.start_date,
          endDate: c.end_date,
          ...cfg,
        });
      }
    }
  }
  return Array.from(map.values());
}

// Allowed cost_type values — must match the DB CHECK constraint
const ALLOWED_COST_TYPES = new Set([
  "fixed",
  "variable",
  "fixed cost",
  "expense cost",
  "urgent cost",
  "gift (family)",
  "gift (others)",
  "tabungan rumah",
  "tabungan anak",
  "tabungan couple",
  "tabungan",
  "household maintenance",
  "bonus bagas",
]);


function normalizeChannel(raw: string): string {
  const map: Record<string, string> = {
    "e-money": "e-money",
    emoney: "e-money",
    gopay: "Gopay",
    bca: "BCA",
    jenius: "Jenius",
    mandiri: "Mandiri",
    cash: "Cash",
    ocbc: "OCBC",
    dana: "Dana",
    ovo: "OVO",
  };
  return map[raw.toLowerCase().trim()] ?? raw.trim();
}

// Parse amount: "1,234,567" → 1234567
function parseAmount(raw: string): number {
  return parseInt(raw.replace(/[^\d]/g, ""), 10) || 0;
}

// Parse signed amount from a sheet cell — preserves negative sign.
// e.g. "-104,000" → -104000, "1,234,567" → 1234567
function parseSignedAmount(raw: string): number {
  const trimmed = raw.trim().replace(/"/g, "");
  const isNegative = trimmed.startsWith("-");
  const digits = parseInt(trimmed.replace(/[^\d]/g, ""), 10) || 0;
  return isNegative ? -digits : digits;
}

// Parse date: "1/23/2026" → "2026-01-23"
function parseDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parts = trimmed.split("/");
  if (parts.length !== 3) return null;
  const [m, d, y] = parts;
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function getWebhookUrlForCycle(isVerticalLayout?: boolean): string | undefined {
  const defaultWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  const webhook2027 = process.env.GOOGLE_SHEET_2027_WEBHOOK_URL?.trim() || defaultWebhook;
  return isVerticalLayout ? webhook2027 : defaultWebhook;
}

async function postSheetRead(
  webhookUrl: string | undefined,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }> {
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET?.trim();
  if (!webhookUrl || !secret) {
    return { ok: false, error: "WEBHOOK_NOT_CONFIGURED" };
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, ...payload }),
    cache: "no-store",
  });

  if (!res.ok) {
    return { ok: false, error: `HTTP ${res.status} from Apps Script` };
  }

  const result = (await res.json()) as Record<string, unknown>;
  if (!result?.ok) {
    return { ok: false, error: String(result?.error || "Unknown Apps Script error") };
  }

  return { ok: true, data: result };
}

// Fetch and parse a single sheet's rows (authenticated Apps Script first, transitional CSV fallback)
async function fetchSheetRows(
  spreadsheetId: string,
  gid: string,
  isVerticalLayout?: boolean
): Promise<string[][]> {
  const webhookUrl = getWebhookUrlForCycle(isVerticalLayout);
  const webhookRes = await postSheetRead(webhookUrl, { action: "read_sheet", gid });

  if (webhookRes.ok && Array.isArray(webhookRes.data?.rows)) {
    return (webhookRes.data.rows as unknown[][]).map((r) =>
      r.map((cell) => (cell === null || cell === undefined ? "" : String(cell)))
    );
  }

  // Transitional fallback only before Apps Script adds read_sheet
  if (
    webhookRes.error === "Unknown action" ||
    webhookRes.error === "WEBHOOK_NOT_CONFIGURED"
  ) {
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to fetch sheet gid=${gid}: ${res.status}`);
    const text = await res.text();
    return parseCSV(text);
  }

  throw new Error(`Failed to read sheet gid=${gid}: ${webhookRes.error}`);
}

// Minimal CSV parser (handles quoted fields)
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.split("\n");
  for (const line of lines) {
    const cols: string[] = [];
    let inQuote = false;
    let cur = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuote = !inQuote;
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

export interface ImportResult {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
  sheetResults: { sheet: string; imported: number; updated: number; skipped: number }[];
}

export async function importFromGoogleSheet(): Promise<ImportResult> {
  const supabase = getSupabase();

  // Get all categories for mapping
  const { data: categories } = await supabase.from("categories").select("id, name");
  const categoryMap: Record<string, string> = {};
  for (const cat of categories ?? []) {
    categoryMap[cat.name.toLowerCase().trim()] = cat.id;
  }

  const result: ImportResult = {
    imported: 0,
    updated: 0,
    skipped: 0,
    errors: [],
    sheetResults: [],
  };

  const activeSheets = await getSheetsList();

  for (const sheet of activeSheets) {
    let sheetImported = 0;
    let sheetUpdated = 0;
    let sheetSkipped = 0;

    try {
      // Fetch existing transactions for this cycle — include all fields for update detection
      const { data: existing } = await supabase
        .from("transactions")
        .select("id, date, description, amount, category_id, is_reimbursable, is_transferred")
        .eq("cycle_id", sheet.cycleId);

      // Map: dedupKey → { id, category_id, amount, is_reimbursable, is_transferred }
      const existingMap = new Map<string, { id: string; category_id: string; amount: number; is_reimbursable: boolean; is_transferred: boolean }>(
        (existing ?? []).map((t) => [
          `${t.date.split("T")[0]}|${t.description.trim().toLowerCase()}`,
          { id: t.id, category_id: t.category_id, amount: t.amount, is_reimbursable: t.is_reimbursable, is_transferred: t.is_transferred },
        ])
      );

      // Fetch and parse sheet rows
      const spreadsheetId = sheet.spreadsheetId || SHEET_ID_2026;
      const rows = await fetchSheetRows(spreadsheetId, sheet.gid, sheet.isVerticalLayout);

      // Detect "Keterangan" column index dynamically (handles hidden/empty Col A trimming by gviz)
      let descIdx = 2;
      for (const r of rows.slice(0, 15)) {
        const idx = r.findIndex((c) => c.trim().toLowerCase() === "keterangan");
        if (idx >= 1) {
          descIdx = idx;
          break;
        }
      }
      const dateIdx = descIdx - 1;
      const channelIdx = descIdx + 1;
      const categoryIdx = descIdx + 2;
      const costTypeIdx = descIdx + 3;
      const amountIdx = descIdx + 4;
      const reimburseIdx = descIdx + 5;

      let currentDate: string | null = null;
      const toInsert: object[] = [];
      const toUpdate: { id: string; category_id?: string; amount?: number; is_reimbursable?: boolean; is_transferred?: boolean }[] = [];

      for (const cols of rows) {
        const rawDate = cols[dateIdx]?.trim() ?? "";
        const description = cols[descIdx]?.trim() ?? "";
        const channelRaw = cols[channelIdx]?.trim() ?? "";
        const categoryRaw = cols[categoryIdx]?.trim() ?? "";
        const costTypeRaw = cols[costTypeIdx]?.trim() ?? "";
        const amountRaw = cols[amountIdx]?.trim() ?? "";
        const reimburseRaw = cols[reimburseIdx]?.trim() ?? "";

        // Update running date
        if (rawDate && rawDate !== "") {
          const parsed = parseDate(rawDate);
          if (parsed) currentDate = parsed;
        }

        // Skip rows without description or amount
        if (!description || !amountRaw || !currentDate) continue;

        const amount = parseAmount(amountRaw);
        if (amount <= 0) continue;

        // Skip if date is outside this cycle's range
        if (currentDate < sheet.startDate || currentDate > sheet.endDate) continue;

        // Map category
        const categoryId = categoryMap[categoryRaw.toLowerCase().trim()];
        if (!categoryId) {
          result.errors.push(`[${sheet.name}] Unknown category: "${categoryRaw}" (${description})`);
          sheetSkipped++;
          continue;
        }

        // Recognized reimbursable markers in column H
        // "Transfered"/"Transferred" = already settled, rest = pending reimbursable
        const reimburseVal = reimburseRaw.toLowerCase();
        const isReimbursable = ["y", "yes", "v", "reimburse", "reimbursable"].includes(reimburseVal)
          || reimburseVal.startsWith("transfer");
        const isTransferred = reimburseVal.startsWith("transfer");

        const dedupKey = `${currentDate}|${description.toLowerCase()}`;
        const existingTx = existingMap.get(dedupKey);

        if (existingTx) {
          // Transaction already exists — check if anything changed
          const categoryChanged = existingTx.category_id !== categoryId;
          const amountChanged = existingTx.amount !== amount;
          const reimbursableChanged = existingTx.is_reimbursable !== isReimbursable;
          const transferredChanged = existingTx.is_transferred !== isTransferred;

          if (categoryChanged || amountChanged || reimbursableChanged || transferredChanged) {
            const updatePayload: { id: string; category_id?: string; amount?: number; is_reimbursable?: boolean; is_transferred?: boolean } = { id: existingTx.id };
            if (categoryChanged) updatePayload.category_id = categoryId;
            if (amountChanged) updatePayload.amount = amount;
            if (reimbursableChanged) updatePayload.is_reimbursable = isReimbursable;
            if (transferredChanged) updatePayload.is_transferred = isTransferred;
            toUpdate.push(updatePayload);
            existingMap.set(dedupKey, { ...existingTx, category_id: categoryId, amount, is_reimbursable: isReimbursable, is_transferred: isTransferred });
          } else {
            sheetSkipped++;
          }
          continue;
        }
        const channel = normalizeChannel(channelRaw);
        const costType = costTypeRaw.toLowerCase().trim();

        // Validate cost_type against DB CHECK constraint
        if (!ALLOWED_COST_TYPES.has(costType)) {
          result.errors.push(`[${sheet.name}] Unknown cost_type: "${costTypeRaw}" (${description}) — skipped. Add it to the DB constraint to import.`);
          sheetSkipped++;
          continue;
        }

        toInsert.push({
          cycle_id: sheet.cycleId,
          category_id: categoryId,
          date: currentDate,
          description,
          amount,
          channel,
          cost_type: costType,
          is_reimbursable: isReimbursable,
          is_transferred: isTransferred,
        });

        // Add to map to prevent re-insert within same batch
        existingMap.set(dedupKey, { id: "pending", category_id: categoryId, amount, is_reimbursable: isReimbursable, is_transferred: isTransferred });
      }

      // Bulk insert new transactions
      if (toInsert.length > 0) {
        const { error } = await supabase.from("transactions").insert(toInsert);
        if (error) {
          result.errors.push(`[${sheet.name}] Insert error: ${error.message}`);
        } else {
          sheetImported = toInsert.length;
        }
      }

      // Update changed fields for existing transactions
      for (const { id, category_id, amount, is_reimbursable, is_transferred } of toUpdate) {
        const updatePayload: Record<string, unknown> = {};
        if (category_id !== undefined) updatePayload.category_id = category_id;
        if (amount !== undefined) updatePayload.amount = amount;
        if (is_reimbursable !== undefined) updatePayload.is_reimbursable = is_reimbursable;
        if (is_transferred !== undefined) updatePayload.is_transferred = is_transferred;

        const { error } = await supabase
          .from("transactions")
          .update(updatePayload)
          .eq("id", id);
        if (error) {
          result.errors.push(`[${sheet.name}] Update error (id=${id}): ${error.message}`);
        } else {
          sheetUpdated++;
        }
      }
    } catch (e: unknown) {
      result.errors.push(`[${sheet.name}] ${e instanceof Error ? e.message : String(e)}`);
    }

    result.sheetResults.push({ sheet: sheet.name, imported: sheetImported, updated: sheetUpdated, skipped: sheetSkipped });
    result.imported += sheetImported;
    result.updated += sheetUpdated;
    result.skipped += sheetSkipped;
  }

  return result;
}

export async function syncBudgetLimitsFromSheet() {
  const supabase = getSupabase();
  const { data: categories } = await supabase.from("categories").select("id, name");
  const categoryMap: Record<string, string> = {};
  for (const cat of categories ?? []) {
    categoryMap[cat.name.toLowerCase().trim()] = cat.id;
  }

  const legacyTargetCategories = {
    "jajan dean": "T6",
    "transport dean": "T11",
    "jajan bagas": "O6",
    "transport bagas": "P6",
    "laundry": "O11",
  };

  const verticalTargetCategories = {
    "jajan bagas": "D4",
    "transport bagas": "D5",
    "laundry": "D6",
    "jajan dean": "D7",
    "transport dean": "D8",
  };

  const toUpdate: { cycle_id: string; category_id: string; limit_amount: number }[] = [];
  const errors: string[] = [];

  const activeSheets = await getSheetsList();

  for (const sheet of activeSheets) {
    const spreadsheetId = sheet.spreadsheetId || SHEET_ID_2026;
    const targetCategories = sheet.isVerticalLayout
      ? verticalTargetCategories
      : legacyTargetCategories;
    const entries = Object.entries(targetCategories);
    const cells = entries.map(([, cell]) => cell);

    // 1. Primary: batch authenticated read via Apps Script (supports Restricted sheets)
    let cellValues: Record<string, string> | null = null;
    try {
      const webhookUrl = getWebhookUrlForCycle(sheet.isVerticalLayout);
      const webhookRes = await postSheetRead(webhookUrl, {
        action: "read_cells",
        gid: sheet.gid,
        cells,
      });
      if (webhookRes.ok && webhookRes.data?.values && typeof webhookRes.data.values === "object") {
        cellValues = webhookRes.data.values as Record<string, string>;
      } else if (
        webhookRes.error !== "Unknown action" &&
        webhookRes.error !== "WEBHOOK_NOT_CONFIGURED"
      ) {
        errors.push(`[${sheet.name}] Failed to read cells: ${webhookRes.error}`);
        continue;
      }
    } catch (e: unknown) {
      errors.push(`[${sheet.name}] Failed to read cells: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }

    for (const [catName, cell] of entries) {
      const categoryId = categoryMap[catName];
      if (!categoryId) {
        errors.push(`[${sheet.name}] Category "${catName}" not found in DB`);
        continue;
      }
      try {
        let rawText: string;
        if (cellValues) {
          rawText = String(cellValues[cell] ?? "");
        } else {
          // Transitional fallback only before Apps Script adds read_cells
          const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${sheet.gid}&range=${cell}:${cell}`;
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) throw new Error(`Fetch failed ${res.status}`);
          rawText = await res.text();
        }
        // Use signed parse so negative sheet values (e.g. overflow from Jajan)
        // are correctly treated as 0 instead of flipped to a positive limit.
        const parsedAmount = parseSignedAmount(rawText);
        // Always push an update — even 0 or negative becomes limit 0
        // so the budget card correctly reflects "no available budget".
        toUpdate.push({
          cycle_id: sheet.cycleId,
          category_id: categoryId,
          limit_amount: Math.max(0, parsedAmount),
        });
      } catch (e: unknown) {
        errors.push(`[${sheet.name}] Failed to fetch cell ${cell}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  let updatedCount = 0;
  for (const item of toUpdate) {
    const { error } = await supabase
      .from("budget_limits")
      .update({ limit_amount: item.limit_amount })
      .eq("cycle_id", item.cycle_id)
      .eq("category_id", item.category_id);
    if (error) {
      errors.push(`Failed to update ${item.category_id}: ${error.message}`);
    } else {
      updatedCount++;
    }
  }

  return { success: true, updated: updatedCount, errors };
}
