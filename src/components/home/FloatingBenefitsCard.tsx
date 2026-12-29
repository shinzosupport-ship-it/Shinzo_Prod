"use client";

import React from "react";
import { Droplets, CalendarCheck2, Home, ShieldCheck } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const BENEFITS = [
  {
    icon: Droplets,
    title: "Waterless Cleaning",
    subtitle: "Eco-friendly cleaning",
  },
  {
    icon: CalendarCheck2,
    title: "12 Visits / Month",
    subtitle: "Regular, consistent care",
  },
  {
    icon: Home,
    title: "Doorstep Service",
    subtitle: "At your home or office",
  },
  {
    icon: ShieldCheck,
    title: "Trusted & Professional",
    subtitle: "Quality vehicle care",
  },
];

export function FloatingBenefitsCard() {
  return (
    <section
      aria-label="Key SHINZO Benefits"
      className="relative z-20 -mt-7 sm:-mt-12 lg:-mt-14 px-3 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <RevealBlock y={10}>
          <div className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/85 shadow-[0_22px_50px_-14px_rgba(15,31,51,0.14)] overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map((item, idx) => (
                <div
                  key={item.title}
                  className={`flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 p-3.5 sm:p-5 lg:p-6 transition hover:bg-[#F5FAFF] min-w-0 border-slate-200/80 ${
                    idx % 2 === 0 ? "border-r lg:border-r" : "lg:border-r"
                  } ${idx === 3 ? "lg:border-r-0" : ""} ${
                    idx < 2 ? "border-b lg:border-b-0" : ""
                  }`}
                >
                  <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#EFF6FF] border border-[#BAE6FD] flex items-center justify-center shrink-0 text-[#0284C7]">
                    <item.icon className="w-4 h-4 sm:w-6 sm:h-6 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-xs sm:text-[15px] text-[#0F1F33] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-[11px] sm:text-[13px] text-slate-500 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
