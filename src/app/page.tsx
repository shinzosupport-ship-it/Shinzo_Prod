import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { FloatingBenefitsCard } from "@/components/home/FloatingBenefitsCard";
import { PricingSection } from "@/components/home/PricingSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import {
  AboutShinzoSection,
  BottomPromoBanner,
  FloatingWhatsAppButton,
} from "@/components/home/AboutAndPromoSections";
import { FaqSection } from "@/components/home/FaqSection";
import { FinalCtaAndContactSection } from "@/components/home/FinalCtaAndContactSection";
import { getSessionUser } from "@/lib/auth/session";
import { getSiteConfig, getSubscriptionPlans } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, plans, config] = await Promise.all([
    getSessionUser(),
    getSubscriptionPlans(false),
    getSiteConfig(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F1F33]">
      <Navbar user={user} />
      <main className="flex-1">
        <HeroSection />
        <FloatingBenefitsCard />
        <PricingSection
          plans={plans}
          comboSavingsAmount={config.combo_discount.amount}
        />
        <HowItWorksSection />
        <AboutShinzoSection />
        <BottomPromoBanner />
        <FaqSection />
        <FinalCtaAndContactSection config={config} />
      </main>
      <Footer config={config} />
      <FloatingWhatsAppButton whatsapp={config.contact.whatsapp} />
      <MobileBottomNav user={user} />
    </div>
  );
}
