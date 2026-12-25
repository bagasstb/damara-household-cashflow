"use client";

import { useEffect } from "react";
import { CheckCircle2, Trash2, X } from "lucide-react";

export type ToastType = "success" | "delete" | "error";

interface ToastProps {
  message: string;
  type: ToastType;
  onDismiss: () => void;
}

const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
  delete: <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />,
  error: <X className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />,
};

const BG: Record<ToastType, string> = {
  success: "bg-white/95 dark:bg-dark-surface/95 border-stone-200 dark:border-white/10",
  delete: "bg-white/95 dark:bg-dark-surface/95 border-rose-200 dark:border-rose-500/30",
  error: "bg-white/95 dark:bg-dark-surface/95 border-rose-200 dark:border-rose-500/30",
};

const TEXT: Record<ToastType, string> = {
  success: "text-stone-900 dark:text-zinc-50",
  delete: "text-rose-700 dark:text-rose-300",
  error: "text-rose-700 dark:text-rose-300",
};

export function Toast({ message, type, onDismiss }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 2500);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div
      className={`fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border backdrop-blur-md max-w-[calc(100vw-2rem)] ${BG[type]}`}
    >
      {ICONS[type]}
      <span className={`text-sm font-semibold ${TEXT[type]}`}>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup notifikasi"
        className="ml-1 text-stone-400 hover:text-stone-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
