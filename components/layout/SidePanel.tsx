"use client";
import { clsx } from "clsx";
import { useRef, useEffect } from "react";

interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  side?: "right" | "left";
  width?: string;
}

export default function SidePanel({ open, onClose, children, side = "right", width = "400px" }: SidePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  return (
    <div className={clsx("fixed inset-0 z-30 pointer-events-none", open && "pointer-events-auto")}>
      {/* Backdrop */}
      <div
        className={clsx(
          "absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={clsx(
          "absolute top-0 bottom-0 glass-dark border-bg-border transition-transform duration-300 ease-out flex flex-col",
          side === "right" ? "right-0 border-l" : "left-0 border-r",
          open
            ? "translate-x-0"
            : side === "right"
            ? "translate-x-full"
            : "-translate-x-full"
        )}
        style={{ width: `min(${width}, 100vw)` }}
      >
        {children}
      </div>
    </div>
  );
}
