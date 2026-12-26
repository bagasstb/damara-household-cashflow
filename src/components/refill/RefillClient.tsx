"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudDownload,
  Database,
  Loader2,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { useTheme } from "@/app/providers";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import {
  computeRefillStats,
  REFILL_STATUSES,
  type RefillItem,
  type RefillPriority,
  type RefillStatus,
} from "@/types/refill";
import {
  deleteRefillItem,
  markRefillBought,
  pushAllRefillsToSheet,
  updateRefillItem,
} from "@/lib/refill-actions";
import { importRefillsFromSheet } from "@/lib/refill-sheet-sync";
import { Toast, type ToastType } from "@/components/ui/Toast";
import RefillAddForm from "./RefillAddForm";

type FilterMode = "all" | "buy" | "low";
type SyncStatus = "idle" | "loading" | "success" | "error";

interface RefillClientProps {
  initialItems: RefillItem[];
  tableMissing: boolean;
}

const STATUS_BADGE_STYLE: Record<RefillStatus, string> = {
  Habis:
    "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30",
  "Available (≦50%)":
    "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30",
  "Available (100%)":
    "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30",
};

const STATUS_SHORT_LABEL: Record<RefillStatus, string> = {
  Habis: "Habis",
  "Available (≦50%)": "≦50%",
  "Available (100%)": "100%",
};

export default function RefillClient({ initialItems, tableMissing }: RefillClientProps) {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [items, setItems] = useState<RefillItem[]>(initialItems);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  // Sync modals & sheet state
  const [mounted, setMounted] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [importState, setImportState] = useState<{ status: SyncStatus; msg: string }>({
    status: "idle",
    msg: "",
  });
  const [pushState, setPushState] = useState<{ status: SyncStatus; msg: string }>({
    status: "idle",
    msg: "",
  });
  const [isImporting, startImport] = useTransition();
  const [isPushing, startPush] = useTransition();

  // Inline editing states
  const [editingEstId, setEditingEstId] = useState<string | null>(null);
  const [estInputValue, setEstInputValue] = useState("");
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameInputValue, setNameInputValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (!sheetOpen && !syncOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (sheetOpen) setSheetOpen(false);
        if (syncOpen && !isImporting && !isPushing) setSyncOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sheetOpen, syncOpen, isImporting, isPushing]);

  const stats = useMemo(() => computeRefillStats(items), [items]);
  const lowAndHabisCount = stats.habisCount + stats.lowCount;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (q && !item.product_name.toLowerCase().includes(q)) return false;
      if (filter === "buy") return item.priority === "BUY";
      if (filter === "low") return item.status !== "Available (100%)";
      return true;
    });
  }, [items, filter, search]);

  const buyItems = useMemo(
    () => filteredItems.filter((i) => i.priority === "BUY"),
    [filteredItems]
  );
  const nextMonthItems = useMemo(
    () => filteredItems.filter((i) => i.priority === "NEXT MONTH"),
    [filteredItems]
  );

  const showToast = (message: string, type: ToastType = "success") => {
    setToast({ message, type });
  };

  // ===== Optimistic Mutations =====

  const handleStatusChange = async (item: RefillItem, nextStatus: RefillStatus) => {
    const nextPriority: RefillPriority =
      nextStatus === "Habis" ? "BUY" : item.priority;

    const prevItems = items;
    setItems((curr) =>
      curr.map((x) =>
        x.id === item.id ? { ...x, status: nextStatus, priority: nextPriority } : x
      )
    );
    setBusyId(item.id);
    try {
      const { item: saved, sheetSynced } = await updateRefillItem(item.id, {
        status: nextStatus,
        priority: nextPriority,
      });
      setItems((curr) => curr.map((x) => (x.id === item.id ? saved : x)));
      if (!sheetSynced) {
        showToast(`${item.product_name} tersimpan di DB (sheet belum tersinkron)`, "success");
      } else if (nextStatus === "Habis" && item.priority !== "BUY") {
        showToast(`${item.product_name}: Habis → otomatis masuk BUY`, "success");
      }
    } catch {
      setItems(prevItems);
      showToast("Gagal memperbarui status", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handlePriorityToggle = async (item: RefillItem) => {
    const nextPriority: RefillPriority =
      item.priority === "BUY" ? "NEXT MONTH" : "BUY";

    const prevItems = items;
    setItems((curr) =>
      curr.map((x) => (x.id === item.id ? { ...x, priority: nextPriority } : x))
    );
    setBusyId(item.id);
    try {
      const { item: saved, sheetSynced } = await updateRefillItem(item.id, {
        priority: nextPriority,
      });
      setItems((curr) => curr.map((x) => (x.id === item.id ? saved : x)));
      if (!sheetSynced) {
        showToast("Tersimpan di DB (sheet belum tersinkron)", "success");
      }
    } catch {
      setItems(prevItems);
      showToast("Gagal memperbarui prioritas", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkBought = async (item: RefillItem) => {
    const prevItems = items;
    setItems((curr) =>
      curr.map((x) =>
        x.id === item.id
          ? { ...x, status: "Available (100%)", priority: "NEXT MONTH" }
          : x
      )
    );
    setBusyId(item.id);
    try {
      const { item: saved, sheetSynced } = await markRefillBought(item.id);
      setItems((curr) => curr.map((x) => (x.id === item.id ? saved : x)));
      showToast(
        sheetSynced
          ? `"${item.product_name}" ditandai sudah dibeli`
          : `"${item.product_name}" diupdate (sheet belum tersinkron)`,
        "success"
      );
    } catch {
      setItems(prevItems);
      showToast("Gagal menandai sudah dibeli", "error");
    } finally {
      setBusyId(null);
    }
  };

  const startEditEst = (item: RefillItem) => {
    setEditingEstId(item.id);
    setEstInputValue(
      item.estimation && item.estimation > 0
        ? new Intl.NumberFormat("id-ID").format(item.estimation)
        : ""
    );
  };

  const saveEstimation = async (item: RefillItem) => {
    const digits = estInputValue.replace(/\D/g, "");
    const nextEst = digits ? Number(digits) : null;
    const normalized = nextEst && nextEst > 0 ? nextEst : null;
    setEditingEstId(null);

    if (normalized === item.estimation) return;

    const prevItems = items;
    setItems((curr) =>
      curr.map((x) => (x.id === item.id ? { ...x, estimation: normalized } : x))
    );
    setBusyId(item.id);
    try {
      const { item: saved, sheetSynced } = await updateRefillItem(item.id, {
        estimation: normalized,
      });
      setItems((curr) => curr.map((x) => (x.id === item.id ? saved : x)));
      showToast(
        sheetSynced
          ? "Estimasi diperbarui"
          : "Estimasi diupdate (sheet belum tersinkron)",
        "success"
      );
    } catch {
      setItems(prevItems);
      showToast("Gagal memperbarui estimasi", "error");
    } finally {
      setBusyId(null);
    }
  };

  const startEditName = (item: RefillItem) => {
    setEditingNameId(item.id);
    setNameInputValue(item.product_name);
    setConfirmDeleteId(null);
  };

  const saveName = async (item: RefillItem) => {
    const trimmed = nameInputValue.trim();
    setEditingNameId(null);
    if (!trimmed || trimmed === item.product_name) return;

    const prevItems = items;
    setItems((curr) =>
      curr.map((x) => (x.id === item.id ? { ...x, product_name: trimmed } : x))
    );
    setBusyId(item.id);
    try {
      const { item: saved, sheetSynced } = await updateRefillItem(item.id, {
        product_name: trimmed,
      });
      setItems((curr) => curr.map((x) => (x.id === item.id ? saved : x)));
      showToast(
        sheetSynced
          ? "Nama produk diperbarui"
          : "Nama diupdate (sheet belum tersinkron)",
        "success"
      );
    } catch {
      setItems(prevItems);
      showToast("Gagal memperbarui nama produk", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: RefillItem) => {
    setConfirmDeleteId(null);
    const prevItems = items;
    setItems((curr) => curr.filter((x) => x.id !== item.id));
    try {
      const { sheetSynced } = await deleteRefillItem(item.id);
      showToast(
        sheetSynced
          ? `"${item.product_name}" dihapus`
          : `"${item.product_name}" dihapus (sheet belum tersinkron)`,
        "delete"
      );
    } catch {
      setItems(prevItems);
      showToast("Gagal menghapus produk", "error");
    }
  };

  const handleCreated = (item: RefillItem, sheetSynced: boolean) => {
    setItems((curr) => [...curr, item]);
    showToast(
      sheetSynced
        ? `"${item.product_name}" ditambahkan`
        : `"${item.product_name}" ditambahkan (sheet belum tersinkron)`,
      "success"
    );
  };

  // ===== Sheet Sync Actions =====

  const handleImportSheet = () => {
    setImportState({ status: "loading", msg: "" });
    startImport(async () => {
      const res = await importRefillsFromSheet();
      const failed = res.errors.length > 0 && res.imported === 0 && res.updated === 0;
      setImportState({
        status: failed ? "error" : "success",
        msg: failed
          ? res.errors[0]
          : `+${res.imported} baru, ${res.updated} diupdate`,
      });
      if (!failed) {
        router.refresh();
      }
    });
  };

  const handlePushSheet = () => {
    setPushState({ status: "loading", msg: "" });
    startPush(async () => {
      const res = await pushAllRefillsToSheet();
      setPushState({
        status: res.ok ? "success" : "error",
        msg: res.ok
          ? `${res.count} produk + dropdown/warna terkirim ke sheet`
          : res.error || "Gagal push ke Google Sheet",
      });
    });
  };

  // ===== Row Renderer =====

  const renderItemRow = (item: RefillItem) => {
    const isBuy = item.priority === "BUY";
    const isBusy = busyId === item.id;
    const isEditingEst = editingEstId === item.id;
    const isEditingName = editingNameId === item.id;
    const isConfirmDelete = confirmDeleteId === item.id;

    return (
      <div
        key={item.id}
        className={`bg-white dark:bg-dark-surface border rounded-2xl p-4 transition-colors ${
          isBuy
            ? "border-stone-300/90 dark:border-white/[0.14]"
            : "border-stone-200/80 dark:border-white/[0.08]"
        } ${isBusy ? "opacity-75" : ""}`}
      >
        {/* Row 1: Name + Estimation */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {isEditingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveName(item);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={nameInputValue}
                  onChange={(e) => setNameInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingNameId(null);
                  }}
                  autoFocus
                  className="w-full h-8 bg-stone-50 dark:bg-dark-elevated border border-stone-300 dark:border-white/25 rounded-lg px-2.5 text-sm font-semibold text-stone-900 dark:text-zinc-50 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Simpan nama"
                  className="w-8 h-8 rounded-lg bg-stone-900 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNameId(null)}
                  aria-label="Batal edit nama"
                  className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-dark-elevated text-stone-500 dark:text-zinc-400 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-50 leading-snug break-words">
                {item.product_name}
              </h3>
            )}
          </div>

          {/* Inline Estimation */}
          <div className="shrink-0">
            {isEditingEst ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEstimation(item);
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={estInputValue}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "");
                    setEstInputValue(
                      raw ? new Intl.NumberFormat("id-ID").format(Number(raw)) : ""
                    );
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingEstId(null);
                  }}
                  onBlur={() => saveEstimation(item)}
                  placeholder="0"
                  autoFocus
                  className="w-24 h-8 bg-stone-50 dark:bg-dark-elevated border border-stone-900 dark:border-white/40 rounded-lg px-2 text-right text-xs font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-50 focus:outline-none"
                />
              </form>
            ) : item.estimation && item.estimation > 0 ? (
              <button
                type="button"
                onClick={() => startEditEst(item)}
                title="Klik untuk ubah estimasi"
                className="px-2.5 py-1 rounded-lg bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-400 dark:hover:border-white/25 text-xs font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-100 cursor-pointer transition-colors"
              >
                Rp {formatCurrency(item.estimation)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startEditEst(item)}
                className="px-2.5 py-1 rounded-lg border border-dashed border-stone-300 dark:border-white/20 hover:border-stone-500 dark:hover:border-white/40 text-xs font-medium text-stone-500 dark:text-zinc-400 cursor-pointer transition-colors"
              >
                + Estimasi
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Controls */}
        {isConfirmDelete ? (
          <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
            <span className="text-xs text-rose-700 dark:text-rose-300 font-medium">
              Hapus produk ini?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-stone-100 dark:bg-dark-elevated text-stone-700 dark:text-zinc-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDelete(item)}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {/* 1-tap Status Selector Pill */}
            <div className="relative inline-flex items-center">
              <select
                aria-label={`Status ketersediaan ${item.product_name}`}
                value={item.status}
                onChange={(e) =>
                  handleStatusChange(item, e.target.value as RefillStatus)
                }
                disabled={isBusy}
                className={`appearance-none h-7 pl-2.5 pr-6 rounded-full border text-xs font-semibold cursor-pointer outline-none transition-colors ${STATUS_BADGE_STYLE[item.status]}`}
              >
                {REFILL_STATUSES.map((st) => (
                  <option
                    key={st}
                    value={st}
                    className="bg-white text-stone-900 font-medium"
                  >
                    {STATUS_SHORT_LABEL[st]}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 pointer-events-none absolute right-2 opacity-70" />
            </div>

            {/* 1-tap Priority Toggle */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handlePriorityToggle(item)}
              title="Ubah prioritas"
              className={`h-7 px-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                isBuy
                  ? "bg-stone-900 border-stone-900 text-white dark:bg-zinc-50 dark:border-zinc-50 dark:text-black"
                  : "bg-stone-100/90 dark:bg-dark-elevated border-stone-200/70 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100"
              }`}
            >
              {item.priority}
            </button>

            {/* Quick Bought button (BUY items only) */}
            {isBuy && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleMarkBought(item)}
                className="h-7 px-2.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Check className="w-3 h-3" />
                <span>Dibeli</span>
              </button>
            )}

            {/* Right Edit / Delete Actions */}
            <div className="ml-auto flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => startEditName(item)}
                aria-label={`Edit nama ${item.product_name}`}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-400 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-100 dark:hover:bg-dark-elevated cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteId(item.id);
                  setEditingNameId(null);
                }}
                aria-label={`Hapus ${item.product_name}`}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-50 bg-light-bg/85 dark:bg-black/85 backdrop-blur-xl border-b border-stone-200/70 dark:border-white/[0.08] px-4 md:px-8 py-3 md:py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Link
              href="/"
              aria-label="Kembali ke Dashboard"
              className="w-9 h-9 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 hover:bg-stone-100 dark:hover:bg-dark-elevated text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base md:text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-tight truncate">
                Monthly Refill
              </h1>
              <p className="text-xs text-stone-500 dark:text-zinc-400 leading-tight truncate">
                Sync ke Google Sheet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSyncOpen(true)}
              className="h-9 px-3 sm:px-3.5 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 hover:bg-stone-100 dark:hover:bg-dark-elevated text-xs font-semibold text-stone-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              aria-label="Sync Sheet"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync Sheet</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark Mode"
              title={theme === "light" ? "Dark Mode" : "Light Mode"}
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 hover:bg-stone-100 dark:hover:bg-dark-elevated text-stone-600 dark:text-zinc-300 cursor-pointer transition-colors"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 lg:px-8 pt-4 md:pt-6 space-y-5 md:space-y-6 pb-28 lg:pb-12">
        {tableMissing ? (
          <section className="bg-white dark:bg-dark-surface border border-amber-200 dark:border-amber-500/30 rounded-2xl p-6 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-stone-900 dark:text-zinc-50">
                  Tabel <code className="font-mono text-sm">monthly_refills</code> belum dibuat di Supabase
                </h2>
                <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                  Jalankan file migrasi{" "}
                  <code className="font-mono text-xs bg-stone-100 dark:bg-dark-elevated px-1.5 py-0.5 rounded">
                    supabase/migrations/008_create_monthly_refills.sql
                  </code>{" "}
                  di Supabase SQL Editor untuk membuat tabel sekaligus mengisi 35 produk awal dari sheet 2027.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Top Summary Verdict Card */}
            <section className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-5 md:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                  Estimasi Belanja (BUY)
                </p>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold text-stone-400 dark:text-zinc-500">
                    Rp
                  </span>
                  <span className="text-3xl md:text-4xl font-bold font-mono tabular-nums tracking-tight text-stone-900 dark:text-zinc-50">
                    {formatCurrency(stats.buyTotal)}
                  </span>
                </div>
                {stats.buyMissingEstCount > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 px-2.5 py-1 rounded-full">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{stats.buyMissingEstCount} item BUY belum ada estimasi</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-stone-100 dark:border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-stone-900 dark:bg-zinc-100 shrink-0" />
                  <span className="text-xs font-medium text-stone-600 dark:text-zinc-300">
                    <span className="font-mono font-semibold text-stone-900 dark:text-zinc-50">
                      {stats.buyCount}
                    </span>{" "}
                    Perlu Beli
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-xs font-medium text-stone-600 dark:text-zinc-300">
                    <span className="font-mono font-semibold text-stone-900 dark:text-zinc-50">
                      {stats.habisCount}
                    </span>{" "}
                    Habis
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className="text-xs font-medium text-stone-600 dark:text-zinc-300">
                    <span className="font-mono font-semibold text-stone-900 dark:text-zinc-50">
                      {stats.lowCount}
                    </span>{" "}
                    Menipis ≦50%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-xs font-medium text-stone-600 dark:text-zinc-300">
                    <span className="font-mono font-semibold text-stone-900 dark:text-zinc-50">
                      {stats.availableCount}
                    </span>{" "}
                    Aman 100%
                  </span>
                </div>
              </div>
            </section>

            {/* Main 12-Col Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left 8 Columns: Search, Filters & Grouped List */}
              <div className="lg:col-span-8 space-y-5 min-w-0">
                {/* Search + Filter Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-stone-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari produk..."
                      className="w-full h-10 bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-400 dark:focus:border-white/25 rounded-full pl-9 pr-4 text-sm text-stone-900 dark:text-zinc-50 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                    {(
                      [
                        { key: "buy", label: `Perlu Beli (${stats.buyCount})` },
                        { key: "low", label: `Habis & ≦50% (${lowAndHabisCount})` },
                        { key: "all", label: `Semua (${stats.totalCount})` },
                      ] as { key: FilterMode; label: string }[]
                    ).map((opt) => {
                      const active = filter === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setFilter(opt.key)}
                          className={`filter-btn h-9 px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? "active"
                              : "bg-white dark:bg-dark-surface border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-300 hover:border-stone-300 dark:hover:border-white/20"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Empty Search/Filter State */}
                {filteredItems.length === 0 ? (
                  <div className="bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] rounded-2xl p-8 text-center">
                    <p className="text-sm font-medium text-stone-500 dark:text-zinc-400">
                      Tidak ada produk yang cocok dengan filter ini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Group 1: Perlu Beli (BUY) */}
                    {buyItems.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between px-0.5">
                          <h2 className="text-xs font-semibold text-stone-600 dark:text-zinc-300 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-stone-900 dark:bg-zinc-100" />
                            Perlu Beli (BUY)
                          </h2>
                          <span className="text-xs font-mono text-stone-400 dark:text-zinc-500">
                            {buyItems.length} item
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {buyItems.map(renderItemRow)}
                        </div>
                      </div>
                    )}

                    {/* Group 2: Stok Lainnya (Next Month) */}
                    {nextMonthItems.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between px-0.5">
                          <h2 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Stok Lainnya (Next Month)
                          </h2>
                          <span className="text-xs font-mono text-stone-400 dark:text-zinc-500">
                            {nextMonthItems.length} item
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {nextMonthItems.map(renderItemRow)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right 4 Columns (Desktop Sticky Add Form) */}
              <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20 min-w-0">
                <RefillAddForm variant="card" onCreated={handleCreated} />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Mobile Floating Apple iOS 26 Liquid Glass Capsule */}
      {!tableMissing && (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Tambah Produk"
          className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 liquid-glass rounded-full h-14 pl-2.5 pr-5 flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
        >
          <span className="w-9 h-9 rounded-full bg-stone-900 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </span>
          <span className="text-sm font-semibold text-stone-900 dark:text-zinc-50 tracking-tight">
            Tambah Produk
          </span>
        </button>
      )}

      {/* Mobile Bottom Sheet Portal */}
      {mounted &&
        sheetOpen &&
        createPortal(
          <div
            style={{ position: "fixed", inset: 0, zIndex: 9999 }}
            className="lg:hidden flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Tambah Produk"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setSheetOpen(false)}
            />
            <div className="relative w-full max-w-lg rounded-t-3xl bg-white dark:bg-dark-surface border-t border-stone-200 dark:border-white/10 max-h-[92vh] overflow-y-auto shadow-2xl px-5 pt-2.5 pb-8">
              <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-zinc-700 mx-auto mb-4" />
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-none">
                    Tambah Produk
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 leading-none">
                    Otomatis sinkron ke Google Sheet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Tutup"
                  className="w-8 h-8 rounded-full bg-stone-100 dark:bg-dark-elevated text-stone-600 dark:text-zinc-300 flex items-center justify-center hover:bg-stone-200 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <RefillAddForm
                variant="sheet"
                onCreated={handleCreated}
                onSuccess={() => setSheetOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}

      {/* Sync Sheet Modal Portal */}
      {mounted &&
        syncOpen &&
        createPortal(
          <div
            style={{ position: "fixed", inset: 0, zIndex: 9999 }}
            className="flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Sync Monthly Refill Sheet"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => !isImporting && !isPushing && setSyncOpen(false)}
            />
            <div className="relative w-full max-w-sm bg-white dark:bg-dark-surface rounded-2xl shadow-2xl border border-stone-200 dark:border-white/10 overflow-hidden">
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-stone-100 dark:border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-stone-100 dark:bg-dark-elevated rounded-xl flex items-center justify-center">
                    <RefreshCw className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-tight text-stone-900 dark:text-zinc-50">
                      Sync Montly Refill
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                      Spreadsheet 2027 • gid=142541508
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isImporting && !isPushing && setSyncOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 dark:bg-dark-elevated hover:bg-stone-200 dark:hover:bg-white/10 text-stone-600 dark:text-zinc-300 cursor-pointer"
                  aria-label="Tutup modal sync"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <button
                  type="button"
                  onClick={handleImportSheet}
                  disabled={isImporting || tableMissing}
                  className="w-full p-4 rounded-xl bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-400 dark:hover:border-white/25 flex items-start gap-3 text-left transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <div className="mt-0.5 w-8 h-8 rounded-lg bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                    {importState.status === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : importState.status === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : importState.status === "error" ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <CloudDownload className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
                      Import dari Sheet
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      {importState.msg ||
                        "Tarik perubahan terbaru yang diedit manual di Google Sheet"}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handlePushSheet}
                  disabled={isPushing || tableMissing}
                  className="w-full p-4 rounded-xl bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-400 dark:hover:border-white/25 flex items-start gap-3 text-left transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <div className="mt-0.5 w-8 h-8 rounded-lg bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                    {pushState.status === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : pushState.status === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : pushState.status === "error" ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
                      Setup / Push ke Sheet
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      {pushState.msg ||
                        "Tulis ulang tab Montly Refill dengan kolom tersembunyi refill_id, dropdown & warna"}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
