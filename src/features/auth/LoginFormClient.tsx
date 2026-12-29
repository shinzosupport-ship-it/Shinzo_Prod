"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, ArrowRight, Info } from "lucide-react";
import { AuthShell } from "@/features/auth/AuthShell";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";

export function LoginFormClient({ googleEnabled }: { googleEnabled: boolean }) {
  const params = useSearchParams();
  const redirect = params.get("redirect") || "/dashboard";
  const urlError = params.get("error");
  const googleSetupNeeded = params.get("google_setup") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(urlError);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Sign in failed");
      }
      const role = json.data.user.role;
      const target =
        role === "admin" ? "/admin" : role === "staff" ? "/staff" : redirect;
      window.location.assign(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Sign in to manage your vehicles, schedules, and SHINZO bookings."
    >
      <div className="space-y-4">
        {googleSetupNeeded && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Google Sign-In requires{" "}
              <code className="font-mono font-semibold">GOOGLE_CLIENT_ID</code>{" "}
              and{" "}
              <code className="font-mono font-semibold">
                GOOGLE_CLIENT_SECRET
              </code>{" "}
              (or Supabase Google OAuth) in <code className="font-mono">.env.local</code>. You can sign in with email & password below right now.
            </span>
          </div>
        )}

        <GoogleSignInButton
          redirectTo={redirect}
          label={
            googleEnabled
              ? "Continue with Google"
              : "Continue with Google (Setup Required)"
          }
        />

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="uppercase tracking-wider font-mono">or email</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
              Email Address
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#1D3247]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#1D3247] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-full shinzo-gradient shinzo-glow font-semibold text-white hover:brightness-105 transition disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="text-center text-sm text-[#64748B] pt-1">
            New to SHINZO?{" "}
            <Link
              href={`/register${redirect !== "/dashboard" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
              className="text-[#1D3247] font-semibold hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </AuthShell>
  );
}
