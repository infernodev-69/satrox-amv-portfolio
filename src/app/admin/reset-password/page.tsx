"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setFeedback({ type: "error", text: "Passwords do not match." });
      return;
    }

    setLoading(true);
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setFeedback({ type: "error", text: error.message });
      setLoading(false);
      return;
    }

    setFeedback({
      type: "success",
      text: "Password updated successfully. Redirecting to dashboard...",
    });
    setTimeout(() => router.push("/admin"), 1200);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-surface border border-line rounded-sm p-7 md:p-8 space-y-6">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-sm bg-elevated border border-line flex items-center justify-center text-accent">
            <KeyRound className="w-4 h-4" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Set New Password</h1>
          <p className="text-sm text-muted">
            Enter your new administrator password below.
          </p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
            >
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
            >
              Confirm Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={10}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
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
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="pt-2 border-t border-line text-right">
          <Link href="/admin/login" className="text-xs font-mono text-muted hover:text-ink">
            Return to login
          </Link>
        </div>
      </div>
    </div>
  );
}
