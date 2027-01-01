"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Car,
  MapPin,
  Layers,
  History,
  User,
  LogOut,
  Plus,
  Trash2,
  Phone,
  MessageCircle,
  Bell,
  Clock,
  Loader2,
  X,
  Pencil,
} from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { BookingStatusBadge } from "@/components/ui/BookingStatusBadge";
import { VehicleForm } from "@/features/vehicles/VehicleForm";
import { AddressForm } from "@/features/booking/AddressForm";
import {
  MonthlySlotPicker,
  REQUIRED_MONTHLY_SLOTS,
} from "@/features/booking/MonthlySlotPicker";
import { TIME_SLOTS } from "@/lib/validation";
import type {
  CustomerAddress,
  CustomerSubscription,
  NotificationItem,
  Profile,
  ScheduledSlot,
  ServiceHistoryEntry,
  ServiceRequest,
  SiteConfig,
  SubscriptionPlan,
  Vehicle,
} from "@/types";

type TabKey =
  | "bookings"
  | "subscriptions"
  | "vehicles"
  | "addresses"
  | "history"
  | "profile";

export function CustomerDashboardClient({
  initialUser,
  initialVehicles,
  initialAddresses,
  initialRequests,
  initialSubscriptions,
  initialHistory,
  initialNotifications,
  plans,
  config,
}: {
  initialUser: Profile;
  initialVehicles: Vehicle[];
  initialAddresses: CustomerAddress[];
  initialRequests: ServiceRequest[];
  initialSubscriptions: CustomerSubscription[];
  initialHistory: ServiceHistoryEntry[];
  initialNotifications: NotificationItem[];
  plans: SubscriptionPlan[];
  config: SiteConfig;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("bookings");
  const [user, setUser] = useState<Profile>(initialUser);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [addresses, setAddresses] =
    useState<CustomerAddress[]>(initialAddresses);
  const [requests, setRequests] = useState<ServiceRequest[]>(initialRequests);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);

  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);

  const [actionTarget, setActionTarget] = useState<{
    request: ServiceRequest;
    mode: "reschedule" | "skip" | "cancel";
  } | null>(null);
  const [actionDate, setActionDate] = useState("");
  const [actionSlot, setActionSlot] = useState<string>(TIME_SLOTS[0]);
  const [actionReason, setActionReason] = useState("");
  const [actionSaving, setActionSaving] = useState(false);

  const [slotsTarget, setSlotsTarget] = useState<ServiceRequest | null>(null);
  const [draftSlots, setDraftSlots] = useState<ScheduledSlot[]>([]);
  const [slotsSaving, setSlotsSaving] = useState(false);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  const [profileName, setProfileName] = useState(initialUser.full_name);
  const [profilePhone, setProfilePhone] = useState(initialUser.phone);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleDeleteVehicle(id: string) {
    const res = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setFeedback(json.error || "Cannot remove vehicle");
      return;
    }
    setVehicles((prev) => prev.filter((v) => v.id !== id));
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setFeedback(json.error || "Cannot remove address");
      return;
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  }

  async function submitBookingAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionTarget) return;
    setActionSaving(true);
    try {
      const res = await fetch(`/api/bookings/${actionTarget.request.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionTarget.mode,
          preferredDate:
            actionTarget.mode === "reschedule" ? actionDate : undefined,
          timeSlot: actionTarget.mode === "reschedule" ? actionSlot : undefined,
          reason: actionReason,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Action failed");
      setRequests((prev) =>
        prev.map((r) =>
          r.id === actionTarget.request.id
            ? { ...r, ...json.data.booking }
            : r
        )
      );
      setActionTarget(null);
      setActionReason("");
      setFeedback("Your service request update has been submitted.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Update failed");
    } finally {
      setActionSaving(false);
    }
  }

  async function saveUpdatedSlots() {
    if (!slotsTarget || draftSlots.length !== REQUIRED_MONTHLY_SLOTS) return;
    setSlotsSaving(true);
    try {
      const res = await fetch(`/api/bookings/${slotsTarget.id}/slots`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledSlots: draftSlots }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Failed to update slots");
      setRequests((prev) =>
        prev.map((r) =>
          r.id === slotsTarget.id ? { ...r, ...json.data.booking } : r
        )
      );
      setSlotsTarget(null);
      setFeedback("Your 12 monthly schedule slots have been updated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Slot update failed");
      setSlotRefreshKey((k) => k + 1);
    } finally {
      setSlotsSaving(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: profileName, phone: profilePhone }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setUser(json.data.user);
      setProfileMsg("Profile updated successfully.");
    } else {
      setProfileMsg(json.error || "Failed to update profile");
    }
  }

  async function markRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }

  const tabs: Array<{ key: TabKey; label: string; icon: React.ElementType }> = [
    { key: "bookings", label: "Bookings", icon: Calendar },
    { key: "subscriptions", label: "Plans", icon: Layers },
    { key: "vehicles", label: "Vehicles", icon: Car },
    { key: "addresses", label: "Addresses", icon: MapPin },
    { key: "history", label: "History", icon: History },
    { key: "profile", label: "Profile", icon: User },
  ];

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex flex-col">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <ShinzoLogo size="sm" showSubtitle />

          <div className="flex items-center gap-2">
            <Link
              href="/book"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full shinzo-gradient shinzo-glow text-xs sm:text-sm font-semibold text-white"
            >
              <Plus className="w-4 h-4" />
              New Booking
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F1C2A]"
            >
              <LogOut className="w-3.5 h-3.5 text-[#1D3247]" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 lg:pb-12 flex-1 space-y-5">
        {/* Welcome Summary Card */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#1D3247] font-semibold">
              Customer Portal
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A] mt-0.5">
              Welcome, {user.full_name}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              {user.email} · {user.phone || "Add mobile in Profile tab"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
              <div className="font-display text-xl font-bold text-[#0F1C2A]">
                {requests.length}
              </div>
              <div className="text-[11px] text-[#64748B]">Requests</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
              <div className="font-display text-xl font-bold text-[#0F1C2A]">
                {vehicles.length}
              </div>
              <div className="text-[11px] text-[#64748B]">Vehicles</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
              <div className="font-display text-xl font-bold text-[#0F1C2A]">
                {addresses.length}
              </div>
              <div className="text-[11px] text-[#64748B]">Addresses</div>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-sm text-[#1D3247] flex items-center justify-between gap-2">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Horizontal Scrollable Pill Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? "shinzo-gradient text-white shinzo-glow"
                    : "bg-white border border-slate-200 text-[#475569] hover:border-slate-200"
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
                {t.key === "history" && unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#2C4A68] text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === "bookings" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1C2A]">
                Service Requests & Schedules
              </h2>
              <Link
                href="/book"
                className="text-xs sm:text-sm font-semibold text-[#1D3247] hover:underline"
              >
                + Schedule Cleaning
              </Link>
            </div>

            {requests.length === 0 ? (
              <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200 text-center space-y-4">
                <p className="text-[#475569]">
                  You haven&apos;t submitted any service requests yet.
                </p>
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full shinzo-gradient font-semibold text-sm text-white"
                >
                  Book Your First Cleaning
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#1D3247]">
                          {req.booking_code}
                        </span>
                        <BookingStatusBadge status={req.status} />
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F8FAFC] border border-slate-200 text-[11px] font-mono text-[#475569]">
                          Payment: {req.payment_status}
                        </span>
                      </div>

                      <div className="font-display text-base sm:text-lg font-bold text-[#0F1C2A]">
                        {req.plan?.name || req.service_type} —{" "}
                        {req.vehicle
                          ? `${req.vehicle.brand} ${req.vehicle.model} (${req.vehicle.registration_number})`
                          : "Vehicle"}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#1D3247]" />
                          {req.preferred_date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#1D3247]" />
                          {req.time_slot}
                        </span>
                        {req.address && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#1D3247]" />
                            {req.address.area_locality}, {req.address.city}
                          </span>
                        )}
                      </div>

                      {req.scheduled_slots && req.scheduled_slots.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {[...req.scheduled_slots]
                            .sort((a, b) => a.date.localeCompare(b.date))
                            .map((s) => (
                              <span
                                key={s.date}
                                className="px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-slate-200 text-[10px] font-mono text-[#475569]"
                              >
                                {s.date} · {s.timeSlot.split("–")[0].trim()}
                              </span>
                            ))}
                        </div>
                      )}

                      {req.assignment?.staff && (
                        <div className="text-xs font-semibold text-emerald-700">
                          Assigned Specialist: {req.assignment.staff.full_name} ({req.assignment.staff.phone})
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                      <div className="mr-auto lg:mr-3 font-display text-lg font-bold text-[#0F1C2A]">
                        ₹{Math.round(req.quoted_amount)}
                      </div>
                      {!["Completed", "Cancelled"].includes(req.status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const initial =
                                req.scheduled_slots && req.scheduled_slots.length > 0
                                  ? req.scheduled_slots
                                  : [{ date: req.preferred_date, timeSlot: req.time_slot }];
                              setDraftSlots(initial);
                              setSlotsTarget(req);
                            }}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F2F5F9] border border-slate-200 hover:border-[#1D3247] text-xs font-semibold text-[#1D3247]"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit Slots
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionDate(req.preferred_date);
                              setActionSlot(req.time_slot);
                              setActionTarget({
                                request: req,
                                mode: "reschedule",
                              });
                            }}
                            className="min-h-[38px] px-3.5 py-2 rounded-full bg-[#F8FAFC] border border-slate-200 hover:border-[#1D3247] text-xs font-semibold text-[#0F1C2A]"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActionTarget({ request: req, mode: "skip" })
                            }
                            className="min-h-[38px] px-3.5 py-2 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800"
                          >
                            Skip
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActionTarget({ request: req, mode: "cancel" })
                            }
                            className="min-h-[38px] px-3.5 py-2 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "subscriptions" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F1C2A] mb-3">
                Your Subscriptions
              </h2>
              {initialSubscriptions.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No subscription records yet. Choose a plan below to get started.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {initialSubscriptions.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-[#0F1C2A]">
                          {sub.plan?.name || "SHINZO Plan"}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono uppercase bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
                          {sub.status}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-[#1D3247]">
                        ₹{Math.round(sub.monthly_amount)}/month
                      </div>
                      {sub.vehicle && (
                        <div className="text-xs text-[#475569]">
                          Vehicle: {sub.vehicle.brand} {sub.vehicle.model} (
                          {sub.vehicle.registration_number})
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-[#0F1C2A] mb-3">
                Available SHINZO Plans
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.map((p) => (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="font-display font-bold text-[#0F1C2A]">
                        {p.name}
                      </div>
                      <div className="text-2xl font-display font-bold text-[#0F1C2A] mt-1">
                        ₹{Math.round(p.monthly_price)}
                        <span className="text-xs font-normal text-[#64748B]">
                          /month
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1.5">
                        {p.frequency_label} · {p.cleanings_per_month} cleanings
                      </p>
                    </div>
                    <Link
                      href={`/book?plan=${p.slug}`}
                      className="block text-center py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                    >
                      Select Plan
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "vehicles" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
                Saved Vehicles
              </h2>
              <button
                type="button"
                onClick={() => setShowVehicleModal((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
              >
                <Plus className="w-4 h-4" />
                Add Vehicle
              </button>
            </div>

            {showVehicleModal && (
              <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <VehicleForm
                  defaultPhone={user.phone || ""}
                  onCreated={(v) => {
                    setVehicles((p) => [v, ...p]);
                    setShowVehicleModal(false);
                  }}
                  onCancel={() => setShowVehicleModal(false)}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono uppercase text-[#1D3247] font-semibold">
                      {v.vehicle_type}
                    </span>
                    <div className="font-display font-bold text-lg text-[#0F1C2A]">
                      {v.brand} {v.model}
                    </div>
                    <div className="font-mono text-xs text-[#475569]">
                      {v.registration_number}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      Colour: {v.color}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteVehicle(v.id)}
                    aria-label="Delete vehicle"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "addresses" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
                Service Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddressModal((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
              >
                <Plus className="w-4 h-4" />
                Add Address
              </button>
            </div>

            {showAddressModal && (
              <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <AddressForm
                  defaultCity={config.service_coverage.cities[0] || "Bengaluru"}
                  onCreated={(a) => {
                    setAddresses((p) => [a, ...p]);
                    setShowAddressModal(false);
                  }}
                  onCancel={() => setShowAddressModal(false)}
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 text-sm">
                    <div className="text-xs font-mono uppercase text-[#1D3247] font-semibold">
                      {a.label} {a.is_default ? "· Default" : ""}
                    </div>
                    <div className="font-bold text-[#0F1C2A]">
                      {a.apartment_building ? `${a.apartment_building}, ` : ""}
                      {a.full_address}
                    </div>
                    <div className="text-xs text-[#475569]">
                      {a.area_locality}, {a.city} – {a.pin_code}
                    </div>
                    {a.instructions && (
                      <div className="text-xs text-[#64748B]">
                        Note: {a.instructions}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(a.id)}
                    aria-label="Delete address"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "history" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#1D3247]" />
                Notifications
              </h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-[#64748B]">No alerts yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-2xl border text-sm ${
                        n.is_read
                          ? "bg-[#F8FAFC] border-slate-200 text-[#64748B]"
                          : "bg-[#F2F5F9] border-slate-200 text-[#0F1C2A]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{n.title}</span>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => markRead(n.id)}
                            className="text-[11px] font-semibold text-[#1D3247] hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="text-xs mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
                <History className="w-5 h-5 text-[#1D3247]" />
                Service Activity History
              </h2>
              {initialHistory.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  Service events will appear here after your first booking.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {initialHistory.map((h) => (
                    <div
                      key={h.id}
                      className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#0F1C2A]">
                        <span>{h.action}</span>
                        <span className="font-mono text-[#64748B]">
                          {h.created_at.slice(0, 10)}
                        </span>
                      </div>
                      {h.notes && (
                        <p className="text-[#475569]">{h.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={saveProfile}
              className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
                Manage Profile
              </h2>
              {profileMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {profileMsg}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Mobile Number
                </label>
                <input
                  required
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Email (Account ID)
                </label>
                <input
                  disabled
                  type="email"
                  value={user.email}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-6 py-2.5 rounded-full shinzo-gradient text-sm font-semibold text-white"
              >
                Save Changes
              </button>
            </form>

            <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
                SHINZO Support Concierge
              </h2>
              <p className="text-sm text-[#475569]">
                Need urgent assistance with a visit, gate pass, or subscription
                change?
              </p>
              <div className="space-y-3">
                <a
                  href={`tel:${config.contact.phone}`}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 hover:border-[#1D3247]"
                >
                  <Phone className="w-5 h-5 text-[#1D3247]" />
                  <div>
                    <div className="text-xs text-[#64748B]">Call SHINZO</div>
                    <div className="font-mono font-bold text-[#0F1C2A]">
                      {config.contact.phone_display}
                    </div>
                  </div>
                </a>
                <a
                  href={`https://wa.me/${config.contact.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-700" />
                  <div>
                    <div className="text-xs text-emerald-800">WhatsApp</div>
                    <div className="font-semibold text-[#0F1C2A]">
                      Message Support Team
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Skip / Reschedule / Cancel Modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={submitBookingAction}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1C2A] capitalize">
                {actionTarget.mode} Service ({actionTarget.request.booking_code})
              </h3>
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionTarget.mode === "reschedule" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    New Preferred Date *
                  </label>
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={actionDate}
                    onChange={(e) => setActionDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    New Time Slot *
                  </label>
                  <select
                    value={actionSlot}
                    onChange={(e) => setActionSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Reason / Note *
              </label>
              <textarea
                required
                rows={3}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Let our team know why you're updating this visit..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-[#475569]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={actionSaving}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full shinzo-gradient text-xs font-semibold text-white"
              >
                {actionSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}

      {slotsTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Edit Monthly Slots — {slotsTarget.booking_code}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Choose {REQUIRED_MONTHLY_SLOTS} dates and customize time slots for your month.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlotsTarget(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <MonthlySlotPicker
              value={draftSlots}
              onChange={setDraftSlots}
              requiredCount={REQUIRED_MONTHLY_SLOTS}
              anchorDateIso={slotsTarget.preferred_date}
              excludeRequestId={slotsTarget.id}
              refreshKey={slotRefreshKey}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSlotsTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={draftSlots.length !== REQUIRED_MONTHLY_SLOTS || slotsSaving}
                onClick={saveUpdatedSlots}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full shinzo-gradient text-xs font-semibold text-white disabled:opacity-50"
              >
                {slotsSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save 12 Slots
              </button>
            </div>
          </div>
        </div>
      )}

      <MobileBottomNav user={user} />
    </div>
  );
}
