import React from "react";
import Link from "next/link";
import { Phone, MessageCircle, Mail, MapPin } from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import type { SiteConfig } from "@/types";

export function Footer({ config }: { config: SiteConfig }) {
  return (
    <footer className="bg-[#F8FAFC] border-t border-slate-200 text-[#475569] pb-24 lg:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <ShinzoLogo size="md" showSubtitle />
            <p className="text-sm text-[#64748B] leading-relaxed max-w-xs">
              Shine Wherever You Go. Consistent, waterless, paint-safe car and
              bike care delivered directly to your parking bay.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {config.service_coverage.cities.map((city) => (
                <span
                  key={city}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[#1D3247] font-medium"
                >
                  <MapPin className="w-3 h-3 text-[#1D3247]" />
                  {city}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#0F1C2A] mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#about" className="hover:text-[#0284C7] transition">
                  About SHINZO
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#0284C7] transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#plans" className="hover:text-[#0284C7] transition">
                  Subscription Plans
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-[#0284C7] transition">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#0F1C2A] mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/book" className="hover:text-[#1D3247] transition">
                  Book a Service
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#1D3247] transition">
                  Create Customer Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#1D3247] transition">
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#1D3247] transition">
                  Customer Portal
                </Link>
              </li>
              <li>
                <Link href="/staff" className="hover:text-[#1D3247] transition">
                  Staff Portal
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#1D3247] transition">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#0F1C2A] mb-4">
              Booking & Enquiry
            </h3>
            <div className="space-y-3 text-sm">
              <a
                href={`tel:${config.contact.phone}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 hover:border-[#1D3247] transition"
              >
                <Phone className="w-4 h-4 text-[#1D3247] shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Call Directly</div>
                  <div className="font-mono font-semibold text-[#0F1C2A]">
                    {config.contact.phone_display}
                  </div>
                </div>
              </a>
              <a
                href={`https://wa.me/${config.contact.whatsapp}?text=${encodeURIComponent(
                  "Hi SHINZO, I would like to enquire about doorstep vehicle cleaning."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-white border border-emerald-200 hover:border-emerald-500 transition"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">WhatsApp Concierge</div>
                  <div className="font-semibold text-[#0F1C2A]">Chat on WhatsApp</div>
                </div>
              </a>
              <a
                href={`mailto:${config.contact.email}`}
                className="inline-flex items-center gap-2 text-[#475569] hover:text-[#1D3247] pt-1"
              >
                <Mail className="w-4 h-4 text-[#1D3247]" />
                {config.contact.email}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} SHINZO Doorstep Auto Cleaning. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <a href={config.contact.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[#1D3247]">
              Instagram
            </a>
            <a href={config.contact.x} target="_blank" rel="noopener noreferrer" className="hover:text-[#1D3247]">
              X
            </a>
            <a href={config.contact.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#1D3247]">
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
