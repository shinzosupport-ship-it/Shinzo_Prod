"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  Calendar,
  User,
  ShieldCheck,
  Wrench,
  LogIn,
} from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import type { Profile } from "@/types";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "Plans", href: "/#plans" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About Us", href: "/#about" },
  { label: "FAQ", href: "/#faq" },
];

export function Navbar({ user }: { user?: Profile | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalLink =
    user?.role === "admin"
      ? { href: "/admin", label: "Admin", icon: ShieldCheck }
      : user?.role === "staff"
      ? { href: "/staff", label: "Staff", icon: Wrench }
      : user
      ? { href: "/dashboard", label: "My Account", icon: User }
      : null;

  return (
    <header className="sticky top-0 inset-x-0 z-50 bg-[#0F1F33]/95 backdrop-blur-xl border-b border-white/10 shadow-[0_6px_24px_-8px_rgba(9,20,34,0.45)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[74px] flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0 shrink">
          <ShinzoLogo
            size="sm"
            showSubtitle={true}
            subtitle="Doorstep Vehicle Cleaning"
            inverted={true}
            className="[&_svg]:ring-1 [&_svg]:ring-white/20 [&_svg]:rounded-[8px]"
          />
        </div>

        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-200"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-[#38BDF8] transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-[#38BDF8] after:transition-all hover:after:w-full whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {portalLink ? (
            <Link
              href={portalLink.href}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-medium text-slate-100 transition whitespace-nowrap"
            >
              <portalLink.icon className="w-4 h-4 text-[#38BDF8]" />
              {portalLink.label}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 text-[#38BDF8]" />
              Sign In
            </Link>
          )}
          <Link
            href="/book"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0F1F33] hover:bg-sky-50 text-sm font-bold shadow-[0_6px_18px_-4px_rgba(255,255,255,0.28)] transition hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 text-[#1D3247]" />
            Book Now
          </Link>
        </div>

        {/* Mobile & Tablet Actions */}
        <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/book"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full bg-white text-[#0F1F33] text-[11px] sm:text-xs font-bold shadow-sm hover:bg-sky-50 transition whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-[#1D3247] shrink-0" />
            Book Now
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/15 transition shrink-0"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden absolute top-full inset-x-0 bg-[#0F1F33] border-b border-white/15 px-4 py-5 shadow-2xl"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-3 px-4 rounded-xl text-base font-medium text-slate-100 hover:bg-white/10 hover:text-[#38BDF8] transition"
                >
                  {item.label}
                </Link>
              ))}
              <div className="h-px bg-white/10 my-2" />
              {portalLink ? (
                <Link
                  href={portalLink.href}
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl border border-white/15 bg-white/5 text-white font-semibold"
                >
                  <portalLink.icon className="w-4 h-4 text-[#38BDF8]" />
                  Open {portalLink.label}
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="py-3 text-center rounded-xl border border-white/15 bg-white/5 text-white font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="py-3 text-center rounded-xl border border-white/15 bg-white/10 text-[#38BDF8] font-semibold"
                  >
                    Register
                  </Link>
                </div>
              )}
              <Link
                href="/book"
                onClick={() => setMobileOpen(false)}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white text-[#0F1F33] font-bold"
              >
                <Calendar className="w-4 h-4" />
                Book Now
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
