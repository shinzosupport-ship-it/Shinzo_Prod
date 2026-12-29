"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  MapPin,
  CheckCircle2,
  ArrowRight,
  PlayCircle,
  Calendar,
} from "lucide-react";

const HERO_POINTS = [
  "Daily care for a lasting shine",
  "Subscription plans with 12 visits/month",
  "For Cars & Bikes, at your convenience",
];

export function HeroSection() {
  const reduced = useReducedMotion();

  return (
    <section
      id="home"
      className="relative bg-[#091627] text-white overflow-hidden"
    >
      {/* Mobile / Small-Tablet Dedicated Clear Photo Band (prevents cropping the specialist or white SUV) */}
      <div className="md:hidden relative w-full aspect-[16/10] bg-[#0B192C] overflow-hidden">
        <Image
          src="/images/hero-shinzo-suv.jpg"
          alt="SHINZO specialist wiping a white SUV with a blue microfiber cloth at a residential doorstep"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[74%_24%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091627] via-[#091627]/15 to-transparent"
        />
      </div>

      {/* Desktop & Landscape Tablet Full-Bleed Background Photograph */}
      <div className="hidden md:block absolute inset-0">
        <Image
          src="/images/hero-shinzo-suv.jpg"
          alt="SHINZO specialist cleaning a white SUV with a blue microfiber cloth in a modern gated community"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[76%_28%] lg:object-[82%_26%]"
        />
        {/* Crisp Left-to-Right Dark Navy Gradient Scrim for Guaranteed Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071220] via-[#0B1B30]/92 md:w-[82%] lg:w-[68%] to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#071220]/75 via-transparent to-[#071220]/30"
        />
      </div>

      {/* Subtle atmospheric sky-blue glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-[#38BDF8]/12 blur-[120px]"
      />

      {/* Hero Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-14 sm:pt-8 sm:pb-20 md:py-20 lg:py-24 xl:py-28">
        <motion.div
          initial={reduced ? undefined : { y: 12 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl lg:max-w-[590px] space-y-4 sm:space-y-5"
        >
          {/* Location Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-[#38BDF8]/40 backdrop-blur-md text-xs sm:text-sm font-semibold tracking-wide text-sky-100">
            <MapPin className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span>Hyderabad</span>
          </div>

          {/* Main Heading */}
          <h1 className="font-display font-bold tracking-tight leading-[1.08] text-white text-[clamp(2rem,4.4vw,3.85rem)]">
            Doorstep Vehicle
            <br />
            Cleaning{" "}
            <span className="text-[#38BDF8] drop-shadow-[0_2px_16px_rgba(56,189,248,0.28)]">
              Service
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base lg:text-lg text-slate-200 font-medium tracking-wide leading-relaxed">
            Regular cleaning <span className="text-[#38BDF8] mx-1">|</span>{" "}
            Hassle-free <span className="text-[#38BDF8] mx-1">|</span> Always at
            your doorstep
          </p>

          {/* Benefit Checklist */}
          <ul className="space-y-2.5 pt-1">
            {HERO_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-center gap-3 text-sm sm:text-base text-slate-100"
              >
                <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3.5 pt-2">
            <Link
              href="/book"
              className="group inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 min-h-[50px] rounded-xl sm:rounded-full bg-[#0EA5E9] hover:bg-[#38BDF8] text-white font-bold text-sm sm:text-base shadow-[0_12px_28px_-6px_rgba(14,165,233,0.5)] transition hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Book Your Plan</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 shrink-0" />
            </Link>

            <Link
              href="/#how-it-works"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 sm:py-4 min-h-[50px] rounded-xl sm:rounded-full bg-white/12 hover:bg-white/20 border border-white/30 backdrop-blur-md text-white font-semibold text-sm sm:text-base transition hover:-translate-y-0.5"
            >
              <PlayCircle className="w-5 h-5 text-[#38BDF8] shrink-0" />
              <span>Watch How It Works</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
