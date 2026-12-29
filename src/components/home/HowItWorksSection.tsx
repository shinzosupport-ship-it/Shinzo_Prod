"use client";

import React from "react";
import { Layers, CalendarClock, Sparkles, ChevronRight } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Choose a Plan",
    desc: "Select Car, Bike or Combo subscription.",
  },
  {
    step: "02",
    icon: CalendarClock,
    title: "Book Your Slot",
    desc: "Pick your preferred dates and time.",
  },
  {
    step: "03",
    icon: Sparkles,
    title: "We Clean at Your Doorstep",
    desc: "Our team arrives and keeps your vehicle shining.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-24 bg-[#F0F7FF]/70 border-y border-slate-200/75"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-[#BAE6FD] text-xs font-semibold uppercase tracking-[0.18em] text-[#0369A1]">
            Simple Process
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1F33] mt-3">
            How <span className="text-[#0284C7]">SHINZO</span> Works
          </h2>
          <p className="text-slate-600 text-base sm:text-lg mt-2.5">
            Get your vehicle cleaned in just 3 simple steps.
          </p>
        </RevealBlock>

        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-6 items-start">
          {/* Desktop Dotted Connectors with Arrows */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center justify-center absolute top-12 left-[24%] right-[55%] pointer-events-none"
          >
            <div className="w-full border-t-2 border-dashed border-[#7DD3FC]" />
            <ChevronRight className="w-5 h-5 text-[#0284C7] -ml-1.5 shrink-0" />
          </div>
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center justify-center absolute top-12 left-[57%] right-[22%] pointer-events-none"
          >
            <div className="w-full border-t-2 border-dashed border-[#7DD3FC]" />
            <ChevronRight className="w-5 h-5 text-[#0284C7] -ml-1.5 shrink-0" />
          </div>

          {STEPS.map((item, idx) => (
            <RevealBlock key={item.step} delay={idx * 0.08}>
              <div className="relative flex lg:flex-col items-start lg:items-center lg:text-center gap-5 lg:gap-5 bg-white lg:bg-transparent p-5 lg:p-4 rounded-2xl lg:rounded-none border lg:border-0 border-slate-200/80 shadow-sm lg:shadow-none">
                {/* Circular Light-Blue Icon + Numbered Indicator */}
                <div className="relative shrink-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full bg-[#E0F2FE] border-4 border-white shadow-[0_12px_28px_-8px_rgba(2,132,199,0.28)] flex items-center justify-center text-[#0284C7]">
                    <item.icon className="w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 stroke-[1.8]" />
                  </div>
                  <span className="absolute -top-1 -right-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0F1F33] text-white font-mono text-xs font-bold flex items-center justify-center border-2 border-white shadow-sm">
                    {item.step}
                  </span>
                </div>

                {/* Vertical Dotted Connector on Mobile */}
                {idx < STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="lg:hidden absolute left-[52px] sm:left-[60px] -bottom-8 h-8 border-l-2 border-dashed border-[#7DD3FC]"
                  />
                )}

                <div className="space-y-1.5 pt-1 lg:pt-0">
                  <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#0284C7]">
                    Step {item.step}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F1F33]">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xs lg:mx-auto">
                    {item.desc}
                  </p>
                </div>
              </div>
            </RevealBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
