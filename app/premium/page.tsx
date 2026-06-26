"use client";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import { ToastProvider, toast } from "@/components/ui/Toast";
import { ArrowLeftIcon, CrownIcon, CheckIcon, LayersIcon, ZapIcon, ShieldIcon, SparkleIcon } from "@/components/ui/Icons";

const FEATURES = [
  { icon: <ZapIcon size={18} />, label: "Extended circles", desc: "Create circles that last up to 7 days" },
  { icon: <SparkleIcon size={18} />, label: "Custom AR themes", desc: "Unlock exclusive AR note colors and effects" },
  { icon: <ShieldIcon size={18} />, label: "Verified badge", desc: "Show you're a trusted Layer member" },
  { icon: <LayersIcon size={18} />, label: "Priority presence", desc: "Always shown first in place feeds" },
  { icon: <CrownIcon size={18} />, label: "Premium profile", desc: "Custom profile banner and gradient" },
];

export default function PremiumPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (!user) { window.location.href = "/login"; return; }
    setLoading(true);

    const res = await fetch("/api/payments/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({}),
    });

    if (res.ok) {
      const { url } = await res.json();
      window.location.href = url;
    } else {
      toast("Failed to start checkout. Please try again.", "error");
    }
    setLoading(false);
  };

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg">
        <div className="fixed top-0 inset-x-0 z-40 glass-dark border-b border-bg-border p-4 flex items-center gap-3">
          <a href="/" className="p-1.5 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-text transition-colors">
            <ArrowLeftIcon size={18} />
          </a>
          <span className="text-sm font-semibold text-text">Layer Premium</span>
        </div>

        <div className="pt-24 pb-20 px-4 max-w-md mx-auto">
          {/* Hero */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-500/30 to-primary/30 border border-amber-500/30 mb-6 shadow-glow">
              <CrownIcon size={40} className="text-accent-amber" />
            </div>
            <h1 className="text-3xl font-bold mb-2">
              <span className="text-gradient">Layer</span>
              <span className="text-accent-amber"> Premium</span>
            </h1>
            <p className="text-text-muted text-sm leading-relaxed">
              Unlock the full potential of every place you visit.
            </p>
          </div>

          {/* Features */}
          <div className="space-y-3 mb-8">
            {FEATURES.map(({ icon, label, desc }) => (
              <div key={label} className="flex items-start gap-4 p-4 rounded-xl bg-bg-elevated border border-bg-border">
                <div className="w-10 h-10 rounded-xl bg-accent-amber/20 flex items-center justify-center text-accent-amber shrink-0">
                  {icon}
                </div>
                <div>
                  <p className="font-semibold text-sm text-text">{label}</p>
                  <p className="text-xs text-text-muted mt-0.5">{desc}</p>
                </div>
                <CheckIcon size={16} className="text-accent-green ml-auto shrink-0 mt-1" />
              </div>
            ))}
          </div>

          {/* Pricing */}
          <div className="glass rounded-2xl p-6 mb-6 border border-accent-amber/20">
            <div className="text-center">
              <p className="text-4xl font-bold text-text mb-1">$4.99<span className="text-lg text-text-muted">/mo</span></p>
              <p className="text-sm text-text-muted">Cancel anytime</p>
            </div>
          </div>

          <Button
            size="lg"
            className="w-full bg-gradient-to-r from-accent-amber to-primary border-0 shadow-glow"
            loading={loading}
            onClick={handleCheckout}
          >
            <CrownIcon size={18} />
            {user ? "Get Premium — $4.99/mo" : "Sign in to get Premium"}
          </Button>

          <p className="text-xs text-text-subtle text-center mt-4">
            Powered by Polar.sh · Secure payment
          </p>
        </div>
      </div>
    </>
  );
}
