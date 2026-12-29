"use client";

import React from "react";
import Link from "next/link";
import { CalendarX2, CalendarSync, Tag, ArrowRight } from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";
import type { Offer } from "@/types";

export function FlexibleOffersSection({ offers }: { offers: Offer[] }) {
  return (
    <section className="py-16 sm:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            <RevealBlock>
              <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold">
                Flexible Subscriptions
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1C2A] mt-2">
                Plans That Adapt When Your Week Changes
              </h2>
              <p className="text-[#475569] mt-3 leading-relaxed">
                No rigid lock-ins. Manage your monthly doorstep schedule from
                your phone with transparent skip and reschedule options.
              </p>
            </RevealBlock>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <RevealBlock delay={0.06}>
                <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2 h-full">
                  <CalendarX2 className="w-6 h-6 text-[#1D3247]" />
                  <h3 className="font-display font-bold text-[#0F1C2A]">
                    Skip a Service
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    Travelling or parked elsewhere? Request a skip before your
                    scheduled window so our crew knows in advance.
                  </p>
                </div>
              </RevealBlock>
              <RevealBlock delay={0.12}>
                <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2 h-full">
                  <CalendarSync className="w-6 h-6 text-[#1D3247]" />
                  <h3 className="font-display font-bold text-[#0F1C2A]">
                    Reschedule Easily
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    Pick a new date or morning/evening time slot right from your
                    dashboard; our ops team confirms promptly.
                  </p>
                </div>
              </RevealBlock>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <RevealBlock delay={0.08}>
              <div className="p-6 sm:p-8 rounded-3xl bg-[#F8FAFC] border border-slate-200 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0F1C2A]">
                    <Tag className="w-4 h-4 text-[#1D3247]" />
                    Active Introductory & Combo Offers
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B] uppercase">
                    Live Offers
                  </span>
                </div>

                {offers.length === 0 ? (
                  <p className="text-sm text-[#475569]">
                    Standard monthly subscription rates currently apply. Check
                    back soon for seasonal offers.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {offers.map((offer) => (
                      <div
                        key={offer.id}
                        className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1.5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-[#0F1C2A]">
                            {offer.title}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold shinzo-gradient text-white">
                            {offer.code}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#475569]">
                          {offer.description}
                        </p>
                        {offer.conditions && (
                          <p className="text-[11px] text-[#64748B]">
                            Conditions: {offer.conditions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D3247] hover:underline"
                >
                  Apply an offer during booking
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </RevealBlock>
          </div>
        </div>
      </div>
    </section>
  );
}
