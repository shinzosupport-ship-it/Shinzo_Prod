"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  UserCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Loader2,
  Pencil,
  History,
} from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import { BookingStatusBadge } from "@/components/ui/BookingStatusBadge";
import type { AdminStaffFullProfile } from "@/services/admin.service";
import type { StaffComplaint } from "@/types";

export function AdminStaffDetailClient({
  initialData,
}: {
  initialData: AdminStaffFullProfile;
}) {
  const [staff, setStaff] = useState(initialData.staff);
  const [complaints, setComplaints] = useState<StaffComplaint[]>(
    initialData.complaints
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: initialData.staff.full_name,
    phone: initialData.staff.phone,
    fatherName: initialData.staff.father_name || "",
    aadharNumber: initialData.staff.aadhar_number || "",
    address: initialData.staff.address || "",
    serviceArea: initialData.staff.service_area,
    vehicleSpecialty: initialData.staff.vehicle_specialty,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [complaintForm, setComplaintForm] = useState({
    customerId: "",
    serviceRequestId: "",
    subject: "",
    description: "",
    severity: "medium" as "low" | "medium" | "high",
  });
  const [addingComplaint, setAddingComplaint] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function toggleStatus() {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId: staff.id, isActive: !staff.is_active }),
    });
    if (res.ok) {
      setStaff((s) => ({ ...s, is_active: !s.is_active }));
      setFeedback(
        `${staff.full_name} marked ${!staff.is_active ? "Active" : "Deactivated"}.`
      );
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/staff/${staff.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to update staff profile");
      }
      setStaff((prev) => ({ ...prev, ...json.data.staff }));
      setEditingProfile(false);
      setFeedback("Staff personal & KYC details updated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingProfile(false);
    }
  }

  async function submitComplaint(e: React.FormEvent) {
    e.preventDefault();
    setAddingComplaint(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/staff/${staff.id}/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...complaintForm,
          customerId: complaintForm.customerId || null,
          serviceRequestId: complaintForm.serviceRequestId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to log complaint");
      }
      const customerObj =
        initialData.customersSummary.find(
          (c) => c.id === complaintForm.customerId
        ) || null;
      setComplaints((prev) => [
        {
          ...json.data.complaint,
          customer: customerObj
            ? { ...customerObj, phone: "" }
            : null,
        },
        ...prev,
      ]);
      setComplaintForm({
        customerId: "",
        serviceRequestId: "",
        subject: "",
        description: "",
        severity: "medium",
      });
      setFeedback("Complaint / issue recorded on staff profile.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to save issue");
    } finally {
      setAddingComplaint(false);
    }
  }

  async function updateComplaintStatus(
    id: string,
    status: "open" | "investigating" | "resolved"
  ) {
    const res = await fetch(`/api/admin/staff/${staff.id}/complaints`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
      setFeedback(`Complaint status updated to ${status}.`);
    }
  }

  const openComplaintsCount = complaints.filter(
    (c) => c.status !== "resolved"
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShinzoLogo size="sm" showSubtitle href="/admin" />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
              Staff Profile
            </span>
          </div>
          <Link
            href="/admin?tab=staff"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F1C2A]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#1D3247]" />
            Back to Staff List
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-[#F2F5F9] border border-slate-300 text-sm text-[#0F1C2A]">
            {feedback}
          </div>
        )}

        {/* Staff Header */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A]">
                {staff.full_name}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
                  staff.is_active
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {staff.is_active ? "Active Specialist" : "Deactivated"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-[#1D3247]" />
                {staff.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#1D3247]" />
                {staff.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#1D3247]" />
                Zone: {staff.service_area}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEditingProfile((p) => !p)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-[#F8FAFC] text-xs sm:text-sm font-semibold text-[#0F1C2A]"
            >
              <Pencil className="w-3.5 h-3.5 text-[#1D3247]" />
              {editingProfile ? "Cancel Edit" : "Edit KYC & Details"}
            </button>
            <button
              type="button"
              onClick={toggleStatus}
              className={`min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                staff.is_active
                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              {staff.is_active ? "Deactivate Staff" : "Activate Staff"}
            </button>
          </div>
        </div>

        {/* Live Staff Activity Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Currently Doing (In Progress)</span>
              <Clock className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="font-display text-3xl font-bold text-[#0F1C2A] mt-1">
              {initialData.activities.doingCount}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>In His Bucket (Assigned)</span>
              <Briefcase className="w-4 h-4 text-[#1D3247]" />
            </div>
            <div className="font-display text-3xl font-bold text-[#0F1C2A] mt-1">
              {initialData.activities.bucketCount}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Completed Cleanings</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-display text-3xl font-bold text-[#0F1C2A] mt-1">
              {initialData.activities.completedCount}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Open Complaints / Issues</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  openComplaintsCount > 0 ? "text-rose-600" : "text-slate-400"
                }`}
              />
            </div>
            <div className="font-display text-3xl font-bold text-[#0F1C2A] mt-1">
              {openComplaintsCount}
            </div>
          </div>
        </div>

        {/* Staff Personal & KYC Details (+ Inline Editor) */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
          <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#1D3247]" />
            Staff Personal, Father, Aadhar & Address Details
          </h2>

          {editingProfile ? (
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Father&apos;s Name
                  </label>
                  <input
                    value={profileForm.fatherName}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        fatherName: e.target.value,
                      }))
                    }
                    placeholder="Father's full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Aadhar Card Number (12 digits)
                  </label>
                  <input
                    value={profileForm.aadharNumber}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        aadharNumber: e.target.value,
                      }))
                    }
                    placeholder="XXXX XXXX XXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Phone Number *
                  </label>
                  <input
                    required
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Service Area *
                  </label>
                  <input
                    required
                    value={profileForm.serviceArea}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        serviceArea: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                    Vehicle Specialty
                  </label>
                  <select
                    value={profileForm.vehicleSpecialty}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        vehicleSpecialty: e.target.value as
                          | "car"
                          | "bike"
                          | "both",
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                  >
                    <option value="both">Cars & Bikes</option>
                    <option value="car">Cars Only</option>
                    <option value="bike">Bikes Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Residential Address
                </label>
                <textarea
                  rows={2}
                  value={profileForm.address}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Full residential address"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
              >
                {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Staff Details
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B]">Staff Name</div>
                <div className="font-bold text-[#0F1C2A] mt-0.5">
                  {staff.full_name}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B]">Father&apos;s Name</div>
                <div className="font-bold text-[#0F1C2A] mt-0.5">
                  {staff.father_name || "Not recorded (click Edit to add)"}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B] flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-[#1D3247]" />
                  Aadhar Card Number
                </div>
                <div className="font-mono font-bold text-[#0F1C2A] mt-0.5">
                  {staff.aadhar_number || "Not recorded (click Edit to add)"}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B]">Phone Number</div>
                <div className="font-mono font-bold text-[#0F1C2A] mt-0.5">
                  {staff.phone}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B]">
                  Service Zone & Specialty
                </div>
                <div className="font-bold text-[#0F1C2A] mt-0.5 capitalize">
                  {staff.service_area} · {staff.vehicle_specialty}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-xs text-[#64748B]">Residential Address</div>
                <div className="font-semibold text-[#0F1C2A] mt-0.5">
                  {staff.address || "Not recorded (click Edit to add)"}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Current Activities: In Progress & Bucket & Completed Jobs */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#1D3247]" />
            Staff Activities & Assigned Jobs ({initialData.allJobs.length})
          </h2>
          {initialData.allJobs.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No service jobs have been assigned to this staff member yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                    <th className="p-3">Booking ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Vehicle</th>
                    <th className="p-3">Date & Slot</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Bucket / Activity Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {initialData.allJobs.map((job) => (
                    <tr key={job.id}>
                      <td className="p-3 font-mono font-bold text-[#1D3247]">
                        {job.booking_code}
                      </td>
                      <td className="p-3">
                        {job.customer ? (
                          <Link
                            href={`/admin/customers/${job.customer.id}`}
                            className="font-semibold text-[#0F1C2A] hover:underline"
                          >
                            {job.customer.full_name}
                          </Link>
                        ) : (
                          "Customer"
                        )}
                      </td>
                      <td className="p-3 text-xs text-[#475569]">
                        {job.vehicle?.brand} {job.vehicle?.model} (
                        {job.vehicle?.registration_number})
                      </td>
                      <td className="p-3">
                        <div className="font-medium">{job.preferred_date}</div>
                        <div className="text-xs text-[#64748B]">
                          {job.time_slot}
                        </div>
                      </td>
                      <td className="p-3 text-xs text-[#475569]">
                        {job.address?.area_locality}, {job.address?.city}
                      </td>
                      <td className="p-3">
                        <BookingStatusBadge status={job.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Customer Complaints & Issues Regarding This Staff */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={submitComplaint}
            className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3.5"
          >
            <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
              <Plus className="w-4 h-4 text-rose-600" />
              Log Complaint or Staff Issue
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                Customer (Optional)
              </label>
              <select
                value={complaintForm.customerId}
                onChange={(e) =>
                  setComplaintForm((p) => ({
                    ...p,
                    customerId: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
              >
                <option value="">Internal / General Issue</option>
                {initialData.customersSummary.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Related Booking
                </label>
                <select
                  value={complaintForm.serviceRequestId}
                  onChange={(e) =>
                    setComplaintForm((p) => ({
                      ...p,
                      serviceRequestId: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
                >
                  <option value="">None</option>
                  {initialData.allJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.booking_code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1D3247] mb-1">
                  Severity
                </label>
                <select
                  value={complaintForm.severity}
                  onChange={(e) =>
                    setComplaintForm((p) => ({
                      ...p,
                      severity: e.target.value as "low" | "medium" | "high",
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <input
              required
              placeholder="Complaint / Issue Subject *"
              value={complaintForm.subject}
              onChange={(e) =>
                setComplaintForm((p) => ({ ...p, subject: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
            />
            <textarea
              required
              rows={3}
              placeholder="Describe the customer complaint or quality issue..."
              value={complaintForm.description}
              onChange={(e) =>
                setComplaintForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
            />
            <button
              type="submit"
              disabled={addingComplaint}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
            >
              {addingComplaint && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              Record Complaint / Issue
            </button>
          </form>

          <section className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Complaints & Issues History ({complaints.length})
            </h2>
            {complaints.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-sm text-[#64748B]">
                Zero customer complaints or issues recorded against this staff
                member.
              </div>
            ) : (
              <div className="space-y-3">
                {complaints.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-sm text-[#0F1C2A]">
                        {c.subject}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-semibold ${
                            c.severity === "high"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : c.severity === "medium"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {c.severity}
                        </span>
                        <select
                          value={c.status}
                          onChange={(e) =>
                            updateComplaintStatus(
                              c.id,
                              e.target.value as
                                | "open"
                                | "investigating"
                                | "resolved"
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                        >
                          <option value="open">Open</option>
                          <option value="investigating">Investigating</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                    </div>
                    <p className="text-xs text-[#475569]">{c.description}</p>
                    <div className="text-[11px] text-[#64748B] flex flex-wrap gap-3">
                      <span>Logged: {c.created_at.slice(0, 10)}</span>
                      {c.customer && (
                        <span>Customer: {c.customer.full_name}</span>
                      )}
                      {c.booking_code && (
                        <span className="font-mono">Job: {c.booking_code}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <h3 className="font-display text-sm font-bold text-[#0F1C2A] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#1D3247]" />
                Recent Staff Job Activity Logs ({initialData.history.length})
              </h3>
              {initialData.history.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No job logs recorded yet.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {initialData.history.map((h) => (
                    <div
                      key={h.id}
                      className="text-xs p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex justify-between gap-2"
                    >
                      <span>
                        <strong>{h.action}</strong>
                        {h.notes ? ` — ${h.notes}` : ""}
                      </span>
                      <span className="font-mono text-[#64748B] shrink-0">
                        {h.created_at.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
