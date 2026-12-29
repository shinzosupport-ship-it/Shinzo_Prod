"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/features/auth/AuthShell";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";

export function RegisterFormClient({ googleEnabled }: { googleEnabled: boolean }) {
  const params = useSearchParams();
  const redirect = params.get("redirect") || "/dashboard";

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Registration failed");
      }
      if (json.data.needsEmailVerification) {
        setVerifyNotice(true);
      } else {
        window.location.assign(redirect);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create SHINZO Account"
      subtitle="Register in seconds to add your vehicles and schedule doorstep care."
    >
      {verifyNotice ? (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Check your inbox to verify your email
          </div>
          <p className="text-emerald-800">
            Once confirmed, sign in to access your SHINZO customer portal.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full shinzo-gradient text-white font-semibold"
          >
            Go to Sign In
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <GoogleSignInButton
            redirectTo={redirect}
            label={
              googleEnabled
                ? "Sign up with Google"
                : "Sign up with Google (Setup Required)"
            }
          />

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="uppercase tracking-wider font-mono">or details</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={onSubmit} className="space-y-3.5">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Full Name *
              </label>
              <input
                required
                type="text"
                value={form.fullName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, fullName: e.target.value }))
                }
                placeholder="Aarav Sharma"
                className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Email Address *
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Mobile Number *
              </label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="9876543210"
                className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Password (min 8 chars) *
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                placeholder="Create a strong password"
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
              {loading ? "Creating account..." : "Create Account"}
            </button>

            <p className="text-center text-sm text-[#64748B] pt-1">
              Already registered?{" "}
              <Link
                href={`/login${redirect !== "/dashboard" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
                className="text-[#1D3247] font-semibold hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
