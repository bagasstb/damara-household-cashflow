"use server";

import { createClient } from "./supabase/server";

export interface SheetTxRecord {
  id: string;
  cycle_id: string;
  date: string;
  description: string;
  channel: string;
  category_id: string;
  cost_type: string;
  amount: number;
  is_reimbursable: boolean;
  is_transferred: boolean;
  category?: { name: string } | { name: string }[] | null;
}

const COST_TYPE_LABELS: Record<string, string> = {
  fixed: "Fixed",
  variable: "Variable",
  "fixed cost": "Fixed Cost",
  "expense cost": "Expense Cost",
  "urgent cost": "Urgent Cost",
  "gift (family)": "Gift (Family)",
  "gift (others)": "Gift (Others)",
  "tabungan rumah": "Tabungan Rumah",
  "tabungan anak": "Tabungan Anak",
  "tabungan couple": "Tabungan Couple",
  tabungan: "Tabungan",
  "household maintenance": "Household Maintenance",
  "bonus bagas": "Bonus Bagas",
};

function formatCostType(raw: string): string {
  return COST_TYPE_LABELS[(raw || "").toLowerCase().trim()] ?? raw;
}

function formatDateMDY(isoDate: string): string {
  const datePart = isoDate.split("T")[0];
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return isoDate;
  return `${parseInt(m, 10)}/${parseInt(d, 10)}/${y}`;
}

function formatTxRow(tx: SheetTxRecord): (string | number)[] {
  const catName = Array.isArray(tx.category)
    ? tx.category[0]?.name
    : tx.category?.name;
  const reimburse = tx.is_transferred
    ? "Transfered"
    : tx.is_reimbursable
    ? "Reimburse"
    : "";

  return [
    tx.id,
    formatDateMDY(tx.date),
    tx.description,
    tx.channel,
    catName || tx.category_id,
    formatCostType(tx.cost_type),
    tx.amount,
    reimburse,
  ];
}

async function resolveTargetConfig(
  cycleId?: string
): Promise<{ gid: string; webhookUrl: string } | null> {
  const defaultWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  const webhook2027 = process.env.GOOGLE_SHEET_2027_WEBHOOK_URL?.trim() || defaultWebhook;

  // POC override: force all writes to a dedicated test sheet tab when set
  const forcedGid = process.env.GOOGLE_SHEET_FORCE_GID?.trim();
  if (forcedGid && defaultWebhook) {
    return { gid: forcedGid, webhookUrl: defaultWebhook };
  }

  if (!cycleId) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("cycles")
    .select("gid, end_date")
    .eq("id", cycleId)
    .single();

  const gid = data?.gid?.trim();
  if (!gid) return null;

  const is2027OrLater = Boolean(data?.end_date && data.end_date >= "2027-01-01");
  const webhookUrl = is2027OrLater ? webhook2027 : defaultWebhook;
  if (!webhookUrl) return null;

  return { gid, webhookUrl };
}

async function postToSheetWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>
) {
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET?.trim();

  if (!webhookUrl || !secret) {
    return;
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, ...payload }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[sheet-sync] HTTP ${res.status} from Apps Script`);
      return;
    }

    const result = await res.json();
    if (!result?.ok) {
      console.error("[sheet-sync] Apps Script error:", result?.error);
    }
  } catch (err) {
    console.error("[sheet-sync] Failed to sync with Google Sheet:", err);
  }
}

export async function syncTransactionAppend(tx: SheetTxRecord) {
  const target = await resolveTargetConfig(tx.cycle_id);
  if (!target) return;
  await postToSheetWebhook(target.webhookUrl, {
    action: "append_tx",
    gid: target.gid,
    row: formatTxRow(tx),
  });
}

export async function syncTransactionUpdate(tx: SheetTxRecord) {
  const target = await resolveTargetConfig(tx.cycle_id);
  if (!target) return;
  await postToSheetWebhook(target.webhookUrl, {
    action: "update_tx",
    gid: target.gid,
    txId: tx.id,
    row: formatTxRow(tx),
  });
}

export async function syncTransactionDelete(txId: string, cycleId?: string) {
  const target = await resolveTargetConfig(cycleId);
  if (!target) return;
  await postToSheetWebhook(target.webhookUrl, {
    action: "delete_tx",
    gid: target.gid,
    txId,
  });
}
