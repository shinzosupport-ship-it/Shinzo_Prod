"use client";

import React from "react";
import Image from "next/image";
import { CheckCircle2, Leaf, CalendarCheck, Home, Shield, Clock } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const BENEFITS = [
  {
    icon: Home,
    title: "Cleaning at your doorstep",
    desc: "Our trained specialists service your vehicle right in your home or apartment parking slot.",
  },
  {
    icon: CheckCircle2,
    title: "Consistent maintenance",
    desc: "Scheduled 3x-weekly visits keep dust, bird droppings, and haze from bonding to your paint.",
  },
  {
    icon: Leaf,
    title: "Eco-friendly & waterless",
    desc: "Save hundreds of litres of water every month with high-lubricity polymer mist.",
  },
  {
    icon: Shield,
    title: "Paint-safe products",
    desc: "Zero harsh detergents or dirty rag wipes — dedicated plush microfibers protect your clear coat.",
  },
  {
    icon: Clock,
    title: "No trips to a car wash",
    desc: "Skip weekend queues, fuel burn, and drop-off delays altogether.",
  },
  {
    icon: CalendarCheck,
    title: "Flexible scheduling",
    desc: "Out of town or busy? Skip or reschedule any upcoming cleaning in seconds.",
  },
];

export function WhatIsShinzoSection() {
  return (
    <section className="py-16 sm:py-24 bg-[#F8FAFC] border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 space-y-5">
            <RevealBlock>
              <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold">
                What Is SHINZO?
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1C2A] mt-2 leading-[1.12]">
                Your Car Deserves More Than an Occasional Wash.
              </h2>
              <p className="text-[#475569] text-base leading-relaxed mt-4">
                Waiting weeks for a traditional wash lets road grime, tree sap,
                and hard-water spots dull your vehicle&apos;s finish. SHINZO is a
                modern doorstep auto-care subscription built for effortless,
                affordable, consistent upkeep — without leaving your building.
              </p>
            </RevealBlock>

            <RevealBlock delay={0.1}>
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-slate-200 shadow-md bg-[#0F1C2A]">
                <Image
                  src="/images/hero-luxury.jpg"
                  alt="Dark luxury vehicle front profile in low-key lighting"
                  fill
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F1C2A]/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 p-3.5 rounded-2xl bg-white/95 backdrop-blur-md">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D3247] font-semibold">
                    Subscription Care
                  </div>
                  <div className="font-display font-bold text-[#0F1C2A] text-base">
                    Consistent · Affordable · Doorstep
                  </div>
                </div>
              </div>
            </RevealBlock>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BENEFITS.map((item, idx) => (
              <RevealBlock key={item.title} delay={0.04 * idx}>
                <div className="h-full p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-[#1D3247]/40 shadow-sm transition">
                  <div className="w-11 h-11 rounded-xl shinzo-gradient flex items-center justify-center mb-4">
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F1C2A] mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
