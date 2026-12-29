"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "framer-motion";
import { Sparkles, Droplets, Wind, ShieldCheck } from "lucide-react";

const STAGES = [
  {
    id: 1,
    range: [0, 0.14],
    label: "01 · Arrival",
    title: "Daily Road Dust & Grime",
    desc: "City commutes leave fine particulate dust, exhaust film, and haze dulling your paintwork.",
  },
  {
    id: 2,
    range: [0.14, 0.3],
    label: "02 · Waterless Mist",
    title: "Polymer Mist Encapsulation",
    desc: "Eco-friendly lubricants lift and suspend abrasive dirt particles safely off the clear coat.",
  },
  {
    id: 3,
    range: [0.3, 0.46],
    label: "03 · Precision Prep",
    title: "Paint-Safe Activation",
    desc: "Active polymers cushion every speck of grime before a single fiber touches your vehicle.",
  },
  {
    id: 4,
    range: [0.46, 0.68],
    label: "04 · Microfiber Wipe",
    title: "Plush Microfiber Glide",
    desc: "Clean, high-GSM microfiber sweeps across body panels in one-way linear strokes.",
  },
  {
    id: 5,
    range: [0.68, 0.82],
    label: "05 · Residue Lift",
    title: "Zero Streaks, Zero Scratches",
    desc: "Encapsulated dust and mist vanish cleanly without runoff or wasted litres of water.",
  },
  {
    id: 6,
    range: [0.82, 0.92],
    label: "06 · Gloss Buff",
    title: "Showroom Depth & Reflection",
    desc: "Secondary buffing awakens deep obsidian clarity across paint, glass, and alloys.",
  },
  {
    id: 7,
    range: [0.92, 1.01],
    label: "07 · SHINZO Finish",
    title: "Sparkling, Doorstep-Ready Shine",
    desc: "Your vehicle gleams in its parking bay — protected, spotless, and ready to drive.",
  },
];

export function VehicleCleaningStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReduced) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      ScrollTrigger.create({
        trigger: triggerRef.current,
        start: "top top",
        end: "+=1700",
        scrub: 0.7,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          setProgress(self.progress);
        },
      });
    });

    mm.add("(max-width: 767px)", () => {
      // Smooth non-pinned scrub for native-feeling Android WebView / mobile scrolling
      ScrollTrigger.create({
        trigger: triggerRef.current,
        start: "top 80%",
        end: "bottom 25%",
        scrub: 0.5,
        pin: false,
        onUpdate: (self) => {
          setProgress(self.progress);
        },
      });
    });

    return () => mm.revert();
  }, [prefersReduced]);

  const p = prefersReduced && progress === 0 ? 0.92 : progress;

  const carEntry = Math.min(1, p / 0.14);
  const carTranslateX = (1 - carEntry) * -75;

  const dropletOpacity =
    p < 0.12
      ? 0
      : p < 0.3
      ? (p - 0.12) / 0.18
      : p > 0.85
      ? Math.max(0, 1 - (p - 0.85) / 0.15)
      : 1;

  const wipeNorm = Math.max(0, Math.min(1, (p - 0.42) / 0.42));
  const wipePercent = wipeNorm * 108;
  const clipLeft = Math.min(100, Math.max(0, wipePercent));
  const clothActive = p >= 0.4 && p <= 0.86;
  const clothBobY = Math.sin(wipeNorm * Math.PI * 10) * 14;

  const sparkleIntensity = Math.max(0, Math.min(1, (p - 0.78) / 0.2));

  const activeStage =
    STAGES.find((s) => p >= s.range[0] && p < s.range[1]) ||
    STAGES[STAGES.length - 1];

  return (
    <section
      id="transformation"
      ref={sectionRef}
      className="relative bg-white text-[#0F1C2A]"
    >
      <div
        ref={triggerRef}
        className="md:min-h-screen flex flex-col justify-center py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 sm:mb-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Scroll-Driven Cleaning Story
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F1C2A]">
              From Road Dust to Mirror Finish
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1.5 rounded-full bg-[#F2F5F9] border border-slate-200 text-xs font-mono font-semibold text-[#1D3247]">
              {activeStage.label}
            </span>
            <span className="text-xs font-mono text-[#64748B]">
              {Math.round(p * 100)}%
            </span>
          </div>
        </div>

        {/* Studio Transformation Frame */}
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[460px] rounded-3xl overflow-hidden border border-slate-200 bg-[#0E1A26] shadow-[0_24px_60px_-20px_rgba(29,50,71,0.22)]">
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(ellipse at 50% 62%, rgba(29,50,71,${
                0.15 + sparkleIntensity * 0.28
              }) 0%, rgba(16,5,29,0.95) 75%)`,
            }}
          />

          <div
            className="relative w-full h-full"
            style={{
              transform: `translate3d(${carTranslateX}px, 0, 0)`,
              transition: prefersReduced ? "transform 0.3s ease" : undefined,
            }}
          >
            <div className="absolute inset-0">
              <Image
                src="/images/car-side-clean.jpg"
                alt="Clean glossy vehicle after SHINZO waterless detailing"
                fill
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-contain object-center"
                style={{
                  filter: `brightness(${1 + sparkleIntensity * 0.14}) contrast(${
                    1.05 + sparkleIntensity * 0.08
                  })`,
                }}
              />
              <div
                className="absolute inset-0 mix-blend-screen pointer-events-none"
                style={{
                  background:
                    "linear-gradient(115deg, rgba(29,50,71,0.16) 0%, rgba(59,103,150,0.12) 48%, transparent 75%)",
                  opacity: 0.4 + sparkleIntensity * 0.6,
                }}
              />
            </div>

            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                clipPath: `inset(0 0 0 ${clipLeft}%)`,
              }}
            >
              <Image
                src="/images/car-side-clean.jpg"
                alt="Vehicle with road dust before SHINZO cleaning"
                fill
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-contain object-center"
                style={{
                  filter: "sepia(0.45) brightness(0.66) saturate(0.75) contrast(0.92)",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 28% 68%, rgba(120,92,62,0.45) 0%, transparent 32%), radial-gradient(circle at 64% 66%, rgba(110,85,58,0.48) 0%, transparent 35%), linear-gradient(180deg, rgba(48,36,24,0.12) 30%, rgba(92,70,48,0.52) 78%, rgba(30,22,16,0.35) 100%)",
                }}
              />

              <div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ opacity: dropletOpacity }}
              >
                <svg
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 1000 560"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {[
                    [260, 290, 4],
                    [305, 320, 5],
                    [360, 260, 3.5],
                    [425, 310, 4.5],
                    [470, 250, 3],
                    [515, 295, 5.2],
                    [585, 265, 4],
                    [635, 315, 4.8],
                    [705, 285, 3.8],
                    [760, 325, 4.5],
                  ].map(([cx, cy, r], i) => (
                    <circle
                      key={i}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="rgba(219, 234, 254, 0.65)"
                      stroke="rgba(255,255,255,0.85)"
                      strokeWidth="1"
                    />
                  ))}
                </svg>
              </div>
            </div>

            {clothActive && (
              <div
                className="absolute top-0 bottom-0 z-20 pointer-events-none"
                style={{
                  left: `${clipLeft}%`,
                  transform: "translateX(-50%)",
                }}
              >
                <div className="w-[3px] h-full bg-gradient-to-b from-transparent via-[#2C4A68] to-transparent shadow-[0_0_24px_#2C4A68]" />
                <div
                  className="absolute top-1/2 left-1/2 -translate-x-1/2"
                  style={{
                    transform: `translate(-50%, calc(-50% + ${clothBobY}px))`,
                  }}
                >
                  <div className="w-16 h-20 sm:w-24 sm:h-28 rounded-2xl shinzo-gradient shinzo-glow border border-white/40 flex flex-col items-center justify-center p-2 rotate-[-8deg] shadow-2xl">
                    <div className="w-full h-full rounded-xl border border-dashed border-white/35 flex flex-col items-center justify-center gap-1 bg-white/10">
                      <Wind className="w-5 h-5 text-white" />
                      <span className="text-[8px] font-mono uppercase tracking-widest text-white/95">
                        Microfiber
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {sparkleIntensity > 0.05 && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none z-30"
                viewBox="0 0 1000 560"
                preserveAspectRatio="none"
                style={{ opacity: sparkleIntensity }}
                aria-hidden="true"
              >
                {[
                  [355, 222, 16],
                  [510, 212, 22],
                  [695, 260, 15],
                  [265, 365, 14],
                  [748, 368, 16],
                ].map(([x, y, s], idx) => (
                  <g
                    key={idx}
                    transform={`translate(${x}, ${y}) scale(${
                      0.75 + sparkleIntensity * 0.35
                    })`}
                  >
                    <path
                      d={`M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s}Z`}
                      fill="#FFFFFF"
                    />
                    <circle cx="0" cy="0" r={s * 0.22} fill="#2C4A68" />
                  </g>
                ))}
              </svg>
            )}
          </div>

          {sparkleIntensity > 0.6 && (
            <div className="absolute top-3 right-3 sm:top-5 sm:right-5 z-30 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full shinzo-gradient text-white text-[11px] font-semibold uppercase tracking-wider shadow-lg">
              <ShieldCheck className="w-3.5 h-3.5" />
              Mirror Finish
            </div>
          )}
        </div>

        {/* Clean White Stage Caption + Interactive Tap Controls */}
        <div className="mt-4 sm:mt-5 space-y-3">
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1D3247]">
                {activeStage.title}
              </span>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                {activeStage.desc}
              </p>
            </div>
            <span className="text-[11px] text-[#64748B] flex items-center gap-1.5 shrink-0">
              <Droplets className="w-3.5 h-3.5 text-[#1D3247]" />
              Scroll or tap a stage
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full shinzo-gradient transition-all duration-100"
              style={{ width: `${Math.max(4, p * 100)}%` }}
            />
          </div>

          <div className="flex sm:grid sm:grid-cols-7 gap-2 overflow-x-auto pb-1">
            {STAGES.map((stage) => {
              const isActive = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() =>
                    setProgress(
                      Math.min(0.98, (stage.range[0] + stage.range[1]) / 2)
                    )
                  }
                  className={`text-left px-3 py-2.5 rounded-xl border text-xs whitespace-nowrap sm:whitespace-normal transition min-w-[104px] sm:min-w-0 ${
                    isActive
                      ? "border-[#1D3247] bg-[#F2F5F9] text-[#0F1C2A] font-semibold shadow-sm"
                      : "border-slate-200 bg-white text-[#64748B] hover:border-slate-200"
                  }`}
                >
                  <div className="font-mono text-[10px] text-[#1D3247]">
                    0{stage.id}
                  </div>
                  <div className="truncate">{stage.label.split("· ")[1]}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
