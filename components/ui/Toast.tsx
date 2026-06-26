"use client";
import { useState, useEffect, useCallback } from "react";
import { clsx } from "clsx";
import { CheckCircleIcon, XCircleIcon, InfoIcon, CloseIcon } from "./Icons";

interface Toast {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

let addToast: (toast: Omit<Toast, "id">) => void = () => {};

export function toast(message: string, type: Toast["type"] = "info") {
  addToast({ message, type });
}

export function ToastProvider() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    addToast = (t) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { ...t, id }]);
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4000);
    };
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 z-[100] flex flex-col gap-2 items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={clsx(
            "flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border animate-slide-up text-sm font-medium max-w-xs",
            t.type === "success" && "bg-emerald-900/90 border-emerald-700/50 text-emerald-100",
            t.type === "error" && "bg-red-900/90 border-red-700/50 text-red-100",
            t.type === "info" && "bg-bg-elevated border-bg-border text-text"
          )}
        >
          {t.type === "success" && <CheckCircleIcon size={16} className="text-emerald-400 shrink-0" />}
          {t.type === "error" && <XCircleIcon size={16} className="text-red-400 shrink-0" />}
          {t.type === "info" && <InfoIcon size={16} className="text-primary shrink-0" />}
          <span>{t.message}</span>
          <button onClick={() => remove(t.id)} className="ml-2 text-current opacity-60 hover:opacity-100">
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
