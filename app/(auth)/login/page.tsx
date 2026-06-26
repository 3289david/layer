"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { setAuth } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { ToastProvider } from "@/components/ui/Toast";
import { LayersIcon } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      setAuth(data.user, data.token);
      router.push("/");
    } else {
      setError(data.error || "Login failed");
      setLoading(false);
    }
  };

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg flex items-center justify-center p-4">
        {/* Background glow */}
        <div className="fixed inset-0 bg-gradient-glow opacity-50 pointer-events-none" />

        <div className="w-full max-w-sm relative z-10">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/20 border border-primary/30 mb-4 shadow-glow">
              <LayersIcon size={32} className="text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-gradient mb-1">Layer</h1>
            <p className="text-sm text-text-muted">Every place is alive</p>
          </div>

          <div className="glass rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-semibold text-text mb-6">Welcome back</h2>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-sm text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />

              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Sign In
              </Button>
            </form>

            <p className="text-center text-sm text-text-muted mt-4">
              No account?{" "}
              <a href="/register" className="text-primary hover:text-primary-light transition-colors font-medium">
                Create one
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
