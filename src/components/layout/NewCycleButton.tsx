"use client";

import { useState, useTransition, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Plus, X, CalendarRange, Loader2, CheckCircle2, Copy, ChevronRight } from "lucide-react";
import { createCycle } from "@/lib/actions";

const MONTHS_ID = ["JAN","FEB","MAR","APR","MEI","JUN","JUL","AGU","SEP","OKT","NOV","DES"];
const MONTHS_LONG = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function generateCycleName(month: number, year: number): string {
  return `${MONTHS_LONG[month - 1].toUpperCase()} ${year}`;
}

/** Returns "YYYY-MM" strings for months that already have a cycle */
function getOccupiedMonths(cycles: { start_date: string; end_date: string }[]): Set<string> {
  const occupied = new Set<string>();
  cycles.forEach((c) => {
    // Each cycle represents Month B (the month of its end_date)
    if (c.end_date) {
      const [ey, em] = c.end_date.split("-");
      occupied.add(`${ey}-${em}`);
    }
  });
  return occupied;
}

/** Build list of next 12 months from today */
function getNext12Months(): { year: number; month: number; key: string }[] {
  const result = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1; // 1-indexed
    const key = `${year}-${String(month).padStart(2, "0")}`;
    result.push({ year, month, key });
  }
  return result;
}

interface NewCycleModalProps {
  onClose: () => void;
  cycles: { id: string; name: string; start_date: string; end_date: string }[];
}

function NewCycleModal({ onClose, cycles }: NewCycleModalProps) {
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [selected, setSelected] = useState<{ year: number; month: number } | null>(null);
  const [gid, setGid] = useState("");
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();

  const occupiedMonths = getOccupiedMonths(cycles);
  const next12 = getNext12Months().filter((m) => !occupiedMonths.has(m.key));

  function getDates(year: number, month: number): { start: string; end: string; name: string } {
    // Window: 25th of month A (previous month) to 24th of month B (selected cycle month)
    const yearA = month === 1 ? year - 1 : year;
    const monthA = month === 1 ? 12 : month - 1;

    const start = `${yearA}-${String(monthA).padStart(2, "0")}-25`;
    const end = `${year}-${String(month).padStart(2, "0")}-24`;

    return { start, end, name: generateCycleName(month, year) };
  }

  const preview = selected ? getDates(selected.year, selected.month) : null;

  const handleConfirm = () => {
    if (!preview) return;
    startTransition(async () => {
      try {
        const { cycleId } = await createCycle({
          name: preview.name,
          start_date: preview.start,
          end_date: preview.end,
          savings_target: 0,
          gid: gid.trim() || undefined,
        });
        setSuccess(true);
        setTimeout(() => {
          onClose();
          router.push(`/?cycle=${cycleId}`);
          router.refresh();
        }, 1200);
      } catch (err) {
        console.error(err);
      }
    });
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 9999 }}
      className="flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => !isPending && onClose()}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-sm bg-white dark:bg-dark-surface rounded-2xl shadow-2xl border border-stone-200 dark:border-white/10 flex flex-col overflow-hidden"
        style={{ maxHeight: "90vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-stone-100 dark:border-white/[0.08] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-stone-100 dark:bg-dark-elevated rounded-xl flex items-center justify-center">
              <CalendarRange className="w-4 h-4 text-stone-700 dark:text-zinc-200" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-stone-900 dark:text-zinc-50">
                {confirming ? "Konfirmasi Cycle" : "Pilih Bulan"}
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                {confirming
                  ? "Cek detail cycle sebelum dibuat"
                  : "Bulan yang sudah ada tidak ditampilkan"}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (confirming) { setConfirming(false); return; }
              if (!isPending) onClose();
            }}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 dark:bg-dark-elevated hover:bg-stone-200 dark:hover:bg-white/10 transition-colors cursor-pointer text-stone-600 dark:text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-5 overflow-y-auto flex-1">
          {!confirming ? (
            <>
              {next12.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm font-medium text-stone-500 dark:text-zinc-400">
                    Semua bulan 12 bulan ke depan sudah punya cycle.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {next12.map((m) => {
                    const isSelected = selected?.year === m.year && selected?.month === m.month;
                    return (
                      <button
                        key={m.key}
                        onClick={() => setSelected({ year: m.year, month: m.month })}
                        className={`flex flex-col items-center justify-center gap-0.5 py-3 rounded-xl border font-semibold transition-colors cursor-pointer
                          ${isSelected
                            ? "bg-stone-900 border-stone-900 text-white dark:bg-white dark:border-white dark:text-black"
                            : "bg-stone-50 dark:bg-dark-elevated border-stone-200/80 dark:border-white/[0.08] text-stone-800 dark:text-zinc-200 hover:border-stone-400 dark:hover:border-white/25"
                          }`}
                      >
                        <span className="text-sm tracking-tight">{MONTHS_ID[m.month - 1]}</span>
                        <span className={`text-xs font-mono ${isSelected ? "opacity-75" : "text-stone-500 dark:text-zinc-400"}`}>
                          {m.year}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Preview pill */}
              {selected && preview && (
                <div className="mt-4 p-3.5 bg-stone-50 dark:bg-dark-elevated rounded-xl border border-stone-200/80 dark:border-white/[0.08] space-y-1">
                  <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Preview Cycle</p>
                  <p className="text-sm font-bold text-stone-900 dark:text-zinc-50">{preview.name}</p>
                  <p className="text-xs font-mono text-stone-600 dark:text-zinc-300">
                    {preview.start} → {preview.end}
                  </p>
                </div>
              )}

              {/* GID Input */}
              {selected && (
                <div className="mt-3 space-y-1.5">
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-300">
                    Google Sheet Tab GID (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 1119479481"
                    value={gid}
                    onChange={(e) => setGid(e.target.value)}
                    className="w-full h-11 bg-stone-50 dark:bg-dark-elevated border border-stone-200 dark:border-white/10 rounded-xl px-3.5 text-sm font-mono text-stone-900 dark:text-zinc-50 focus:outline-none focus:border-stone-500 dark:focus:border-white/30 placeholder:text-stone-400 dark:placeholder:text-zinc-500"
                  />
                  <p className="text-xs text-stone-500 dark:text-zinc-400">
                    Didapat dari URL tab Sheet (<span className="font-mono">...&gid=...</span>)
                  </p>
                </div>
              )}

              {/* Budget copy notice */}
              {selected && (
                <div className="mt-3 flex items-start gap-2.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 rounded-xl px-3.5 py-2.5">
                  <Copy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed">
                    Budget limits dari cycle sebelumnya akan otomatis disalin.
                  </p>
                </div>
              )}

              {/* Next button */}
              <button
                onClick={() => setConfirming(true)}
                disabled={!selected}
                className="mt-4 w-full h-11 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer bg-stone-900 hover:bg-stone-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Lanjut <ChevronRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            /* ── Confirmation screen ── */
            <div className="space-y-4">
              <div className="space-y-3">
                <div className="p-4 bg-stone-50 dark:bg-dark-elevated rounded-xl border border-stone-200/80 dark:border-white/[0.08] space-y-2.5">
                  <div>
                    <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-0.5">Nama Cycle</p>
                    <p className="text-base font-bold text-stone-900 dark:text-zinc-50">{preview?.name}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-stone-200/80 dark:border-white/[0.08]">
                    <div>
                      <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-0.5">Start</p>
                      <p className="text-xs font-mono font-semibold text-stone-800 dark:text-zinc-200">{preview?.start}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-0.5">End</p>
                      <p className="text-xs font-mono font-semibold text-stone-800 dark:text-zinc-200">{preview?.end}</p>
                    </div>
                  </div>
                  {gid && (
                    <div className="pt-2.5 border-t border-stone-200/80 dark:border-white/[0.08]">
                      <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 mb-0.5">Google Sheet GID</p>
                      <p className="text-xs font-mono font-semibold text-stone-800 dark:text-zinc-200">{gid}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 rounded-xl px-3.5 py-2.5">
                  <Copy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed">
                    Budget limits dari cycle sebelumnya akan otomatis disalin.
                  </p>
                </div>
              </div>

              <button
                onClick={handleConfirm}
                disabled={isPending || success}
                className={`w-full h-11 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer
                  ${success
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-900 hover:bg-stone-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black disabled:opacity-60"
                  }`}
              >
                {success ? (
                  <><CheckCircle2 className="w-4 h-4" /> Cycle Dibuat!</>
                ) : isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Membuat...</>
                ) : (
                  <><Plus className="w-4 h-4" /> Buat Cycle</>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface NewCycleButtonProps {
  cycles?: { id: string; name: string; start_date: string; end_date: string }[];
}

export default function NewCycleButton({ cycles = [] }: NewCycleButtonProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/10 hover:bg-stone-100 dark:hover:bg-dark-elevated text-stone-600 dark:text-zinc-300 transition-colors cursor-pointer"
        title="New Cycle"
        aria-label="New Cycle"
      >
        <Plus className="w-4 h-4" />
      </button>

      {mounted && open && createPortal(
        <NewCycleModal onClose={() => setOpen(false)} cycles={cycles} />,
        document.body
      )}
    </>
  );
}
