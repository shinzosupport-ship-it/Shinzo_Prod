"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Phone,
  MessageCircle,
  Send,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { RevealBlock } from "@/components/animations/MotionPrimitives";
import type { SiteConfig } from "@/types";

export function FinalCtaAndContactSection({ config }: { config: SiteConfig }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    vehicleType: "car",
    city: config.service_coverage.cities[0] || "Hyderabad",
    source: "booking_enquiry" as "contact_form" | "booking_enquiry",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to send enquiry");
      }
      setSubmittedId(json.data.enquiry.id);
      setForm((prev) => ({ ...prev, name: "", phone: "", email: "", message: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit enquiry");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="contact"
      className="py-16 sm:py-20 bg-white border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          id="enquiry-form"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <RevealBlock className="lg:col-span-5 space-y-5">
            <div className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-5">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-[#1D3247] font-semibold">
                  Direct Concierge
                </span>
                <h3 className="font-display text-2xl font-bold text-[#0F1C2A] mt-1.5">
                  Call or Message SHINZO
                </h3>
                <p className="text-sm text-[#475569] mt-1.5">
                  Questions about apartment society onboarding, multi-vehicle
                  pricing, or your locality? Reach our booking desk directly.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href={`tel:${config.contact.phone}`}
                  className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 hover:border-[#1D3247] transition group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl shinzo-gradient flex items-center justify-center">
                      <Phone className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">
                        Booking & Enquiry Number
                      </div>
                      <div className="font-mono text-lg font-bold text-[#0F1C2A]">
                        {config.contact.phone_display}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#1D3247] group-hover:translate-x-1 transition-transform" />
                </a>

                <a
                  href={`https://wa.me/${config.contact.whatsapp}?text=${encodeURIComponent(
                    "Hi SHINZO! I want to enquire about doorstep vehicle cleaning."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400 transition group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center">
                      <MessageCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-xs text-emerald-800">
                        Instant Chat
                      </div>
                      <div className="font-semibold text-[#0F1C2A]">
                        WhatsApp SHINZO Team
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-700 group-hover:translate-x-1 transition-transform" />
                </a>
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-[#64748B]">
                Active service coverage:{" "}
                <span className="text-[#0F1C2A] font-semibold">
                  {config.service_coverage.cities.join(", ")}
                </span>
                . {config.service_coverage.expansion_note}
              </div>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.08} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0F1C2A]">
                    Send a Contact or Booking Enquiry
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                    Enquiries are saved directly to our operations console for
                    callback.
                  </p>
                </div>
                <div className="inline-flex rounded-full bg-[#F8FAFC] p-1 border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, source: "booking_enquiry" }))
                    }
                    className={`px-3 py-1.5 rounded-full transition ${
                      form.source === "booking_enquiry"
                        ? "shinzo-gradient text-white font-semibold"
                        : "text-[#475569]"
                    }`}
                  >
                    Booking Enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, source: "contact_form" }))
                    }
                    className={`px-3 py-1.5 rounded-full transition ${
                      form.source === "contact_form"
                        ? "shinzo-gradient text-white font-semibold"
                        : "text-[#475569]"
                    }`}
                  >
                    General Contact
                  </button>
                </div>
              </div>

              {submittedId && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Thank you! Your enquiry has been recorded (Ref:{" "}
                    <span className="font-mono font-semibold">{submittedId.slice(0, 8)}</span>
                    ). Our team will contact you shortly.
                  </span>
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Your name"
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    placeholder="e.g. 9876543210"
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                    Vehicle Type
                  </label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, vehicleType: e.target.value }))
                    }
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
                  >
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                    <option value="combo">Car + Bike (Combo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                    City / Locality
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="City"
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                  Message *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.message}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, message: e.target.value }))
                  }
                  placeholder="Tell us your apartment/locality or preferred morning/evening slot..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[48px] rounded-full shinzo-gradient shinzo-glow font-semibold text-white hover:brightness-105 transition disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {submitting ? "Sending..." : "Submit Enquiry"}
              </button>
            </form>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
