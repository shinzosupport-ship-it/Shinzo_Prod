import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";

export function AuthShell({
  title,
  subtitle,
  children,
  badge = "Customer Portal",
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <ShinzoLogo size="sm" showSubtitle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F2F5F9] border border-slate-200 text-xs sm:text-sm font-semibold text-[#1D3247] hover:border-[#1D3247]/40 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-[0_18px_45px_-20px_rgba(16,5,29,0.12)] p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-widest bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
              {badge}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A]">
              {title}
            </h1>
            <p className="text-sm text-[#64748B]">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500">
        SHINZO Doorstep Auto Cleaning · Shine Wherever You Go.
      </footer>
    </div>
  );
}
