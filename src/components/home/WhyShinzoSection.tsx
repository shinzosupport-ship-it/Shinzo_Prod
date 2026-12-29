"use client";

import React from "react";
import { motion } from "framer-motion";
import { Droplets, Leaf, ShieldCheck, Zap, MapPinned } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const PILLARS = [
  {
    icon: Droplets,
    title: "Waterless Cleaning",
    desc: "High-lubricity eco solutions clean thoroughly without hoses, puddles, or wasted water in your parking area.",
  },
  {
    icon: Leaf,
    title: "Eco-Friendly & Safe",
    desc: "Biodegradable, non-toxic formulations safe for residential basements, pets, and urban water conservation.",
  },
  {
    icon: ShieldCheck,
    title: "Paint-Safe Products",
    desc: "Encapsulating polymers and fresh high-GSM microfiber prevent swirl marks, micro-scratches, and dulling.",
  },
  {
    icon: Zap,
    title: "Quick & Convenient",
    desc: "Book once, manage slots online, and let SHINZO maintain showroom polish while you focus on your day.",
  },
  {
    icon: MapPinned,
    title: "At Your Doorstep",
    desc: "Right inside your apartment or home parking bay — zero driving to queues or waiting rooms.",
  },
];

export function WhyShinzoSection() {
  return (
    <section className="py-16 sm:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock className="max-w-2xl mb-10 sm:mb-12">
          <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold">
            Why SHINZO?
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1C2A] mt-2">
            Built Around Modern Urban Vehicle Care
          </h2>
          <p className="text-[#475569] text-base mt-3">
            Every detail — from product chemistry to cloth hygiene — is designed
            to protect your vehicle&apos;s finish and your time.
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PILLARS.map((item, idx) => (
            <RevealBlock key={item.title} delay={idx * 0.06}>
              <motion.div
                whileHover={{ y: -4 }}
                className="h-full p-5 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 hover:border-[#1D3247]/40 transition flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl shinzo-gradient flex items-center justify-center mb-4 shadow-sm">
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F1C2A] mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-200/80 text-[11px] font-mono uppercase tracking-widest text-[#1D3247] font-semibold">
                  0{idx + 1} · Pillar
                </div>
              </motion.div>
            </RevealBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
