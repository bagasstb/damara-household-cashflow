"use client";

import { useState, useTransition, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  CloudDownload,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  X,
} from "lucide-react";
import { importFromGoogleSheet, syncBudgetLimitsFromSheet } from "@/lib/sheet-import";

type ActionStatus = "idle" | "loading" | "success" | "error";

export default function ImportMenuCard() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [importStatus, setImportStatus] = useState<ActionStatus>("idle");
  const [syncStatus, setSyncStatus] = useState<ActionStatus>("idle");
  const [importMsg, setImportMsg] = useState("");
  const [syncMsg, setSyncMsg] = useState("");
  const [isPendingImport, startImport] = useTransition();
  const [isPendingSync, startSync] = useTransition();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleImport = () => {
    setImportStatus("loading");
    setImportMsg("");
    startImport(async () => {
      try {
        const res = await importFromGoogleSheet();
        const hasError = res.errors.length > 0 && res.imported === 0;
        setImportStatus(hasError ? "error" : "success");
        setImportMsg(
          hasError
            ? "Import gagal"
            : `+${res.imported} baru, ${res.updated} updated`
        );
        if (!hasError) router.refresh();
      } catch {
        setImportStatus("error");
        setImportMsg("Import gagal");
      }
    });
  };

  const handleSync = () => {
    setSyncStatus("loading");
    setSyncMsg("");
    startSync(async () => {
      try {
        const res = await syncBudgetLimitsFromSheet();
        setSyncStatus(res.errors.length > 0 && res.updated === 0 ? "error" : "success");
        setSyncMsg(
          res.errors.length > 0 && res.updated === 0
            ? "Sync gagal"
            : `${res.updated} limit diupdate`
        );
        router.refresh();
      } catch {
        setSyncStatus("error");
        setSyncMsg("Sync gagal");
      }
    });
  };

  const isAnyLoading = isPendingImport || isPendingSync;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        type="button"
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20 text-xs font-semibold text-stone-700 dark:text-zinc-300 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        <CloudDownload className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
        <span>Import Sheet</span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            style={{ position: "fixed", inset: 0, zIndex: 9999 }}
            className="flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => !isAnyLoading && setOpen(false)}
            />

            <div className="relative w-full max-w-sm bg-white dark:bg-dark-surface rounded-2xl shadow-2xl border border-stone-200 dark:border-white/10 overflow-hidden">
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-stone-100 dark:border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-stone-100 dark:bg-dark-elevated rounded-xl flex items-center justify-center">
                    <CloudDownload className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-tight text-stone-900 dark:text-zinc-50">
                      Google Sheet Sync
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                      Sinkronisasi data dengan Google Sheet
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => !isAnyLoading && setOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 dark:bg-dark-elevated hover:bg-stone-200 dark:hover:bg-white/10 transition-colors cursor-pointer text-stone-600 dark:text-zinc-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <button
                  onClick={handleImport}
                  disabled={isPendingImport}
                  className="w-full p-4 rounded-xl bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-400 dark:hover:border-white/25 flex items-start gap-3 transition-colors text-left disabled:opacity-60 cursor-pointer"
                >
                  <div className="mt-0.5 w-8 h-8 rounded-lg bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                    {importStatus === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : importStatus === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : importStatus === "error" ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <CloudDownload className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
                        Import Transaksi
                      </p>
                      {importStatus === "loading" && (
                        <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                          Proses...
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      {importMsg || "Tarik data transaksi terbaru dari Google Sheet"}
                    </p>
                  </div>
                </button>

                <button
                  onClick={handleSync}
                  disabled={isPendingSync}
                  className="w-full p-4 rounded-xl bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-400 dark:hover:border-white/25 flex items-start gap-3 transition-colors text-left disabled:opacity-60 cursor-pointer"
                >
                  <div className="mt-0.5 w-8 h-8 rounded-lg bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                    {syncStatus === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : syncStatus === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : syncStatus === "error" ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
                        Sync Budget Limit
                      </p>
                      {syncStatus === "loading" && (
                        <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                          Proses...
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      {syncMsg || "Perbarui limit anggaran dari Google Sheet"}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
