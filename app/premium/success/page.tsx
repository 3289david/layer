"use client";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { CrownIcon, CheckCircleIcon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import { ToastProvider, toast } from "@/components/ui/Toast";

export default function PremiumSuccessPage() {
  const { refetch } = useAuth();

  useEffect(() => {
    refetch().then(() => toast("Welcome to Layer Premium!", "success"));
  }, [refetch]);

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg flex items-center justify-center p-6">
        <div className="text-center space-y-6 max-w-sm">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-500/30 to-primary/30 border border-amber-500/30 shadow-glow mx-auto">
            <CheckCircleIcon size={48} className="text-accent-green" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-text mb-2">You're Premium!</h1>
            <p className="text-text-muted">All premium features are now unlocked. Explore the world in full.</p>
          </div>
          <a href="/">
            <Button size="lg" className="w-full">
              <CrownIcon size={18} />
              Start exploring
            </Button>
          </a>
        </div>
      </div>
    </>
  );
}
