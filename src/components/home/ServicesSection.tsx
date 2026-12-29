"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Car, Bike, Check } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";

const SERVICES = [
  {
    key: "car_care",
    title: "Car Care",
    badge: "Four-Wheeler Detailing",
    image: "/images/car-care.jpg",
    imageAlt: "Glossy black car headlight and clean fender finish",
    icon: Car,
    summary:
      "Thorough waterless care for hatchbacks, sedans, and SUVs — engineered to preserve deep showroom gloss.",
    items: [
      "Exterior dry cleaning",
      "Glass and mirror cleaning",
      "Wheel care",
      "Dust removal",
    ],
    ctaLabel: "Book Car Care",
    href: "/book?service=car_care",
  },
  {
    key: "bike_care",
    title: "Bike Care",
    badge: "Two-Wheeler Detailing",
    image: "/images/bike-care.jpg",
    imageAlt: "Clean modern sport motorcycle parked indoors",
    icon: Bike,
    summary:
      "Detailed care for daily commuters, cruisers, and superbikes — spotless paintwork and clean driveline zones.",
    items: [
      "Exterior dry cleaning",
      "Mirror cleaning",
      "Chain area wipe and care",
      "Glossy finish",
    ],
    ctaLabel: "Book Bike Care",
    href: "/book?service=bike_care",
  },
];

export function ServicesSection() {
  return (
    <section
      id="services"
      className="py-16 sm:py-24 bg-white border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock className="max-w-2xl mb-10 sm:mb-12">
          <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold">
            Our Services
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1C2A] mt-2">
            Dedicated Care for Every Drive & Ride
          </h2>
          <p className="text-[#475569] text-base mt-3">
            Specialized tools, dedicated microfiber cloths, and tailored routines
            for both your car and motorcycle.
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {SERVICES.map((service, idx) => (
            <RevealBlock key={service.key} delay={idx * 0.08}>
              <div className="group rounded-3xl overflow-hidden bg-white border border-slate-200 hover:border-[#1D3247]/50 shadow-sm hover:shadow-md transition flex flex-col h-full">
                <div className="relative h-56 sm:h-68 overflow-hidden bg-[#0F1C2A]">
                  <Image
                    src={service.image}
                    alt={service.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 text-xs font-semibold text-[#0F1C2A] shadow-sm">
                    <service.icon className="w-4 h-4 text-[#1D3247]" />
                    {service.badge}
                  </div>
                </div>

                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <h3 className="font-display text-2xl font-bold text-[#0F1C2A]">
                      {service.title}
                    </h3>
                    <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
                      {service.summary}
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {service.items.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-center gap-2.5 text-sm text-[#0F1C2A] font-medium"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#F2F5F9] border border-slate-200 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 text-[#1D3247]" />
                          </span>
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <Link
                      href="/#plans"
                      className="text-sm font-semibold text-[#1D3247] hover:underline"
                    >
                      Compare plans
                    </Link>
                    <Link
                      href={service.href}
                      className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-full shinzo-gradient font-semibold text-sm text-white hover:brightness-105 transition"
                    >
                      {service.ctaLabel}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </RevealBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
