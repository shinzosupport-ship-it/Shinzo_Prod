"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";
import type { SubscriptionPlan } from "@/types";

function getServiceParam(plan: SubscriptionPlan): string {
  if (plan.vehicle_category === "car") return "car_care";
  if (plan.vehicle_category === "bike") return "bike_care";
  return "combo";
}

function getPlanImage(plan: SubscriptionPlan): { src: string; alt: string } {
  if (plan.vehicle_category === "car") {
    return {
      src: "/images/plan-car-suv.jpg",
      alt: "Glossy white SUV in dark slate blue lighting for Car Care Plan",
    };
  }
  if (plan.vehicle_category === "bike") {
    return {
      src: "/images/plan-bike-clean.jpg",
      alt: "Clean white and navy motorcycle for Bike Care Plan",
    };
  }
  return {
    src: "/images/plan-combo-care.jpg",
    alt: "White SUV and motorcycle together for Combo Care Plan",
  };
}

function getPlanTitle(plan: SubscriptionPlan): string {
  if (plan.vehicle_category === "car") return "Car Care Plan";
  if (plan.vehicle_category === "bike") return "Bike Care Plan";
  if (plan.vehicle_category === "combo") return "Combo Care Plan";
  return plan.name;
}

function getPlanBullets(plan: SubscriptionPlan): string[] {
  const visits = plan.cleanings_per_month || 12;
  if (plan.vehicle_category === "combo") {
    return [
      "Car + Bike cleaning",
      `${visits} visits per month (3 per week)`,
      "At your doorstep",
    ];
  }
  return [
    "Exterior cleaning",
    `${visits} visits per month (3 per week)`,
    "At your doorstep",
  ];
}

export function PricingSection({
  plans,
}: {
  plans: SubscriptionPlan[];
  comboSavingsAmount?: number;
}) {
  return (
    <section
      id="plans"
      className="py-16 sm:py-24 bg-gradient-to-b from-white via-[#F5FAFF] to-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#E0F2FE] border border-[#BAE6FD] text-xs font-semibold uppercase tracking-[0.18em] text-[#0369A1]">
            Monthly Subscriptions
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0F1F33] mt-3">
            Choose Your{" "}
            <span className="text-[#0284C7]">Shine Plan</span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg mt-3">
            Affordable monthly plans for a cleaner, better-looking vehicle.
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {plans.map((plan, idx) => {
            const featured = plan.is_featured || plan.vehicle_category === "combo";
            const img = getPlanImage(plan);
            const title = getPlanTitle(plan);
            const bullets = getPlanBullets(plan);

            return (
              <RevealBlock key={plan.id} delay={idx * 0.08} className="flex">
                <motion.div
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.24 }}
                  className={`relative flex flex-col justify-between w-full rounded-3xl bg-white overflow-hidden transition ${
                    featured
                      ? "border-2 border-[#0EA5E9] shadow-[0_24px_54px_-16px_rgba(14,165,233,0.28)]"
                      : "border border-slate-200/90 hover:border-[#0EA5E9]/50 shadow-[0_14px_34px_-14px_rgba(15,31,51,0.1)]"
                  }`}
                >
                  {/* Golden Best Value Badge on Combo Care Plan */}
                  {featured && (
                    <div className="absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-[#0F1F33] text-xs font-extrabold uppercase tracking-wider shadow-md">
                      <Sparkles className="w-3.5 h-3.5 text-[#0F1F33]" />
                      Best Value
                    </div>
                  )}

                  <div>
                    {/* Dark Blue Gradient Vehicle Image Header */}
                    <div className="relative h-48 sm:h-52 w-full bg-gradient-to-br from-[#0F1F33] via-[#172D47] to-[#1D3247] overflow-hidden">
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-center transition-transform duration-500 hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#0F1F33]/55 via-transparent to-transparent"
                      />
                    </div>

                    {/* Card Details */}
                    <div className="p-6 sm:p-7">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F1F33]">
                        {title}
                      </h3>

                      <div className="mt-3 pb-5 border-b border-slate-100 flex items-baseline gap-1.5">
                        <span className="font-display text-4xl font-extrabold text-[#0F1F33]">
                          ₹{Math.round(plan.monthly_price)}
                        </span>
                        <span className="text-sm font-medium text-slate-500">
                          /month
                        </span>
                      </div>

                      <ul className="mt-5 space-y-3">
                        {bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-center gap-3 text-sm sm:text-[15px] text-slate-700"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#E0F2FE] flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 text-[#0284C7] stroke-[2.5]" />
                            </span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* CTA Footer */}
                  <div className="px-6 sm:px-7 pb-7 pt-2">
                    <Link
                      href={`/book?plan=${plan.slug}&service=${getServiceParam(plan)}`}
                      className={`group w-full inline-flex items-center justify-center gap-2 py-3.5 min-h-[48px] px-6 rounded-xl font-bold text-sm sm:text-base transition active:scale-[0.98] ${
                        featured
                          ? "bg-[#0EA5E9] hover:bg-[#0284C7] text-white shadow-[0_10px_24px_-6px_rgba(14,165,233,0.45)]"
                          : "bg-[#1D3247] hover:bg-[#0F1F33] text-white shadow-sm"
                      }`}
                    >
                      <span>Choose Plan</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </motion.div>
              </RevealBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}
