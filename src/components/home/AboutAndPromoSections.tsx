"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Droplets,
  ShieldCheck,
  CalendarSync,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const ABOUT_PILLARS = [
  {
    icon: Droplets,
    title: "Waterless Formula",
    desc: "Polymer-lubricated eco solution lifts dust safely without wasting buckets of water or staining driveways.",
  },
  {
    icon: ShieldCheck,
    title: "Paint-Safe Microfibers",
    desc: "Dedicated plush microfiber cloths help protect factory clear coat, glass, mirrors, and matte trims.",
  },
  {
    icon: CalendarSync,
    title: "Consistent 12-Visit Rhythm",
    desc: "Three scheduled doorstep visits every week prevent dust buildup while letting you skip or reschedule anytime.",
  },
  {
    icon: MapPin,
    title: "Built for Hyderabad",
    desc: "Trained, uniformed SHINZO specialists serving apartment societies and residential bays across Hyderabad.",
  },
];

export function AboutShinzoSection() {
  return (
    <section
      id="about"
      className="py-16 sm:py-24 bg-white border-b border-slate-200/75"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <RevealBlock className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#E0F2FE] border border-[#BAE6FD] text-xs font-semibold uppercase tracking-[0.18em] text-[#0369A1]">
              About Us
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1F33] leading-[1.12]">
              Effortless Vehicle Care, Right Where You Park
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              SHINZO is a doorstep daily vehicle cleaning service built for modern
              car and bike owners in Hyderabad. Instead of spending weekends
              driving to wash centres or relying on inconsistent rag wipes, our
              verified crew keeps your vehicle clean right at your doorstep.
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="group inline-flex items-center gap-2 text-sm font-bold text-[#0284C7] hover:text-[#0F1F33] transition"
              >
                <span>Schedule your first cleaning</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </RevealBlock>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {ABOUT_PILLARS.map((item, idx) => (
              <RevealBlock key={item.title} delay={idx * 0.06}>
                <div className="h-full p-6 rounded-2xl bg-[#F8FBFF] border border-slate-200/85 hover:border-[#7DD3FC] transition shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center mb-4">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F1F33]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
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

export function BottomPromoBanner() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#081322] via-[#0F1F33] to-[#1D3247] text-white shadow-[0_24px_60px_-16px_rgba(9,20,34,0.45)] border border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-12 items-center">
              {/* Left Copy & CTA */}
              <div className="md:col-span-6 lg:col-span-6 p-7 sm:p-10 lg:p-14 space-y-5 relative z-10">
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-[#38BDF8]/30 text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
                  SHINZO Doorstep Care
                </div>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.1] text-white">
                  We clean.{" "}
                  <span className="text-[#38BDF8]">You shine.</span>
                </h2>
                <p className="text-base sm:text-lg text-slate-200 font-medium">
                  Keep shine wherever you go.
                </p>
                <div className="pt-2">
                  <Link
                    href="/book"
                    className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-full bg-white hover:bg-sky-50 text-[#0F1F33] font-bold text-sm sm:text-base shadow-lg transition hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <span>Book Now</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              {/* Right Close-up White SUV Headlight Photography */}
              <div className="md:col-span-6 lg:col-span-6 relative h-56 sm:h-72 md:h-full md:min-h-[320px] w-full overflow-hidden">
                <Image
                  src="/images/promo-white-headlight.jpg"
                  alt="Glossy white SUV LED headlight close-up showing a spotless SHINZO finish"
                  fill
                  loading="lazy"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-center"
                />
                {/* Seamless dark navy blend into left side */}
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#13253B] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="md:hidden absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0F1F33] to-transparent"
                />
              </div>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

export function FloatingWhatsAppButton({ whatsapp }: { whatsapp: string }) {
  const cleanNumber = whatsapp.replace(/[^0-9]/g, "") || "919182361042";
  const href = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    "Hi SHINZO! I would like to book doorstep vehicle cleaning in Hyderabad."
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SHINZO on WhatsApp"
      className="fixed bottom-20 right-3 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 p-3 sm:px-4 sm:py-3 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm shadow-[0_14px_30px_-6px_rgba(22,163,74,0.55)] transition hover:-translate-y-0.5 active:scale-95"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  );
}
