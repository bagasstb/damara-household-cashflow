"use client";

import { useState } from "react";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import { addRefillItem } from "@/lib/refill-actions";
import type { RefillItem, RefillPriority, RefillStatus } from "@/types/refill";

const STATUS_OPTIONS: { value: RefillStatus; label: string; activeClass: string }[] = [
  {
    value: "Habis",
    label: "Habis",
    activeClass:
      "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30",
  },
  {
    value: "Available (≦50%)",
    label: "≦50%",
    activeClass:
      "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30",
  },
  {
    value: "Available (100%)",
    label: "100%",
    activeClass:
      "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30",
  },
];

interface RefillAddFormProps {
  variant?: "card" | "sheet";
  onCreated: (item: RefillItem, sheetSynced: boolean) => void;
  onSuccess?: () => void;
}

export default function RefillAddForm({
  variant = "card",
  onCreated,
  onSuccess,
}: RefillAddFormProps) {
  const isSheet = variant === "sheet";
  const [productName, setProductName] = useState("");
  const [status, setStatus] = useState<RefillStatus>("Available (100%)");
  const [priority, setPriority] = useState<RefillPriority>("NEXT MONTH");
  const [displayEstimation, setDisplayEstimation] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStatusSelect = (next: RefillStatus) => {
    setStatus(next);
    // Auto-link: selecting Habis automatically switches priority to BUY
    if (next === "Habis") {
      setPriority("BUY");
    }
  };

  const handleEstimationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      setDisplayEstimation("");
      return;
    }
    setDisplayEstimation(new Intl.NumberFormat("id-ID").format(Number(raw)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = productName.trim();
    if (!trimmed) {
      setError("Nama produk wajib diisi.");
      return;
    }

    const cleanEst = displayEstimation
      ? Number(displayEstimation.replace(/\D/g, ""))
      : null;

    setError("");
    setIsSubmitting(true);
    try {
      const { item, sheetSynced } = await addRefillItem({
        product_name: trimmed,
        status,
        priority,
        estimation: cleanEst && cleanEst > 0 ? cleanEst : null,
      });
      onCreated(item, sheetSynced);
      setProductName("");
      setStatus("Available (100%)");
      setPriority("NEXT MONTH");
      setDisplayEstimation("");
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan produk.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const wrapperClass = isSheet
    ? ""
    : "bg-white dark:bg-dark-surface p-5 md:p-6 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none";

  return (
    <section id={isSheet ? "refill-add-sheet-form" : "refill-add-form"} className={wrapperClass}>
      {!isSheet && (
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-full bg-stone-900 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-none">
              Tambah Produk
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 leading-none">
              Otomatis sinkron ke tab Montly Refill
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 px-3.5 py-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-medium rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Product Name */}
        <div className="space-y-1.5">
          <label
            htmlFor={isSheet ? "sheet-refill-name" : "refill-name"}
            className="text-xs font-medium text-stone-500 dark:text-zinc-400 block"
          >
            Nama Produk
          </label>
          <input
            id={isSheet ? "sheet-refill-name" : "refill-name"}
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Mis. Sabun Cuci Tangan"
            required
            disabled={isSubmitting}
            autoFocus={isSheet}
            className="w-full h-11 bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-900 dark:focus:border-white/40 rounded-xl px-3.5 text-sm font-medium text-stone-900 dark:text-zinc-50 placeholder:text-stone-400 dark:placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
          />
        </div>

        {/* Status Ketersediaan (3-option segmented) */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400 block">
            Status Ketersediaan
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleStatusSelect(opt.value)}
                  className={`h-9 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    active
                      ? opt.activeClass
                      : "bg-stone-50 dark:bg-dark-elevated border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-white/20"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {status === "Habis" && (
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Status Habis otomatis menyetel prioritas ke <span className="font-semibold text-stone-800 dark:text-zinc-200">BUY</span>.
            </p>
          )}
        </div>

        {/* Priority (2-option segmented) */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400 block">
            Priority
          </span>
          <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100/90 dark:bg-dark-elevated border border-stone-200/60 dark:border-white/[0.06] gap-1">
            {(["BUY", "NEXT MONTH"] as RefillPriority[]).map((opt) => {
              const active = priority === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setPriority(opt)}
                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? opt === "BUY"
                        ? "bg-stone-900 text-white dark:bg-white dark:text-black"
                        : "bg-white dark:bg-dark-surface text-stone-900 dark:text-zinc-50 border border-stone-200/70 dark:border-white/10 shadow-[0_1px_2px_rgba(28,25,23,0.06)] dark:shadow-none"
                      : "text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Estimation */}
        <div className="space-y-1.5">
          <label
            htmlFor={isSheet ? "sheet-refill-est" : "refill-est"}
            className="text-xs font-medium text-stone-500 dark:text-zinc-400 block"
          >
            Estimasi Harga <span className="text-stone-400 dark:text-zinc-500">(opsional)</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400 dark:text-zinc-500 select-none">
              Rp
            </span>
            <input
              id={isSheet ? "sheet-refill-est" : "refill-est"}
              type="text"
              inputMode="numeric"
              value={displayEstimation}
              onChange={handleEstimationChange}
              placeholder="0"
              disabled={isSubmitting}
              className="w-full h-11 bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-900 dark:focus:border-white/40 rounded-xl pl-10 pr-3.5 text-sm font-mono tabular-nums font-semibold text-stone-900 dark:text-zinc-50 placeholder:text-stone-300 dark:placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 bg-stone-900 hover:bg-stone-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-sm rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <span>Simpan Produk</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {!isSheet && (
          <p className="text-xs text-stone-400 dark:text-zinc-500 text-center leading-snug">
            Perubahan otomatis tersimpan ke tab <span className="font-medium">Montly Refill</span> di Google Sheet.
          </p>
        )}
      </form>
    </section>
  );
}
