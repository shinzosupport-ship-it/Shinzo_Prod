"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Car,
  Bike,
  Sparkles,
  Check,
  Plus,
  MapPin,
  Calendar,
  Clock,
  Tag,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Pencil,
  X,
} from "lucide-react";
import { TIME_SLOTS } from "@/lib/validation";
import { VehicleForm } from "@/features/vehicles/VehicleForm";
import { AddressForm } from "@/features/booking/AddressForm";
import {
  MonthlySlotPicker,
  REQUIRED_MONTHLY_SLOTS,
} from "@/features/booking/MonthlySlotPicker";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import type {
  CustomerAddress,
  Offer,
  Profile,
  ScheduledSlot,
  ServiceRequest,
  SubscriptionPlan,
  Vehicle,
} from "@/types";

const WIZARD_STEPS = [
  "Plan",
  "Vehicle",
  "Address",
  "Date & Slot",
  "Review",
];

function getTomorrowIso(): string {
  const d = new Date(Date.now() + 86400000);
  return d.toISOString().slice(0, 10);
}

export function BookingWizard({
  user,
  plans,
  offers,
  initialVehicles,
  initialAddresses,
  defaultCity,
  initialPlanSlug,
  initialServiceType,
  paymentGatewayEnabled,
}: {
  user: Profile | null;
  plans: SubscriptionPlan[];
  offers: Offer[];
  initialVehicles: Vehicle[];
  initialAddresses: CustomerAddress[];
  defaultCity: string;
  initialPlanSlug?: string;
  initialServiceType?: string;
  paymentGatewayEnabled: boolean;
}) {
  const defaultPlan = useMemo(() => {
    if (initialPlanSlug) {
      const bySlug = plans.find((p) => p.slug === initialPlanSlug);
      if (bySlug) return bySlug;
    }
    if (initialServiceType) {
      const cat =
        initialServiceType === "car_care"
          ? "car"
          : initialServiceType === "bike_care"
          ? "bike"
          : "combo";
      const byCat = plans.find((p) => p.vehicle_category === cat);
      if (byCat) return byCat;
    }
    return plans[0];
  }, [plans, initialPlanSlug, initialServiceType]);

  const [step, setStep] = useState(0);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    defaultPlan?.id || ""
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [addresses, setAddresses] =
    useState<CustomerAddress[]>(initialAddresses);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialVehicles[0]?.id || ""
  );
  const [secondaryVehicleId, setSecondaryVehicleId] = useState<string>("");
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    initialAddresses.find((a) => a.is_default)?.id || initialAddresses[0]?.id || ""
  );
  const [preferredDate, setPreferredDate] = useState<string>(getTomorrowIso());
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [scheduledSlots, setScheduledSlots] = useState<ScheduledSlot[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [offerCode, setOfferCode] = useState("");

  const [editingConfirmedSlots, setEditingConfirmedSlots] = useState(false);
  const [confirmedDraftSlots, setConfirmedDraftSlots] = useState<ScheduledSlot[]>([]);
  const [savingConfirmedSlots, setSavingConfirmedSlots] = useState(false);
  const [confirmedSlotMessage, setConfirmedSlotMessage] = useState<string | null>(null);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  const [showAddVehicle, setShowAddVehicle] = useState(
    initialVehicles.length === 0
  );
  const [showAddAddress, setShowAddAddress] = useState(
    initialAddresses.length === 0
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<ServiceRequest | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const serviceType: "car_care" | "bike_care" | "combo" =
    selectedPlan?.vehicle_category === "car"
      ? "car_care"
      : selectedPlan?.vehicle_category === "bike"
      ? "bike_care"
      : "combo";

  const matchedOffer = useMemo(() => {
    const code = offerCode.trim().toUpperCase();
    if (!code) return null;
    const found = offers.find((o) => o.code === code && o.is_active);
    if (!found) return null;
    if (
      found.applicable_plan_slug &&
      selectedPlan &&
      found.applicable_plan_slug !== selectedPlan.slug
    ) {
      return null;
    }
    return found;
  }, [offerCode, offers, selectedPlan]);

  const finalPrice = useMemo(() => {
    if (!selectedPlan) return 0;
    const base = Number(selectedPlan.monthly_price);
    if (!matchedOffer) return base;
    if (matchedOffer.discount_type === "flat") {
      return Math.max(0, base - Number(matchedOffer.discount_value));
    }
    return Math.max(
      0,
      Math.round(base * (1 - Number(matchedOffer.discount_value) / 100))
    );
  }, [selectedPlan, matchedOffer]);

  if (!user) {
    const bookRedirect = `/book${selectedPlan ? `?plan=${selectedPlan.slug}` : ""}`;
    return (
      <div className="max-w-md mx-auto rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-9 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl shinzo-gradient flex items-center justify-center mx-auto shinzo-glow">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#0F1C2A]">
          Sign In to Book SHINZO
        </h2>
        <p className="text-sm text-[#475569]">
          Save your vehicles, service addresses, and track your booking ID live
          from your phone.
        </p>

        <GoogleSignInButton redirectTo={bookRedirect} />

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/login?redirect=${encodeURIComponent(bookRedirect)}`}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-full shinzo-gradient font-semibold text-white text-sm"
          >
            Sign In with Email
          </Link>
          <Link
            href={`/register?redirect=${encodeURIComponent(bookRedirect)}`}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-full border border-slate-200 bg-[#F2F5F9] font-semibold text-[#0F1C2A] text-sm"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (confirmedBooking) {
    const savedSlots =
      confirmedBooking.scheduled_slots && confirmedBooking.scheduled_slots.length > 0
        ? [...confirmedBooking.scheduled_slots].sort((a, b) => a.date.localeCompare(b.date))
        : [{ date: confirmedBooking.preferred_date, timeSlot: confirmedBooking.time_slot }];

    async function saveConfirmedSlots() {
      if (!confirmedBooking || confirmedDraftSlots.length !== REQUIRED_MONTHLY_SLOTS) {
        return;
      }
      setSavingConfirmedSlots(true);
      setConfirmedSlotMessage(null);
      try {
        const res = await fetch(`/api/bookings/${confirmedBooking.id}/slots`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scheduledSlots: confirmedDraftSlots }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || "Failed to update slots");
        }
        setConfirmedBooking(json.data.booking);
        setEditingConfirmedSlots(false);
        setConfirmedSlotMessage("Your 12 scheduled slots have been updated.");
      } catch (err) {
        setConfirmedSlotMessage(
          err instanceof Error ? err.message : "Failed to update slots"
        );
        setSlotRefreshKey((k) => k + 1);
      } finally {
        setSavingConfirmedSlots(false);
      }
    }

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 space-y-6 shadow-md"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-700 font-semibold">
              Service Request Recorded
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A]">
              Booking Submitted Successfully
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-sm">
          <div>
            <div className="text-xs text-[#64748B]">Unique Booking ID</div>
            <div className="font-mono text-lg font-bold text-[#1D3247] mt-0.5">
              {confirmedBooking.booking_code}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Current Status</div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold mt-1">
              {confirmedBooking.status} · Payment{" "}
              {confirmedBooking.payment_status}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">First Visit</div>
            <div className="text-[#0F1C2A] font-semibold mt-0.5">
              {confirmedBooking.preferred_date} · {confirmedBooking.time_slot}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Subscription Quote</div>
            <div className="font-display text-lg font-bold text-[#0F1C2A] mt-0.5">
              ₹{Math.round(confirmedBooking.quoted_amount)}/month
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#1D3247] uppercase tracking-wider">
              Scheduled Slots ({savedSlots.length})
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedDraftSlots(savedSlots);
                setEditingConfirmedSlots(true);
                setConfirmedSlotMessage(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-[#1D3247] text-xs font-semibold text-[#1D3247]"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Slots
            </button>
          </div>
          {confirmedSlotMessage && (
            <div className="text-xs font-semibold text-emerald-700">
              {confirmedSlotMessage}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {savedSlots.map((slot) => (
              <span
                key={slot.date}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-mono text-[#0F1C2A]"
              >
                {slot.date} · {slot.timeSlot.split("–")[0].trim()}
              </span>
            ))}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
          Your request is visible in the SHINZO operations console. Our team
          will confirm your slots, verify payment details, and assign a doorstep
          cleaning specialist. You can also edit your slots anytime from My Bookings.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <Link
            href="/dashboard"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full shinzo-gradient shinzo-glow font-semibold text-sm text-white"
          >
            Track in My Bookings
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setScheduledSlots([]);
              setStep(0);
            }}
            className="min-h-[48px] px-6 py-3.5 rounded-full border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-sm font-semibold text-[#0F1C2A]"
          >
            Book Another Vehicle
          </button>
        </div>

        {editingConfirmedSlots && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Edit 12 Monthly Slots
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingConfirmedSlots(false)}
                  className="p-2 rounded-full hover:bg-slate-100 text-[#475569]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <MonthlySlotPicker
                value={confirmedDraftSlots}
                onChange={setConfirmedDraftSlots}
                requiredCount={REQUIRED_MONTHLY_SLOTS}
                excludeRequestId={confirmedBooking.id}
                refreshKey={slotRefreshKey}
              />
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingConfirmedSlots(false)}
                  className="px-4 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    confirmedDraftSlots.length !== REQUIRED_MONTHLY_SLOTS ||
                    savingConfirmedSlots
                  }
                  onClick={saveConfirmedSlots}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full shinzo-gradient text-xs sm:text-sm font-semibold text-white disabled:opacity-50"
                >
                  {savingConfirmedSlots && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Updated Slots
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  async function submitBooking() {
    if (!selectedPlan || !selectedVehicleId || !selectedAddressId) {
      setError("Please complete plan, vehicle, and address selection.");
      return;
    }
    const sortedSlots = [...scheduledSlots].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    if (sortedSlots.length !== REQUIRED_MONTHLY_SLOTS) {
      setError(`Please select ${REQUIRED_MONTHLY_SLOTS} slots on the 1-month calendar.`);
      return;
    }
    const primaryDate = sortedSlots[0].date;
    const primarySlot = sortedSlots[0].timeSlot;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan.id,
          serviceType,
          vehicleId: selectedVehicleId,
          secondaryVehicleId: secondaryVehicleId || null,
          addressId: selectedAddressId,
          preferredDate: primaryDate,
          timeSlot: primarySlot,
          scheduledSlots: sortedSlots,
          specialInstructions: specialInstructions || null,
          offerCode: matchedOffer ? matchedOffer.code : null,
          requestSubscription: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to submit booking");
      }
      setConfirmedBooking(json.data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking submission failed");
      setSlotRefreshKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  const canGoNext =
    (step === 0 && Boolean(selectedPlan)) ||
    (step === 1 && Boolean(selectedVehicleId)) ||
    (step === 2 && Boolean(selectedAddressId)) ||
    (step === 3 && scheduledSlots.length === REQUIRED_MONTHLY_SLOTS);

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      {/* Compact Phone-Friendly Stepper */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto">
          {WIZARD_STEPS.map((label, idx) => {
            const completed = idx < step;
            const active = idx === step;
            return (
              <button
                key={label}
                type="button"
                disabled={idx > step}
                onClick={() => idx <= step && setStep(idx)}
                className={`flex items-center gap-1.5 text-xs whitespace-nowrap px-3 py-2 rounded-full transition ${
                  active
                    ? "shinzo-gradient text-white font-semibold"
                    : completed
                    ? "bg-[#F2F5F9] text-[#1D3247] border border-slate-200 font-semibold"
                    : "text-slate-400"
                }`}
              >
                <span className="font-mono">0{idx + 1}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-5 sm:p-8">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1C2A]">
                  Choose Your Cleaning Plan
                </h2>
                <p className="text-sm text-[#64748B] mt-1">
                  Select Car Care, Bike Care, or the Combo Plan.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.map((plan) => {
                  const active = plan.id === selectedPlanId;
                  const Icon =
                    plan.vehicle_category === "bike"
                      ? Bike
                      : plan.vehicle_category === "combo"
                      ? Sparkles
                      : Car;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`text-left p-5 rounded-2xl border transition flex flex-col justify-between ${
                        active
                          ? "bg-[#F2F5F9] border-[#1D3247] ring-2 ring-[#1D3247]/15"
                          : "bg-white border-slate-200 hover:border-slate-200"
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <Icon className="w-5 h-5 text-[#1D3247]" />
                          {plan.savings_label && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold shinzo-gradient text-white">
                              {plan.savings_label}
                            </span>
                          )}
                        </div>
                        <div className="font-display font-bold text-lg text-[#0F1C2A]">
                          {plan.name}
                        </div>
                        <div className="font-display text-2xl font-bold text-[#0F1C2A]">
                          ₹{Math.round(plan.monthly_price)}
                          <span className="text-xs font-normal text-[#64748B]">
                            /mo
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {plan.frequency_label} · {plan.cleanings_per_month} visits
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 text-xs flex items-center gap-1.5 font-semibold text-[#1D3247]">
                        <Check className="w-3.5 h-3.5" />
                        {active ? "Selected" : "Tap to select"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1C2A]">
                    Select or Add Your Vehicle
                  </h2>
                  <p className="text-sm text-[#64748B] mt-1">
                    Choose the vehicle for this service request.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddVehicle((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-[#F2F5F9] text-xs font-semibold text-[#1D3247]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddVehicle ? "Hide Form" : "Add Vehicle"}
                </button>
              </div>

              {vehicles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {vehicles.map((v) => {
                    const active = v.id === selectedVehicleId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVehicleId(v.id)}
                        className={`text-left p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                          active
                            ? "bg-[#F2F5F9] border-[#1D3247] ring-2 ring-[#1D3247]/15"
                            : "bg-white border-slate-200 hover:border-slate-200"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-mono uppercase text-[#1D3247] font-semibold">
                            {v.vehicle_type} · {v.registration_number}
                          </div>
                          {(v.brand || v.model) && (
                            <div className="font-display font-bold text-[#0F1C2A] mt-0.5">
                              {[v.brand, v.model].filter(Boolean).join(" ")}
                            </div>
                          )}
                          {v.color && (
                            <div className="text-xs text-[#64748B]">
                              Colour: {v.color}
                            </div>
                          )}
                        </div>
                        {active && (
                          <CheckCircle2 className="w-5 h-5 text-[#1D3247] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedPlan?.vehicle_category === "combo" &&
                vehicles.length > 1 && (
                  <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
                    <label className="block text-xs font-semibold text-[#1D3247]">
                      Secondary Vehicle for Combo Plan (Optional)
                    </label>
                    <select
                      value={secondaryVehicleId}
                      onChange={(e) => setSecondaryVehicleId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                    >
                      <option value="">Select second vehicle (optional)</option>
                      {vehicles
                        .filter((v) => v.id !== selectedVehicleId)
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.vehicle_type.toUpperCase()} —{" "}
                            {[v.brand, v.model].filter(Boolean).length > 0
                              ? `${[v.brand, v.model].filter(Boolean).join(" ")} (${v.registration_number})`
                              : v.registration_number}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

              {showAddVehicle && (
                <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <h3 className="font-display font-bold text-[#0F1C2A] mb-4">
                    Add Vehicle Details
                  </h3>
                  <VehicleForm
                    defaultType={
                      selectedPlan?.vehicle_category === "bike" ? "bike" : "car"
                    }
                    defaultPhone={user.phone || ""}
                    onCreated={(v) => {
                      setVehicles((prev) => [v, ...prev]);
                      setSelectedVehicleId(v.id);
                      setShowAddVehicle(false);
                    }}
                    onCancel={
                      vehicles.length > 0
                        ? () => setShowAddVehicle(false)
                        : undefined
                    }
                  />
                </div>
              )}
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1C2A]">
                    Select Service Address
                  </h2>
                  <p className="text-sm text-[#64748B] mt-1">
                    Where should our doorstep specialist clean your vehicle?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-[#F2F5F9] text-xs font-semibold text-[#1D3247]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddAddress ? "Hide Form" : "Add Address"}
                </button>
              </div>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const active = addr.id === selectedAddressId;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`text-left p-4 rounded-2xl border transition space-y-1 ${
                          active
                            ? "bg-[#F2F5F9] border-[#1D3247] ring-2 ring-[#1D3247]/15"
                            : "bg-white border-slate-200 hover:border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-[#1D3247] font-semibold">
                            <MapPin className="w-3.5 h-3.5" />
                            {addr.label}
                          </span>
                          {active && (
                            <CheckCircle2 className="w-4 h-4 text-[#1D3247]" />
                          )}
                        </div>
                        <div className="text-sm font-bold text-[#0F1C2A]">
                          {addr.apartment_building
                            ? `${addr.apartment_building}, `
                            : ""}
                          {addr.full_address}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {addr.area_locality}, {addr.city} – {addr.pin_code}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {showAddAddress && (
                <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <h3 className="font-display font-bold text-[#0F1C2A] mb-4">
                    Add Doorstep Service Address
                  </h3>
                  <AddressForm
                    defaultCity={defaultCity}
                    onCreated={(addr) => {
                      setAddresses((prev) => [addr, ...prev]);
                      setSelectedAddressId(addr.id);
                      setShowAddAddress(false);
                    }}
                    onCancel={
                      addresses.length > 0
                        ? () => setShowAddAddress(false)
                        : undefined
                    }
                  />
                </div>
              )}
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1C2A]">
                  Preferred Date, Slot & Instructions
                </h2>
                <p className="text-sm text-[#64748B] mt-1">
                  Pick {REQUIRED_MONTHLY_SLOTS} slots across the 1-month calendar. You can edit them anytime after saving.
                </p>
              </div>

              <MonthlySlotPicker
                value={scheduledSlots}
                onChange={(slots) => {
                  setScheduledSlots(slots);
                  if (slots.length > 0) {
                    const sorted = [...slots].sort((a, b) =>
                      a.date.localeCompare(b.date)
                    );
                    setPreferredDate(sorted[0].date);
                    setTimeSlot(sorted[0].timeSlot);
                  }
                }}
                requiredCount={REQUIRED_MONTHLY_SLOTS}
                refreshKey={slotRefreshKey}
              />

              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#1D3247] mb-1.5">
                  <Tag className="w-4 h-4 text-[#1D3247]" />
                  Offer Code (Optional)
                </label>
                <input
                  type="text"
                  value={offerCode}
                  onChange={(e) =>
                    setOfferCode(e.target.value.toUpperCase())
                  }
                  placeholder="e.g. SHINZOFIRST"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] font-mono uppercase focus:outline-none focus:border-[#1D3247]"
                />
                {matchedOffer && (
                  <p className="text-xs text-emerald-700 font-semibold mt-1">
                    Offer {matchedOffer.code} applied!
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1.5">
                  Special Instructions for Cleaning Team
                </label>
                <textarea
                  rows={3}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Parking bay number, security gate code, or areas needing extra care..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D3247]"
                />
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1C2A]">
                  Review Subscription & Pricing
                </h2>
                <p className="text-sm text-[#64748B] mt-1">
                  Verify your booking details before submitting.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1">
                  <div className="text-xs text-[#64748B]">Plan</div>
                  <div className="font-display font-bold text-[#0F1C2A]">
                    {selectedPlan?.name}
                  </div>
                  <div className="text-xs text-[#475569]">
                    {selectedPlan?.frequency_label} ({selectedPlan?.cleanings_per_month} cleanings/month)
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1">
                  <div className="text-xs text-[#64748B]">Vehicle</div>
                  {(selectedVehicle?.brand || selectedVehicle?.model) ? (
                    <>
                      <div className="font-display font-bold text-[#0F1C2A]">
                        {[selectedVehicle?.brand, selectedVehicle?.model]
                          .filter(Boolean)
                          .join(" ")}
                      </div>
                      <div className="text-xs font-mono text-[#475569]">
                        {selectedVehicle?.registration_number}
                        {selectedVehicle?.color
                          ? ` · ${selectedVehicle.color}`
                          : ""}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-display font-bold font-mono text-[#0F1C2A]">
                        {selectedVehicle?.registration_number}
                      </div>
                      {selectedVehicle?.color && (
                        <div className="text-xs text-[#475569]">
                          {selectedVehicle.color}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1">
                  <div className="text-xs text-[#64748B]">Service Address</div>
                  <div className="font-bold text-[#0F1C2A]">
                    {selectedAddress?.label} — {selectedAddress?.area_locality}
                  </div>
                  <div className="text-xs text-[#475569]">
                    {selectedAddress?.full_address}, {selectedAddress?.city} – {selectedAddress?.pin_code}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-[#64748B]">
                      Monthly Schedule ({scheduledSlots.length} slots selected)
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D3247] hover:underline"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit Slots
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[...scheduledSlots]
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((slot) => (
                        <span
                          key={slot.date}
                          className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-mono text-[#0F1C2A]"
                        >
                          {slot.date} · {slot.timeSlot.split("–")[0].trim()}
                        </span>
                      ))}
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#F2F5F9] border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#64748B]">
                    Monthly Subscription Total
                  </div>
                  <div className="font-display text-3xl font-bold text-[#0F1C2A]">
                    ₹{Math.round(finalPrice)}
                    <span className="text-sm font-normal text-[#64748B]">
                      /month
                    </span>
                  </div>
                  {matchedOffer && (
                    <div className="text-xs text-emerald-700 font-semibold">
                      Includes {matchedOffer.code} discount
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2.5 max-w-sm text-xs text-[#475569]">
                  <ShieldAlert className="w-4 h-4 text-[#1D3247] shrink-0 mt-0.5" />
                  <span>
                    {paymentGatewayEnabled
                      ? "Online payment gateway enabled."
                      : "Your booking will be created as Pending with payment unpaid until verified by SHINZO."}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0 || submitting}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="min-h-[46px] inline-flex items-center gap-2 px-5 py-3 rounded-full border border-slate-200 text-sm font-semibold text-[#0F1C2A] hover:bg-slate-50 disabled:opacity-35"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {step < WIZARD_STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => setStep((s) => s + 1)}
              className="min-h-[46px] inline-flex items-center gap-2 px-6 py-3 rounded-full shinzo-gradient shinzo-glow text-sm font-semibold text-white hover:brightness-105 disabled:opacity-40"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={submitBooking}
              className="min-h-[48px] inline-flex items-center gap-2 px-7 py-3.5 rounded-full shinzo-gradient shinzo-glow text-sm font-semibold text-white hover:brightness-105 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
