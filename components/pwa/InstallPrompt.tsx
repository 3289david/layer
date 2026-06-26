"use client";
import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import { LayersIcon, CloseIcon } from "@/components/ui/Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export default function InstallPrompt() {
  const [show, setShow] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      || (window.navigator as any).standalone === true;

    if (isStandalone) { setInstalled(true); return; }

    const isDismissed = localStorage.getItem("layer_install_dismissed");
    if (isDismissed) return;

    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      setShow(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setInstalled(true));

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    deferredPrompt = null;
    setShow(false);
  };

  const handleDismiss = () => {
    localStorage.setItem("layer_install_dismissed", "1");
    setShow(false);
  };

  if (!show || installed) return null;

  return (
    <div className="fixed bottom-20 inset-x-4 z-50 glass rounded-2xl p-4 shadow-2xl border border-primary/30 animate-slide-up">
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center shrink-0">
          <LayersIcon size={24} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-text text-sm">Install Layer</p>
          <p className="text-xs text-text-muted mt-0.5">Add to your home screen for the full experience — no App Store needed.</p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" className="flex-1" onClick={handleInstall}>
              Install App
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDismiss}>
              Not now
            </Button>
          </div>
        </div>
        <button onClick={handleDismiss} className="text-text-muted hover:text-text transition-colors">
          <CloseIcon size={16} />
        </button>
      </div>
    </div>
  );
}
