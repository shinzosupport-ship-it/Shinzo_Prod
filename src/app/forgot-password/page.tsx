"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { AuthShell } from "@/features/auth/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    message: string;
    localResetUrl?: string;
  } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to initiate reset");
      }
      setResult(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset Your Password"
      subtitle="Enter your registered email address to receive a password reset link."
    >
      {result ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <MailCheck className="w-5 h-5 text-emerald-600" />
              Reset Instructions Ready
            </div>
            <p className="text-emerald-800">{result.message}</p>
            {result.localResetUrl && (
              <Link
                href={result.localResetUrl}
                className="inline-block mt-2 px-4 py-2 rounded-full shinzo-gradient text-white font-semibold text-xs"
              >
                Open Reset Password Page →
              </Link>
            )}
          </div>
          <Link
            href="/login"
            className="block text-center text-sm font-semibold text-[#1D3247] hover:underline"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
              Registered Email *
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-full shinzo-gradient font-semibold text-white disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Send Reset Link
          </button>
          <p className="text-center text-sm">
            <Link href="/login" className="text-[#1D3247] font-semibold hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
