"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Layers, CalendarPlus, ClipboardList, User } from "lucide-react";
import type { Profile } from "@/types";

export function MobileBottomNav({ user }: { user?: Profile | null }) {
  const pathname = usePathname();

  // Hide inside dedicated staff/admin consoles where custom tabs live
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/staff")) {
    return null;
  }

  const accountHref = user
    ? user.role === "admin"
      ? "/admin"
      : user.role === "staff"
      ? "/staff"
      : "/dashboard"
    : "/login";

  const items = [
    { label: "Home", href: "/#home", icon: Home, active: pathname === "/" },
    { label: "Plans", href: "/#plans", icon: Layers, active: false },
    {
      label: "Book Now",
      href: "/book",
      icon: CalendarPlus,
      active: pathname === "/book",
      primary: true,
    },
    {
      label: "Bookings",
      href: user ? "/dashboard" : "/login?redirect=/dashboard",
      icon: ClipboardList,
      active: pathname === "/dashboard",
    },
    {
      label: user ? "Profile" : "Sign In",
      href: accountHref,
      icon: User,
      active: pathname === "/login" || pathname === "/register",
    },
  ];

  return (
    <nav
      aria-label="Mobile App Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,31,51,0.09)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1 max-w-lg mx-auto">
        {items.map((item) => {
          if (item.primary) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-4"
              >
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0EA5E9] to-[#1D3247] shadow-[0_8px_20px_-4px_rgba(14,165,233,0.55)] flex items-center justify-center text-white">
                  <item.icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-[#0F1F33] mt-1 whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition ${
                item.active
                  ? "text-[#0284C7]"
                  : "text-slate-500 hover:text-[#0F1F33]"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold whitespace-nowrap">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
