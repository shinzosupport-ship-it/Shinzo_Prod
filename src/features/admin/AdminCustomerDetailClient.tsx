"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Car,
  Bike,
  MapPin,
  Layers,
  CheckCircle2,
  CreditCard,
  History,
  Bell,
  ShieldCheck,
  Phone,
  Mail,
  Calendar,
} from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import { BookingStatusBadge } from "@/components/ui/BookingStatusBadge";
import type { AdminCustomerFullProfile } from "@/services/admin.service";

export function AdminCustomerDetailClient({
  data,
}: {
  data: AdminCustomerFullProfile;
}) {
  const [isActive, setIsActive] = useState(data.profile.is_active);
  const [toggling, setToggling] = useState(false);

  const totalPaid = data.payments
    .filter((p) => p.status === "paid" || p.status === "recorded")
    .reduce((acc, p) => acc + Number(p.amount), 0);

  async function toggleAccount() {
    setToggling(true);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: data.profile.id,
          isActive: !isActive,
        }),
      });
      if (res.ok) {
        setIsActive(!isActive);
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShinzoLogo size="sm" showSubtitle href="/admin" />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
              Customer Profile
            </span>
          </div>
          <Link
            href="/admin?tab=customers"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F1C2A]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#1D3247]" />
            Back to Customers
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Customer Header Card */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A]">
                {data.profile.full_name}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
                  isActive
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {isActive ? "Active Account" : "Deactivated"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-[#1D3247]" />
                {data.profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#1D3247]" />
                {data.profile.phone || "Not provided"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#1D3247]" />
                Joined {data.profile.created_at.slice(0, 10)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={toggling}
            onClick={toggleAccount}
            className={`min-h-[44px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition ${
              isActive
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            {isActive ? "Deactivate Customer" : "Activate Customer"}
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: "Registered Vehicles", value: data.vehicles.length },
            { label: "Saved Addresses", value: data.addresses.length },
            {
              label: "Current Plans",
              value: data.subscriptions.filter((s) => s.status === "active").length,
            },
            {
              label: "Completed Cleanings",
              value: data.completedCleanings.length,
            },
            {
              label: "Total Paid",
              value: `₹${Math.round(totalPaid)}`,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs"
            >
              <div className="text-xs text-[#64748B]">{stat.label}</div>
              <div className="font-display text-2xl font-bold text-[#0F1C2A] mt-1">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Addresses & Vehicles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#1D3247]" />
              Customer Addresses ({data.addresses.length})
            </h2>
            {data.addresses.length === 0 ? (
              <p className="text-sm text-[#64748B]">No addresses saved yet.</p>
            ) : (
              <div className="space-y-3">
                {data.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono uppercase font-bold text-[#1D3247]">
                        {addr.label}
                      </span>
                      {addr.is_default && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-[#0F1C2A]">
                      {addr.apartment_building ? `${addr.apartment_building}, ` : ""}
                      {addr.full_address}
                    </div>
                    <div className="text-xs text-[#475569]">
                      {addr.area_locality}, {addr.city} – {addr.pin_code}
                      {addr.landmark ? ` · Landmark: ${addr.landmark}` : ""}
                    </div>
                    {addr.instructions && (
                      <div className="text-xs text-[#64748B]">
                        Instructions: {addr.instructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
              <Car className="w-5 h-5 text-[#1D3247]" />
              Customer Vehicles ({data.vehicles.length})
            </h2>
            {data.vehicles.length === 0 ? (
              <p className="text-sm text-[#64748B]">No vehicles added yet.</p>
            ) : (
              <div className="space-y-3">
                {data.vehicles.map((v) => {
                  const Icon = v.vehicle_type === "bike" ? Bike : Car;
                  return (
                    <div
                      key={v.id}
                      className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-[#1D3247] font-semibold">
                          <Icon className="w-3.5 h-3.5" />
                          {v.vehicle_type} · {v.registration_number}
                        </div>
                        <div className="font-display font-bold text-[#0F1C2A]">
                          {v.brand} {v.model}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          Colour: {v.color} · Added {v.created_at.slice(0, 10)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Current Subscription Plans */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1D3247]" />
            Customer Subscription Plans ({data.subscriptions.length})
          </h2>
          {data.subscriptions.length === 0 ? (
            <p className="text-sm text-[#64748B]">No subscriptions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                    <th className="p-3">Plan</th>
                    <th className="p-3">Vehicle</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Period</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.subscriptions.map((sub) => (
                    <tr key={sub.id}>
                      <td className="p-3 font-bold text-[#0F1C2A]">
                        {sub.plan?.name || "Subscription"}
                      </td>
                      <td className="p-3 text-[#475569]">
                        {sub.vehicle
                          ? `${sub.vehicle.brand} ${sub.vehicle.model} (${sub.vehicle.registration_number})`
                          : "—"}
                      </td>
                      <td className="p-3 font-mono font-semibold text-[#1D3247]">
                        ₹{Math.round(sub.monthly_amount)}/mo
                      </td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono uppercase bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
                          {sub.status}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-[#64748B]">
                        {sub.start_date
                          ? `${sub.start_date} → ${sub.end_date || "Ongoing"}`
                          : `Requested ${sub.created_at.slice(0, 10)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Completed Cleanings & All Service Requests */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Completed Cleanings ({data.completedCleanings.length}) & All Service Requests ({data.requests.length})
          </h2>
          {data.requests.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No service requests submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                    <th className="p-3">Booking ID</th>
                    <th className="p-3">Plan & Vehicle</th>
                    <th className="p-3">Date & Slot</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Assigned Staff</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.requests.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-mono font-bold text-[#1D3247]">
                        {r.booking_code}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-[#0F1C2A]">
                          {r.plan?.name || r.service_type}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {r.vehicle?.brand} {r.vehicle?.model} (
                          {r.vehicle?.registration_number})
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium">{r.preferred_date}</div>
                        <div className="text-xs text-[#64748B]">
                          {r.time_slot}
                        </div>
                      </td>
                      <td className="p-3 text-xs text-[#475569]">
                        {r.address?.area_locality}, {r.address?.city}
                      </td>
                      <td className="p-3 text-xs">
                        {r.assignment?.staff ? (
                          <Link
                            href={`/admin/staff/${r.assignment.staff.id}`}
                            className="font-semibold text-[#1D3247] hover:underline"
                          >
                            {r.assignment.staff.full_name}
                          </Link>
                        ) : (
                          "Unassigned"
                        )}
                      </td>
                      <td className="p-3 text-xs font-mono">
                        ₹{Math.round(r.quoted_amount)} · {r.payment_status}
                      </td>
                      <td className="p-3">
                        <BookingStatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Payment Details */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#1D3247]" />
            Payment History ({data.payments.length})
          </h2>
          {data.payments.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No recorded payment transactions yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                    <th className="p-3">Date</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Provider</th>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="p-3 font-mono text-xs">
                        {(pay.paid_at || pay.created_at).slice(0, 16)}
                      </td>
                      <td className="p-3 font-bold text-[#0F1C2A]">
                        ₹{Math.round(pay.amount)} {pay.currency}
                      </td>
                      <td className="p-3 text-[#475569]">{pay.provider}</td>
                      <td className="p-3 font-mono text-xs">
                        {pay.provider_reference || "—"}
                      </td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700">
                          {pay.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Customer Logs: Service Activity, Notifications & Admin Audit Trail */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F1C2A] flex items-center gap-2">
              <History className="w-4 h-4 text-[#1D3247]" />
              Service Activity Logs ({data.history.length})
            </h2>
            {data.history.length === 0 ? (
              <p className="text-xs text-[#64748B]">No service logs yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {data.history.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-bold text-[#0F1C2A]">
                      <span>{h.action}</span>
                      <span className="font-mono text-[#64748B]">
                        {h.created_at.slice(0, 10)}
                      </span>
                    </div>
                    {h.previous_status && (
                      <div className="text-[11px] font-mono text-[#1D3247]">
                        {h.previous_status} → {h.new_status}
                      </div>
                    )}
                    {h.notes && <p className="text-[#475569]">{h.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F1C2A] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1D3247]" />
              Customer Notifications ({data.notifications.length})
            </h2>
            {data.notifications.length === 0 ? (
              <p className="text-xs text-[#64748B]">No notifications sent.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {data.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-bold text-[#0F1C2A]">
                      <span>{n.title}</span>
                      <span className="font-mono text-[#64748B]">
                        {n.created_at.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-[#475569]">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F1C2A] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D3247]" />
              Account Audit Logs ({data.auditLogs.length})
            </h2>
            {data.auditLogs.length === 0 ? (
              <p className="text-xs text-[#64748B]">No audit entries yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {data.auditLogs.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-mono font-semibold text-[#0F1C2A]">
                      <span>{a.action}</span>
                      <span className="text-[#64748B]">
                        {a.created_at.slice(0, 10)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Actor role: {a.actor_role || "system"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
