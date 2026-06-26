"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { setAuth } from "@/hooks/useAuth";
import { ToastProvider } from "@/components/ui/Toast";
import { LayersIcon } from "@/components/ui/Icons";

const INTERESTS_LIST = ["Photography", "Hiking", "Coffee", "Gaming", "Music", "Fitness", "Food", "Art", "Tech", "Books", "Travel", "Sports", "Study", "Startup", "Running"];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", username: "", name: "", password: "" });
  const [interests, setInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);

  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const toggleInterest = (i: string) => {
    setInterests((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, interests }),
    });

    const data = await res.json();

    if (res.ok) {
      setAuth(data.user, data.token);
      router.push("/");
    } else {
      setError(data.error || "Registration failed");
      setLoading(false);
    }
  };

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-gradient-glow opacity-50 pointer-events-none" />

        <div className="w-full max-w-sm relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/20 border border-primary/30 mb-4 shadow-glow">
              <LayersIcon size={32} className="text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-gradient mb-1">Layer</h1>
            <p className="text-sm text-text-muted">Join the world's living map</p>
          </div>

          <div className="glass rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-2 mb-6">
              {[1, 2].map((s) => (
                <div key={s} className={`flex-1 h-1 rounded-full transition-all ${step >= s ? "bg-primary" : "bg-bg-elevated"}`} />
              ))}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-sm text-red-400">{error}</div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-text mb-2">Create your account</h2>
                <Input label="Full Name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Jane Smith" required />
                <Input label="Username" value={form.username} onChange={(e) => update("username", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="janedoe" required />
                <Input label="Email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="jane@example.com" required />
                <Input label="Password" type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Min. 8 characters" required minLength={8} />
                <Button
                  className="w-full" size="lg"
                  onClick={() => {
                    if (!form.name || !form.username || !form.email || form.password.length < 8) {
                      setError("Please fill all fields correctly");
                      return;
                    }
                    setError(null);
                    setStep(2);
                  }}
                >
                  Continue
                </Button>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-text mb-1">Pick your interests</h2>
                  <p className="text-xs text-text-muted mb-4">We'll connect you with nearby people who share them.</p>
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS_LIST.map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleInterest(i)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                          interests.includes(i)
                            ? "bg-primary text-white shadow-glow-sm"
                            : "bg-bg-elevated border border-bg-border text-text-muted hover:text-text"
                        }`}
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                </div>
                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Join Layer
                </Button>
                <button type="button" onClick={() => setStep(1)} className="w-full text-sm text-text-muted hover:text-text transition-colors">
                  Back
                </button>
              </form>
            )}

            <p className="text-center text-sm text-text-muted mt-4">
              Already have an account?{" "}
              <a href="/login" className="text-primary hover:text-primary-light transition-colors font-medium">Sign in</a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
