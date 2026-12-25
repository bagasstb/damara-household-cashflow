"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, X } from "lucide-react";
import QuickEntryForm from "./QuickEntryForm";

interface MobileQuickEntryProps {
  activeCycleId?: string;
}

export default function MobileQuickEntry({ activeCycleId }: MobileQuickEntryProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!activeCycleId) return null;

  return (
    <>
      {/* Single Floating Apple iOS 26 Liquid Glass Pill (< lg) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Catat Pengeluaran"
        className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 liquid-glass rounded-full h-14 pl-2.5 pr-5 flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
      >
        <span className="w-9 h-9 rounded-full bg-stone-900 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </span>
        <span className="text-sm font-semibold text-stone-900 dark:text-zinc-50 tracking-tight">
          Catat Pengeluaran
        </span>
      </button>

      {/* Bottom Sheet Portal */}
      {mounted &&
        open &&
        createPortal(
          <div
            style={{ position: "fixed", inset: 0, zIndex: 9999 }}
            className="lg:hidden flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Catat Pengeluaran"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            <div className="relative w-full max-w-lg rounded-t-3xl bg-white dark:bg-dark-surface border-t border-stone-200 dark:border-white/10 max-h-[92vh] overflow-y-auto shadow-2xl px-5 pt-2.5 pb-8">
              {/* Drag Handle */}
              <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-zinc-700 mx-auto mb-4" />

              {/* Sheet Header */}
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-zinc-50 leading-none">
                    Catat Pengeluaran
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 leading-none">
                    Input cepat • Sinkron ke Google Sheet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup"
                  className="w-8 h-8 rounded-full bg-stone-100 dark:bg-dark-elevated text-stone-600 dark:text-zinc-300 flex items-center justify-center hover:bg-stone-200 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <QuickEntryForm
                activeCycleId={activeCycleId}
                variant="sheet"
                onSuccess={() => setOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
