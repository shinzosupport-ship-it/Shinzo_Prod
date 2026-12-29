import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { BookingWizard } from "@/features/booking/BookingWizard";
import { getSessionUser } from "@/lib/auth/session";
import {
  getOffers,
  getSiteConfig,
  getSubscriptionPlans,
} from "@/services/catalog.service";
import {
  getCustomerAddresses,
  getCustomerVehicles,
} from "@/services/customer.service";

export const dynamic = "force-dynamic";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; service?: string }>;
}) {
  const params = await searchParams;
  const [user, plans, offers, config] = await Promise.all([
    getSessionUser(),
    getSubscriptionPlans(false),
    getOffers(false),
    getSiteConfig(),
  ]);

  const [vehicles, addresses] = user
    ? await Promise.all([
        getCustomerVehicles(user.id),
        getCustomerAddresses(user.id),
      ])
    : [[], []];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F1C2A]">
      <Navbar user={user} />
      <main className="flex-1 pt-8 sm:pt-12 pb-24 lg:pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto mb-6 sm:mb-8 text-center space-y-1.5">
          <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1D3247] font-semibold">
            Doorstep Booking
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F1C2A]">
            Schedule Your SHINZO Service
          </h1>
        </div>
        <BookingWizard
          user={user}
          plans={plans}
          offers={offers}
          initialVehicles={vehicles}
          initialAddresses={addresses}
          defaultCity={config.service_coverage.cities[0] || "Bengaluru"}
          initialPlanSlug={params.plan}
          initialServiceType={params.service}
          paymentGatewayEnabled={config.payment_config.gateway_enabled}
        />
      </main>
      <Footer config={config} />
      <MobileBottomNav user={user} />
    </div>
  );
}
