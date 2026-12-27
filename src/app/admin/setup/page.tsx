"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";

export default function AdminSetupPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);
  const [configured, setConfigured] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  useEffect(() => {
    fetch("/api/admin/setup")
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        if (d.hasAdmin) {
          setLocked(true);
          router.replace("/admin/login");
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [router]);

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, setupToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error || "Setup failed." });
        setLoading(false);
        return;
      }

      setFeedback({
        type: "success",
        text: "Administrator account created. Redirecting to login...",
      });
      setTimeout(() => router.push("/admin/login"), 1200);
    } catch {
      setFeedback({ type: "error", text: "Network error during setup." });
      setLoading(false);
    }
  }

  if (checking || locked) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center font-mono text-xs uppercase tracking-[0.16em] text-muted">
        Verifying setup status...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Login
        </Link>

        <div className="bg-surface border border-line rounded-sm p-7 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-sm bg-elevated border border-line flex items-center justify-center text-accent">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              First-Time Admin Setup
            </h1>
            <p className="text-sm text-muted">
              Create the sole administrator account for SATROX AMV. This page locks permanently
              once completed.
            </p>
          </div>

          {!configured && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-sm text-xs text-amber-200 leading-relaxed">
              Server environment variables <code>SUPABASE_SERVICE_ROLE_KEY</code> and{" "}
              <code>ADMIN_SETUP_TOKEN</code> must be configured in your hosting dashboard before
              completing setup.
            </div>
          )}

          <form onSubmit={handleSetup} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="setup-email"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
              >
                Admin Email
              </label>
              <input
                id="setup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="setup-password"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
              >
                Password (min 10 characters)
              </label>
              <input
                id="setup-password"
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
                className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="setup-token"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
              >
                One-Time Setup Token
              </label>
              <input
                id="setup-token"
                type="password"
                required
                value={setupToken}
                onChange={(e) => setSetupToken(e.target.value)}
                placeholder="ADMIN_SETUP_TOKEN from env"
                className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
              />
            </div>

            {feedback && (
              <div
                className={`flex items-start gap-2.5 p-3 rounded-sm text-xs border ${
                  feedback.type === "error"
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                }`}
              >
                {feedback.type === "error" ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-xs font-semibold uppercase tracking-[0.14em] bg-ink text-canvas hover:bg-accent disabled:opacity-60 transition-colors rounded-sm"
            >
              {loading ? "Creating Admin..." : "Create Administrator"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
