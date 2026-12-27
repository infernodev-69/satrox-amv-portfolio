"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    urlError === "unauthorized"
      ? { type: "error", text: "This account is not authorized as an administrator." }
      : null
  );

  useEffect(() => {
    fetch("/api/admin/setup")
      .then((r) => r.json())
      .then((d) => setHasAdmin(Boolean(d.hasAdmin)))
      .catch(() => setHasAdmin(true));
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      setFeedback({ type: "error", text: error?.message || "Invalid credentials." });
      setLoading(false);
      return;
    }

    const { data: adminRow } = await supabase
      .from("admin_users")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      setFeedback({ type: "error", text: "This account does not have admin access." });
      setLoading(false);
      return;
    }

    router.push(nextPath);
    router.refresh();
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/admin/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

    if (error) {
      setFeedback({ type: "error", text: error.message });
    } else {
      setFeedback({
        type: "success",
        text: "If an account exists for that email, a password reset link has been sent.",
      });
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Portfolio
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Admin Access
          </span>
        </div>

        <div className="bg-surface border border-line rounded-sm p-7 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-sm bg-elevated border border-line flex items-center justify-center text-accent">
              <Lock className="w-4 h-4" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {mode === "login" ? "SATROX AMV Studio" : "Reset Admin Password"}
            </h1>
            <p className="text-sm text-muted">
              {mode === "login"
                ? "Sign in with your administrator email and password."
                : "Enter your admin email to receive a password recovery link."}
            </p>
          </div>

          {hasAdmin === false && (
            <div className="p-3.5 bg-accent/10 border border-accent/30 rounded-sm text-xs text-ink space-y-2">
              <p>No administrator account has been configured yet.</p>
              <Link
                href="/admin/setup"
                className="inline-block font-mono uppercase tracking-[0.14em] text-accent underline"
              >
                Complete First-Time Setup →
              </Link>
            </div>
          )}

          <form
            onSubmit={mode === "login" ? handleLogin : handleForgotPassword}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
              />
            </div>

            {mode === "login" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
                />
              </div>
            )}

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
              {loading
                ? "Processing..."
                : mode === "login"
                ? "Sign In"
                : "Send Recovery Link"}
            </button>
          </form>

          <div className="pt-2 border-t border-line flex justify-end">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "forgot" : "login");
                setFeedback(null);
              }}
              className="text-xs font-mono text-muted hover:text-accent transition-colors"
            >
              {mode === "login" ? "Forgot password?" : "Back to sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <LoginForm />
    </Suspense>
  );
}
