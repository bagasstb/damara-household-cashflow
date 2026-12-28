"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowRight, Calendar, CheckCircle2, ChevronDown, Loader2, Plus } from "lucide-react";
import { CATEGORIES, CHANNELS } from "@/lib/utils/constants";
import { formatDate, formatDateFull } from "@/lib/utils/formatCurrency";
import { playTapSound } from "@/lib/utils/tapSound";
import { addTransaction } from "@/lib/actions";

const QUICK_AMOUNTS = [
  { label: "+15k", value: 15_000 },
  { label: "+25k", value: 25_000 },
  { label: "+50k", value: 50_000 },
  { label: "+100k", value: 100_000 },
];

const COST_TYPE_OPTIONS = [
  { value: "fixed cost", label: "Fixed Cost" },
  { value: "expense cost", label: "Expense Cost" },
  { value: "urgent cost", label: "Urgent Cost" },
  { value: "gift (family)", label: "Gift (Family)" },
  { value: "gift (others)", label: "Gift (Others)" },
  { value: "tabungan rumah", label: "Tabungan Rumah" },
  { value: "tabungan anak", label: "Tabungan Anak" },
  { value: "tabungan couple", label: "Tabungan Couple" },
  { value: "tabungan", label: "Tabungan" },
  { value: "household maintenance", label: "Household Maintenance" },
];

interface QuickEntryFormProps {
  activeCycleId?: string;
  variant?: "card" | "sheet";
  onSuccess?: () => void;
}

export default function QuickEntryForm({
  activeCycleId,
  variant = "card",
  onSuccess,
}: QuickEntryFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  type ActionState = { error: string; success: boolean; timestamp?: number };

  const handleAction = async (
    _state: ActionState,
    formData: FormData
  ): Promise<ActionState> => {
    if (!activeCycleId) return { error: "Siklus aktif tidak ditemukan.", success: false };

    const rawAmount = (formData.get("amount-display") as string) || "";
    const cleanAmount = Number(rawAmount.replace(/\D/g, ""));
    if (!cleanAmount || cleanAmount <= 0) {
      return { error: "Masukkan nominal lebih dari Rp 0.", success: false };
    }

    try {
      await addTransaction(activeCycleId, {
        amount: cleanAmount,
        description: formData.get("description") as string,
        category: formData.get("category") as string,
        channel: formData.get("channel") as string,
        cost_type: formData.get("cost_type") as string,
        is_reimbursable: formData.get("is_reimbursable") === "true",
        date: formData.get("date") as string,
      });
      return { success: true, timestamp: Date.now(), error: "" };
    } catch {
      return { error: "Gagal menyimpan transaksi. Coba lagi.", success: false };
    }
  };

  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    handleAction,
    { error: "", success: false }
  );

  const [showSuccess, setShowSuccess] = useState(false);
  const [displayAmount, setDisplayAmount] = useState("");
  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedChannel, setSelectedChannel] = useState<string>(CHANNELS[0]);
  const [selectedCostType, setSelectedCostType] = useState<string>("expense cost");
  const [isReimbursable, setIsReimbursable] = useState(false);

  const isSheet = variant === "sheet";
  const isCustomCostType =
    selectedCostType !== "fixed cost" && selectedCostType !== "expense cost";

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setDisplayAmount("");
      setIsReimbursable(false);
      setShowSuccess(true);
      const timer = setTimeout(
        () => {
          setShowSuccess(false);
          onSuccessRef.current?.();
        },
        onSuccessRef.current ? 750 : 2200
      );
      return () => clearTimeout(timer);
    }
  }, [state]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, "");
    if (!rawValue) {
      setDisplayAmount("");
      return;
    }
    setDisplayAmount(new Intl.NumberFormat("id-ID").format(Number(rawValue)));
  };

  const handleQuickAdd = (delta: number) => {
    const current = Number(displayAmount.replace(/\D/g, "")) || 0;
    const next = current + delta;
    setDisplayAmount(new Intl.NumberFormat("id-ID").format(next));
  };

  if (!activeCycleId) {
    return (
      <section className="bg-white dark:bg-dark-surface p-6 rounded-2xl border border-stone-200/80 dark:border-white/[0.08]">
        <p className="text-center text-sm font-medium text-stone-500 dark:text-zinc-400">
          Belum ada siklus aktif.
        </p>
      </section>
    );
  }

  const wrapperClass = isSheet
    ? "relative"
    : "bg-white dark:bg-dark-surface p-5 md:p-6 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none relative overflow-hidden";

  return (
    <section id={isSheet ? "mobile-quick-entry-form" : "quick-entry-section"} className={wrapperClass}>
      {/* Success Overlay */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center ${
          isSheet ? "rounded-2xl" : "rounded-2xl"
        } transition-all duration-300 pointer-events-none ${
          showSuccess
            ? "opacity-100 backdrop-blur-sm bg-white/90 dark:bg-dark-surface/90"
            : "opacity-0"
        }`}
      >
        <div
          className={`flex flex-col items-center gap-3 transition-all duration-300 ${
            showSuccess ? "scale-100 translate-y-0" : "scale-90 translate-y-3"
          }`}
        >
          <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-base font-bold text-stone-900 dark:text-zinc-50">
            Tersimpan
          </p>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Transaksi berhasil dicatat
          </p>
        </div>
      </div>

      {/* Card Header (desktop card variant only) */}
      {!isSheet && (
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-none">
                Catat Pengeluaran
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 leading-none">
                Otomatis sinkron ke Google Sheet
              </p>
            </div>
          </div>
        </div>
      )}

      {state?.error && (
        <div className="mb-4 px-3.5 py-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-medium rounded-xl">
          {state.error}
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        <input type="hidden" name="channel" value={selectedChannel} />
        <input type="hidden" name="cost_type" value={selectedCostType} />

        {/* Nominal Input + Quick Additive Chips */}
        <div className="space-y-2.5">
          <label
            htmlFor={isSheet ? "sheet-nominal-input" : "nominal-input"}
            className="text-xs font-medium text-stone-500 dark:text-zinc-400 block"
          >
            Nominal
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-stone-400 dark:text-zinc-500 select-none">
              Rp
            </span>
            <input
              id={isSheet ? "sheet-nominal-input" : "nominal-input"}
              name="amount-display"
              type="text"
              inputMode="numeric"
              required
              placeholder="0"
              value={displayAmount}
              onChange={handleAmountChange}
              disabled={isPending}
              autoFocus={isSheet}
              className="w-full h-14 bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-900 dark:focus:border-white/40 rounded-xl pl-12 pr-4 text-2xl font-bold font-mono tabular-nums text-stone-900 dark:text-zinc-50 placeholder:text-stone-300 dark:placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_AMOUNTS.map((item) => (
              <button
                key={item.value}
                type="button"
                disabled={isPending}
                onClick={() => handleQuickAdd(item.value)}
                className="px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-stone-100/90 dark:bg-dark-elevated border border-stone-200/70 dark:border-white/[0.08] text-stone-700 dark:text-zinc-300 hover:bg-stone-200/80 dark:hover:bg-white/10 active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Keterangan */}
        <div className="space-y-1.5">
          <label
            htmlFor={isSheet ? "sheet-desc-input" : "desc-input"}
            className="text-xs font-medium text-stone-500 dark:text-zinc-400 block"
          >
            Keterangan
          </label>
          <input
            id={isSheet ? "sheet-desc-input" : "desc-input"}
            name="description"
            type="text"
            placeholder="Mis. Kopi, bensin, belanja bulanan"
            required
            disabled={isPending}
            className="w-full h-11 bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-900 dark:focus:border-white/40 rounded-xl px-3.5 text-sm font-medium text-stone-900 dark:text-zinc-50 placeholder:text-stone-400 dark:placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
          />
        </div>

        {/* Channel 1-Tap Chips */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400 block">
            Channel
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CHANNELS.map((ch) => {
              const active = selectedChannel === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={isPending}
                  onClick={() => setSelectedChannel(ch)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer disabled:opacity-50 ${
                    active
                      ? "bg-stone-900 border-stone-900 text-white dark:bg-zinc-50 dark:border-zinc-50 dark:text-black"
                      : "bg-stone-50 dark:bg-dark-elevated border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-300 hover:border-stone-300 dark:hover:border-white/20"
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Select */}
        <div className="space-y-1.5">
          <label
            htmlFor={isSheet ? "sheet-category-select" : "category-select"}
            className="text-xs font-medium text-stone-500 dark:text-zinc-400 block"
          >
            Kategori
          </label>
          <div className="relative">
            <select
              id={isSheet ? "sheet-category-select" : "category-select"}
              name="category"
              disabled={isPending}
              className="w-full h-11 bg-stone-50 dark:bg-dark-elevated border border-stone-200/80 dark:border-white/[0.08] focus:border-stone-900 dark:focus:border-white/40 rounded-xl pl-3.5 pr-9 text-sm font-medium text-stone-900 dark:text-zinc-50 focus:outline-none appearance-none cursor-pointer disabled:opacity-50"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-stone-400 dark:text-zinc-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Cost Category Segmented Pill + Other Select */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400 block">
            Cost Category
          </span>
          <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100/90 dark:bg-dark-elevated border border-stone-200/60 dark:border-white/[0.06] gap-1">
            {[
              { value: "fixed cost", label: "Fixed Cost" },
              { value: "expense cost", label: "Expense Cost" },
            ].map((opt) => {
              const active = selectedCostType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isPending}
                  onClick={() => setSelectedCostType(opt.value)}
                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? "bg-white dark:bg-dark-surface text-stone-900 dark:text-zinc-50 shadow-[0_1px_2px_rgba(28,25,23,0.08)] dark:shadow-none border border-stone-200/70 dark:border-white/10"
                      : "text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="relative">
            <select
              aria-label="Tipe Cost Category lainnya"
              value={selectedCostType}
              onChange={(e) => setSelectedCostType(e.target.value)}
              disabled={isPending}
              className={`w-full h-9 bg-stone-50 dark:bg-dark-elevated border rounded-lg pl-3 pr-8 text-xs font-medium focus:outline-none appearance-none cursor-pointer disabled:opacity-50 ${
                isCustomCostType
                  ? "border-stone-900 dark:border-white/40 text-stone-900 dark:text-zinc-50"
                  : "border-stone-200/70 dark:border-white/[0.06] text-stone-500 dark:text-zinc-400"
              }`}
            >
              {COST_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Utility Row: Date Pill + Reimburse Toggle */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="relative">
            <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-stone-100/90 dark:bg-dark-elevated border border-stone-200/70 dark:border-white/[0.08] text-xs font-medium text-stone-700 dark:text-zinc-300 cursor-pointer">
              <Calendar className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500" />
              <span title={formatDateFull(selectedDate || todayStr)}>
                {selectedDate === todayStr
                  ? `Hari ini • ${formatDate(selectedDate)}`
                  : formatDate(selectedDate || todayStr)}
              </span>
            </div>
            <input
              ref={dateInputRef}
              id={isSheet ? "sheet-date-input" : "date-input"}
              name="date"
              type="date"
              required
              value={selectedDate}
              max={todayStr}
              onChange={(e) => setSelectedDate(e.target.value)}
              onClick={(e) => {
                try {
                  (e.target as HTMLInputElement).showPicker?.();
                } catch {
                  // Ignore browsers without showPicker support
                }
              }}
              disabled={isPending}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
          </div>

          <label
            htmlFor={isSheet ? "sheet-reimburse-checkbox" : "reimburse-checkbox"}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-full border text-xs font-medium cursor-pointer select-none transition-colors ${
              isReimbursable
                ? "bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300"
                : "bg-stone-50 dark:bg-dark-elevated border-stone-200/80 dark:border-white/[0.08] text-stone-600 dark:text-zinc-400"
            }`}
          >
            <input
              type="checkbox"
              id={isSheet ? "sheet-reimburse-checkbox" : "reimburse-checkbox"}
              name="is_reimbursable"
              value="true"
              checked={isReimbursable}
              onChange={(e) => setIsReimbursable(e.target.checked)}
              disabled={isPending}
              className="w-3.5 h-3.5 rounded accent-amber-600 cursor-pointer"
            />
            <span>Reimburse</span>
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending}
          onClick={() => {
            if (displayAmount) playTapSound();
          }}
          className="w-full h-12 bg-stone-900 hover:bg-stone-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-sm rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:active:scale-100 mt-1"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <span>Simpan Transaksi</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </section>
  );
}
