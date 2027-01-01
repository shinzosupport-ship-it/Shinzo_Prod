"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Layers,
  UserCog,
  MessageSquare,
  BarChart3,
  LogOut,
  Search,
  Plus,
  Loader2,
  X,
  ExternalLink,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Eye,
} from "lucide-react";
import { ShinzoLogo } from "@/components/brand/ShinzoLogo";
import { BookingStatusBadge } from "@/components/ui/BookingStatusBadge";
import { TIME_SLOTS } from "@/lib/validation";
import type {
  AuditLog,
  BookingStatus,
  Enquiry,
  Offer,
  Profile,
  ServiceRequest,
  SiteConfig,
  StaffMember,
  SubscriptionPlan,
} from "@/types";
import type {
  AdminCustomerDetail,
  AdminOverviewData,
} from "@/services/admin.service";

type AdminTab =
  | "overview"
  | "requests"
  | "customers"
  | "plans"
  | "staff"
  | "enquiries"
  | "reports";

const BOOKING_STATUSES: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Assigned",
  "In Progress",
  "Completed",
  "Cancelled",
  "Reschedule Requested",
];

function formatDateHeading(dateStr: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const d = new Date(dateStr + "T00:00:00");
  const formatted = Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
  if (dateStr === today) return `Today · ${formatted}`;
  if (dateStr === tomorrow) return `Tomorrow · ${formatted}`;
  return formatted;
}

const VALID_TABS: AdminTab[] = [
  "overview",
  "requests",
  "customers",
  "plans",
  "staff",
  "enquiries",
  "reports",
];

export function AdminDashboardClient({
  adminUser,
  initialTab,
  initialOverview,
  initialRequests,
  initialCustomers,
  initialPlans,
  initialOffers,
  initialStaff,
  initialEnquiries,
  initialConfig,
  initialAuditLogs,
}: {
  adminUser: Profile;
  initialTab?: string;
  initialOverview: AdminOverviewData;
  initialRequests: ServiceRequest[];
  initialCustomers: AdminCustomerDetail[];
  initialPlans: SubscriptionPlan[];
  initialOffers: Offer[];
  initialStaff: StaffMember[];
  initialEnquiries: Enquiry[];
  initialConfig: SiteConfig;
  initialAuditLogs: AuditLog[];
}) {
  const router = useRouter();
  const startingTab: AdminTab = VALID_TABS.includes(initialTab as AdminTab)
    ? (initialTab as AdminTab)
    : "overview";

  const [tab, setTab] = useState<AdminTab>(startingTab);
  const [overview, setOverview] = useState(initialOverview);
  const [requests, setRequests] = useState(initialRequests);
  const [customers, setCustomers] = useState(initialCustomers);
  const [plans, setPlans] = useState(initialPlans);
  const [offers, setOffers] = useState(initialOffers);
  const [staff, setStaff] = useState(initialStaff);
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [config, setConfig] = useState(initialConfig);

  const [toast, setToast] = useState<string | null>(null);

  // Request filters & date ordering
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [dateSort, setDateSort] = useState<"desc" | "asc">("desc");
  const [editingRequest, setEditingRequest] = useState<ServiceRequest | null>(
    null
  );
  const [reqEditState, setReqEditState] = useState({
    status: "Pending" as BookingStatus,
    preferredDate: "",
    timeSlot: "",
    staffId: "",
    adminNotes: "",
    cancellationReason: "",
    paymentStatus: "unpaid" as "unpaid" | "pending" | "paid" | "refunded",
    paymentReference: "",
  });
  const [savingReq, setSavingReq] = useState(false);

  // Customer search
  const [customerSearch, setCustomerSearch] = useState("");

  // Staff search & add modal toggle
  const [staffSearch, setStaffSearch] = useState("");
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    fatherName: "",
    aadharNumber: "",
    address: "",
    serviceArea: "",
    vehicleSpecialty: "both" as "car" | "bike" | "both",
    password: "",
  });

  // Plan & Offer forms
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [planForm, setPlanForm] = useState({
    slug: "",
    name: "",
    vehicleCategory: "car" as "car" | "bike" | "combo",
    monthlyPrice: 499,
    frequencyLabel: "3 times a week",
    cleaningsPerMonth: 12,
    perVisitPrice: 41.6,
    savingsLabel: "",
    description: "",
    featuresText: "",
    isActive: true,
    isFeatured: false,
  });

  const [offerForm, setOfferForm] = useState({
    code: "",
    title: "",
    description: "",
    discountType: "flat" as "flat" | "percentage",
    discountValue: 50,
    applicablePlanSlug: "",
    conditions: "",
    isActive: true,
  });

  const [citiesInput, setCitiesInput] = useState(
    initialConfig.service_coverage.cities.join(", ")
  );
  const [phoneInput, setPhoneInput] = useState(
    initialConfig.contact.phone_display
  );
  const [comboDiscountInput, setComboDiscountInput] = useState(
    String(initialConfig.combo_discount.amount)
  );

  async function refreshOverview() {
    const res = await fetch("/api/admin/overview");
    const json = await res.json();
    if (res.ok && json.ok) {
      setOverview(json.data);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (planFilter !== "ALL" && r.plan_id !== planFilter) return false;
      if (dateFilter && r.preferred_date !== dateFilter) return false;
      if (cityFilter) {
        const c = cityFilter.toLowerCase();
        const hit =
          r.address?.city.toLowerCase().includes(c) ||
          r.address?.area_locality.toLowerCase().includes(c);
        if (!hit) return false;
      }
      return true;
    });
  }, [requests, statusFilter, planFilter, cityFilter, dateFilter]);

  const requestsGroupedByDate = useMemo(() => {
    const map = new Map<string, ServiceRequest[]>();
    for (const req of filteredRequests) {
      const key = req.preferred_date || "Unscheduled";
      const list = map.get(key) || [];
      list.push(req);
      map.set(key, list);
    }
    const entries = Array.from(map.entries());
    entries.sort(([a], [b]) =>
      dateSort === "desc" ? b.localeCompare(a) : a.localeCompare(b)
    );
    return entries;
  }, [filteredRequests, dateSort]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.service_area.toLowerCase().includes(q)
    );
  }, [staff, staffSearch]);

  function openRequestEditor(r: ServiceRequest) {
    setEditingRequest(r);
    setReqEditState({
      status: r.status,
      preferredDate: r.preferred_date,
      timeSlot: r.time_slot,
      staffId: r.assignment?.staff_id || "",
      adminNotes: r.admin_notes || "",
      cancellationReason: r.cancellation_reason || "",
      paymentStatus: r.payment_status,
      paymentReference: "",
    });
  }

  async function saveRequestChanges(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRequest) return;
    setSavingReq(true);
    try {
      const res = await fetch(`/api/admin/requests/${editingRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: reqEditState.status,
          preferredDate: reqEditState.preferredDate,
          timeSlot: reqEditState.timeSlot,
          staffId: reqEditState.staffId || null,
          adminNotes: reqEditState.adminNotes || null,
          cancellationReason: reqEditState.cancellationReason || null,
          paymentStatus: reqEditState.paymentStatus,
          recordPaymentAmount:
            reqEditState.paymentStatus === "paid"
              ? editingRequest.quoted_amount
              : undefined,
          paymentReference: reqEditState.paymentReference || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Update failed");
      const [reqListRes, staffListRes] = await Promise.all([
        fetch("/api/admin/requests"),
        fetch("/api/admin/staff"),
      ]);
      const reqListJson = await reqListRes.json();
      const staffListJson = await staffListRes.json();
      if (reqListRes.ok && reqListJson.ok) {
        setRequests(reqListJson.data.requests);
      }
      if (staffListRes.ok && staffListJson.ok) {
        setStaff(staffListJson.data.staff);
      }
      await refreshOverview();
      setEditingRequest(null);
      setToast(`Updated booking ${editingRequest.booking_code}.`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to update request");
    } finally {
      setSavingReq(false);
    }
  }

  async function toggleCustomer(c: AdminCustomerDetail) {
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: c.id, isActive: !c.is_active }),
    });
    if (res.ok) {
      setCustomers((prev) =>
        prev.map((x) =>
          x.id === c.id ? { ...x, is_active: !c.is_active } : x
        )
      );
      await refreshOverview();
      setToast(
        `${c.full_name} account ${!c.is_active ? "activated" : "deactivated"}.`
      );
    }
  }

  function startEditPlan(p: SubscriptionPlan) {
    setEditingPlan(p);
    setPlanForm({
      slug: p.slug,
      name: p.name,
      vehicleCategory: p.vehicle_category,
      monthlyPrice: p.monthly_price,
      frequencyLabel: p.frequency_label,
      cleaningsPerMonth: p.cleanings_per_month,
      perVisitPrice: p.per_visit_price,
      savingsLabel: p.savings_label || "",
      description: p.description,
      featuresText: p.features.join("\n"),
      isActive: p.is_active,
      isFeatured: p.is_featured,
    });
  }

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    const features = planForm.featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingPlan?.id,
        slug: planForm.slug,
        name: planForm.name,
        vehicleCategory: planForm.vehicleCategory,
        monthlyPrice: Number(planForm.monthlyPrice),
        frequencyLabel: planForm.frequencyLabel,
        cleaningsPerMonth: Number(planForm.cleaningsPerMonth),
        perVisitPrice: Number(planForm.perVisitPrice),
        savingsLabel: planForm.savingsLabel || null,
        description: planForm.description,
        features,
        isActive: planForm.isActive,
        isFeatured: planForm.isFeatured,
        sortOrder: editingPlan?.sort_order ?? plans.length + 1,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      const allRes = await fetch("/api/admin/plans");
      const allJson = await allRes.json();
      if (allRes.ok && allJson.ok) setPlans(allJson.data.plans);
      setEditingPlan(null);
      setPlanForm({
        slug: "",
        name: "",
        vehicleCategory: "car",
        monthlyPrice: 499,
        frequencyLabel: "3 times a week",
        cleaningsPerMonth: 12,
        perVisitPrice: 41.6,
        savingsLabel: "",
        description: "",
        featuresText: "",
        isActive: true,
        isFeatured: false,
      });
      setToast("Subscription plan saved and synced to public website.");
    } else {
      setToast(json.error || "Failed to save plan");
    }
  }

  async function saveOffer(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...offerForm,
        discountValue: Number(offerForm.discountValue),
        applicablePlanSlug: offerForm.applicablePlanSlug || null,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      const listRes = await fetch("/api/admin/offers");
      const listJson = await listRes.json();
      if (listRes.ok && listJson.ok) setOffers(listJson.data.offers);
      setOfferForm({
        code: "",
        title: "",
        description: "",
        discountType: "flat",
        discountValue: 50,
        applicablePlanSlug: "",
        conditions: "",
        isActive: true,
      });
      setToast("Offer saved.");
    } else {
      setToast(json.error || "Failed to save offer");
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const cities = citiesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: "service_coverage",
        value: { ...config.service_coverage, cities },
      }),
    });
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: "contact",
        value: {
          ...config.contact,
          phone_display: phoneInput,
          phone: phoneInput.replace(/\s+/g, ""),
        },
      }),
    });
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: "combo_discount",
        value: { amount: Number(comboDiscountInput) || 0, currency: "INR" },
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setConfig(json.data.config);
      setToast("Platform settings updated.");
    }
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...staffForm,
        fatherName: staffForm.fatherName || null,
        aadharNumber: staffForm.aadharNumber || null,
        address: staffForm.address || null,
        password: staffForm.password || undefined,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setStaff((prev) => [json.data.member, ...prev]);
      setStaffForm({
        fullName: "",
        email: "",
        phone: "",
        fatherName: "",
        aadharNumber: "",
        address: "",
        serviceArea: "",
        vehicleSpecialty: "both",
        password: "",
      });
      setShowAddStaff(false);
      await refreshOverview();
      setToast("Staff member added.");
    } else {
      setToast(json.error || "Unable to add staff");
    }
  }

  async function toggleStaff(s: StaffMember) {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId: s.id, isActive: !s.is_active }),
    });
    if (res.ok) {
      setStaff((prev) =>
        prev.map((x) =>
          x.id === s.id ? { ...x, is_active: !s.is_active } : x
        )
      );
      await refreshOverview();
      setToast(`${s.full_name} marked ${!s.is_active ? "Active" : "Inactive"}.`);
    }
  }

  async function updateEnquiryStatus(id: string, status: Enquiry["status"]) {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status } : e))
      );
      setToast("Enquiry status updated.");
    }
  }

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ElementType }> = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "requests", label: "Requests (By Date)", icon: ClipboardList },
    { key: "customers", label: "Customers", icon: Users },
    { key: "staff", label: "Staff", icon: UserCog },
    { key: "plans", label: "Plans & Offers", icon: Layers },
    { key: "enquiries", label: "Enquiries", icon: MessageSquare },
    { key: "reports", label: "Reports", icon: BarChart3 },
  ];

  const maxDaily = Math.max(
    1,
    ...overview.charts.dailyBookings.map((d) => d.count)
  );
  const maxDailyRevenue = Math.max(
    1,
    ...overview.charts.dailyBookings.map((d) => d.revenue)
  );
  const completionRate =
    overview.metrics.totalRequests > 0
      ? Math.round(
          (overview.metrics.completedServices / overview.metrics.totalRequests) *
            100
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex flex-col">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShinzoLogo size="sm" showSubtitle href="/admin" />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest bg-[#F2F5F9] border border-slate-200 text-[#1D3247] font-semibold">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3247] hover:underline"
            >
              Public Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <span className="text-xs text-[#64748B] hidden md:inline">
              {adminUser.email}
            </span>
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

      <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex-1 space-y-5">
        {toast && (
          <div className="p-3.5 rounded-2xl bg-[#F2F5F9] border border-slate-300 text-sm text-[#0F1C2A] flex items-center justify-between gap-2">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {navItems.map((n) => {
            const active = tab === n.key;
            return (
              <button
                key={n.key}
                type="button"
                onClick={() => setTab(n.key)}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? "shinzo-gradient text-white shinzo-glow"
                    : "bg-white border border-slate-200 text-[#475569] hover:border-slate-300"
                }`}
              >
                <n.icon className="w-4 h-4" />
                {n.label}
              </button>
            );
          })}
        </div>

        {/* REDESIGNED OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Primary Executive KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {[
                {
                  label: "Customers",
                  val: overview.metrics.totalCustomers,
                  sub: `${overview.metrics.activeCustomers} active`,
                  icon: Users,
                },
                {
                  label: "Active Plans",
                  val: overview.metrics.activeSubscriptions,
                  sub: "Recurring subscriptions",
                  icon: Layers,
                },
                {
                  label: "Pending / Action",
                  val: overview.metrics.pendingRequests,
                  sub: `${overview.metrics.confirmedBookings} confirmed/assigned`,
                  icon: Clock,
                },
                {
                  label: "Completed Jobs",
                  val: overview.metrics.completedServices,
                  sub: `${completionRate}% completion rate`,
                  icon: CheckCircle2,
                },
                {
                  label: "Monthly Revenue",
                  val: `₹${Math.round(overview.metrics.monthlyRevenue)}`,
                  sub: `Total ₹${Math.round(overview.metrics.totalRevenue)}`,
                  icon: IndianRupee,
                },
                {
                  label: "Field Staff & Issues",
                  val: `${overview.metrics.activeStaff}/${overview.metrics.totalStaff}`,
                  sub: `${overview.metrics.openComplaints} open complaints · ${overview.metrics.openEnquiries} leads`,
                  icon: AlertTriangle,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>{kpi.label}</span>
                    <kpi.icon className="w-4 h-4 text-[#1D3247] shrink-0" />
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#0F1C2A] mt-2">
                    {kpi.val}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1">
                    {kpi.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Graphs Row 1: 7-Day Bookings & Revenue Trend + Service Status Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F1C2A] flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-[#1D3247]" />
                      7-Day Bookings & Recorded Revenue Trend
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Daily booking volume alongside verified payment revenue
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs shinzo-gradient" />
                      Bookings
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                      Revenue (₹)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-52 pt-4 border-b border-slate-100 pb-3">
                  {overview.charts.dailyBookings.map((d) => {
                    const bPct = Math.round((d.count / maxDaily) * 100);
                    const rPct = Math.round((d.revenue / maxDailyRevenue) * 100);
                    return (
                      <div
                        key={d.date}
                        className="flex flex-col items-center justify-end h-full gap-1.5"
                      >
                        <div className="text-[10px] font-mono text-[#64748B] text-center">
                          {d.count} req
                          {d.revenue > 0 ? ` · ₹${Math.round(d.revenue)}` : ""}
                        </div>
                        <div className="w-full h-32 flex items-end justify-center gap-1">
                          <div className="w-3 sm:w-4 h-full bg-slate-100 rounded-t-md flex items-end overflow-hidden">
                            <div
                              className="w-full shinzo-gradient rounded-t-md transition-all"
                              style={{ height: `${Math.max(4, bPct)}%` }}
                            />
                          </div>
                          <div className="w-3 sm:w-4 h-full bg-slate-100 rounded-t-md flex items-end overflow-hidden">
                            <div
                              className="w-full bg-emerald-500 rounded-t-md transition-all"
                              style={{ height: `${Math.max(4, rPct)}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-[#475569]">
                          {d.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                    Service Pipeline & Status Breakdown
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Total {overview.metrics.totalRequests} requests across all stages
                  </p>
                </div>

                {/* Stacked Proportional Bar */}
                <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {overview.charts.statusBreakdown.map((s, idx) => {
                    const w =
                      (s.count / Math.max(1, overview.metrics.totalRequests)) *
                      100;
                    const colors = [
                      "bg-[#1D3247]",
                      "bg-emerald-500",
                      "bg-sky-500",
                      "bg-amber-500",
                      "bg-indigo-500",
                      "bg-rose-500",
                    ];
                    return (
                      <div
                        key={s.status}
                        className={colors[idx % colors.length]}
                        style={{ width: `${w}%` }}
                        title={`${s.status}: ${s.count}`}
                      />
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  {overview.charts.statusBreakdown.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No requests submitted yet.
                    </p>
                  ) : (
                    overview.charts.statusBreakdown.map((s) => {
                      const pct = Math.round(
                        (s.count / Math.max(1, overview.metrics.totalRequests)) *
                          100
                      );
                      return (
                        <div key={s.status} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-[#0F1C2A]">
                              {s.status}
                            </span>
                            <span className="font-mono text-[#475569]">
                              {s.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full shinzo-gradient rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Graphs Row 2: Plan & City Distribution + Staff Live Workload */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
                <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Plan Demand & City Breakdown
                </h2>
                <div className="space-y-3">
                  <div className="text-[11px] font-mono uppercase text-[#1D3247] font-semibold">
                    Bookings by Plan
                  </div>
                  {overview.charts.planDistribution.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No plan data yet.</p>
                  ) : (
                    overview.charts.planDistribution.map((p) => {
                      const pct = Math.round(
                        (p.count / Math.max(1, overview.metrics.totalRequests)) *
                          100
                      );
                      return (
                        <div key={p.name} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span>{p.name}</span>
                            <span className="font-mono font-bold">
                              {p.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full shinzo-gradient rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="text-[11px] font-mono uppercase text-[#1D3247] font-semibold">
                    Requests by City
                  </div>
                  {overview.charts.cityDistribution.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No city data yet.</p>
                  ) : (
                    overview.charts.cityDistribution.map((c) => {
                      const pct = Math.round(
                        (c.count / Math.max(1, overview.metrics.totalRequests)) *
                          100
                      );
                      return (
                        <div key={c.city} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span>{c.city}</span>
                            <span className="font-mono font-bold">
                              {c.count}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#2C4A68] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                    Staff Live Workload & Quality Tracker
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("staff")}
                    className="text-xs font-semibold text-[#1D3247] hover:underline"
                  >
                    Open Staff Table →
                  </button>
                </div>

                {overview.charts.staffWorkload.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No staff members added yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[#64748B] font-mono uppercase bg-[#F8FAFC]">
                          <th className="p-3">Specialist</th>
                          <th className="p-3">Zone</th>
                          <th className="p-3">Doing</th>
                          <th className="p-3">In Bucket</th>
                          <th className="p-3">Completed</th>
                          <th className="p-3">Complaints</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.charts.staffWorkload.map((sw) => (
                          <tr key={sw.id} className="hover:bg-[#F8FAFC]">
                            <td className="p-3 font-bold">
                              <Link
                                href={`/admin/staff/${sw.id}`}
                                className="text-[#1D3247] hover:underline"
                              >
                                {sw.name}
                              </Link>
                            </td>
                            <td className="p-3 text-[#475569]">
                              {sw.serviceArea}
                            </td>
                            <td className="p-3 font-mono font-bold text-indigo-700">
                              {sw.doing}
                            </td>
                            <td className="p-3 font-mono font-bold text-[#1D3247]">
                              {sw.bucket}
                            </td>
                            <td className="p-3 font-mono font-bold text-emerald-700">
                              {sw.completed}
                            </td>
                            <td className="p-3 font-mono font-bold">
                              <span
                                className={
                                  sw.complaints > 0
                                    ? "text-rose-600"
                                    : "text-slate-400"
                                }
                              >
                                {sw.complaints}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Row: Upcoming Schedule, Recent Enquiries & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F1C2A]">
                    Upcoming Schedule
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("requests")}
                    className="text-xs font-semibold text-[#1D3247] hover:underline"
                  >
                    By Date →
                  </button>
                </div>
                {overview.upcomingSchedule.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No upcoming active bookings.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.upcomingSchedule.map((u) => (
                      <div
                        key={u.id}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-mono font-bold text-[#1D3247]">
                            {u.booking_code} · {u.preferred_date}
                          </div>
                          <div className="text-[#475569]">
                            {u.customer?.full_name} · {u.time_slot}
                          </div>
                        </div>
                        <BookingStatusBadge status={u.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F1C2A]">
                    Recent Enquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("enquiries")}
                    className="text-xs font-semibold text-[#1D3247] hover:underline"
                  >
                    All Leads →
                  </button>
                </div>
                {overview.recentEnquiries.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No enquiries recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.recentEnquiries.map((e) => (
                      <div
                        key={e.id}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1"
                      >
                        <div className="flex justify-between font-bold text-[#0F1C2A]">
                          <span>{e.name}</span>
                          <span className="font-mono text-[#1D3247]">
                            {e.phone}
                          </span>
                        </div>
                        <p className="text-[#475569] line-clamp-2">
                          {e.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <h2 className="font-display text-base font-bold text-[#0F1C2A]">
                  Recent Activity & Audit Trail
                </h2>
                {overview.recentActivity.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No booking activity yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.recentActivity.slice(0, 6).map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[#0F1C2A]">
                            {act.action}
                          </div>
                          {act.notes && (
                            <div className="text-[#475569] mt-0.5 line-clamp-2">
                              {act.notes}
                            </div>
                          )}
                        </div>
                        <span className="font-mono text-[#64748B] shrink-0">
                          {act.created_at.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REQUESTS TAB — GROUPED BY DATE */}
        {tab === "requests" && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
              >
                <option value="ALL">All Statuses</option>
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
              >
                <option value="ALL">All Plans</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="Filter by city or locality..."
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
              />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
              />
              <select
                value={dateSort}
                onChange={(e) =>
                  setDateSort(e.target.value as "desc" | "asc")
                }
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs font-semibold text-[#1D3247]"
              >
                <option value="desc">Sort Date: Latest First</option>
                <option value="asc">Sort Date: Earliest First</option>
              </select>
            </div>

            {requestsGroupedByDate.length === 0 ? (
              <div className="p-10 rounded-3xl bg-white border border-slate-200 text-center text-sm text-[#64748B]">
                No service requests match your filters.
              </div>
            ) : (
              <div className="space-y-6">
                {requestsGroupedByDate.map(([dateKey, items]) => (
                  <div
                    key={dateKey}
                    className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden"
                  >
                    <div className="px-5 py-3.5 bg-[#F2F5F9] border-b border-slate-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-[#0F1C2A]">
                        <Calendar className="w-4 h-4 text-[#1D3247]" />
                        <span>{formatDateHeading(dateKey)}</span>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white border border-slate-200 text-[#1D3247]">
                        {items.length} {items.length === 1 ? "request" : "requests"}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                            <th className="p-4">Booking ID</th>
                            <th className="p-4">Time Slot</th>
                            <th className="p-4">Customer</th>
                            <th className="p-4">Plan & Vehicle</th>
                            <th className="p-4">Location</th>
                            <th className="p-4">Staff</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.map((r) => (
                            <tr key={r.id} className="hover:bg-[#F8FAFC]">
                              <td className="p-4 font-mono text-[#1D3247] font-bold">
                                {r.booking_code}
                                <div className="text-[11px] font-normal text-[#64748B]">
                                  ₹{Math.round(r.quoted_amount)} · {r.payment_status}
                                </div>
                              </td>
                              <td className="p-4 font-mono text-xs text-[#0F1C2A]">
                                {r.time_slot}
                              </td>
                              <td className="p-4">
                                {r.customer ? (
                                  <Link
                                    href={`/admin/customers/${r.customer.id}`}
                                    className="font-bold text-[#0F1C2A] hover:underline"
                                  >
                                    {r.customer.full_name}
                                  </Link>
                                ) : (
                                  "Customer"
                                )}
                                <div className="text-xs text-[#64748B]">
                                  {r.customer?.phone}
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="font-semibold text-[#0F1C2A]">
                                  {r.plan?.name}
                                </div>
                                <div className="text-xs text-[#64748B]">
                                  {r.vehicle?.brand} {r.vehicle?.model} (
                                  {r.vehicle?.registration_number})
                                </div>
                              </td>
                              <td className="p-4 text-xs text-[#475569] min-w-[220px] max-w-[300px]">
                                {r.address ? (
                                  <div className="space-y-0.5 leading-snug">
                                    <div className="font-medium text-[#0F1C2A]">
                                      {r.address.apartment_building
                                        ? `${r.address.apartment_building}, `
                                        : ""}
                                      {r.address.full_address}
                                    </div>
                                    <div>
                                      {r.address.area_locality}, {r.address.city}
                                      {r.address.pin_code ? ` – ${r.address.pin_code}` : ""}
                                    </div>
                                    {r.address.landmark && (
                                      <div className="text-[11px] text-[#64748B]">
                                        Landmark: {r.address.landmark}
                                      </div>
                                    )}
                                    {r.address.instructions && (
                                      <div className="text-[11px] text-[#64748B]">
                                        Note: {r.address.instructions}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="p-4 text-xs">
                                {r.assignment?.staff ? (
                                  <Link
                                    href={`/admin/staff/${r.assignment.staff.id}`}
                                    className="font-semibold text-[#1D3247] hover:underline"
                                  >
                                    {r.assignment.staff.full_name}
                                  </Link>
                                ) : (
                                  <span className="text-[#64748B]">
                                    Unassigned
                                  </span>
                                )}
                              </td>
                              <td className="p-4">
                                <BookingStatusBadge status={r.status} />
                              </td>
                              <td className="p-4">
                                <button
                                  type="button"
                                  onClick={() => openRequestEditor(r)}
                                  className="px-3.5 py-1.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CUSTOMERS TAB — TABLE WITH VIEW PROFILE & DEACTIVATE */}
        {tab === "customers" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by name, email, or phone..."
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                />
              </div>
              <div className="text-xs font-mono text-[#64748B]">
                Showing {filteredCustomers.length} registered customers
              </div>
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="p-10 rounded-3xl bg-white border border-slate-200 text-center text-sm text-[#64748B]">
                No registered customers match your search yet.
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                      <th className="p-4">Customer Name</th>
                      <th className="p-4">Address</th>
                      <th className="p-4">Email & Mobile</th>
                      <th className="p-4">Vehicles</th>
                      <th className="p-4">Addresses</th>
                      <th className="p-4">Requests</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F8FAFC]">
                        <td className="p-4">
                          <div className="font-display font-bold text-[#0F1C2A]">
                            {c.full_name}
                          </div>
                          <div className="text-[11px] font-mono text-[#64748B]">
                            Joined {c.created_at.slice(0, 10)}
                          </div>
                        </td>
                        <td className="p-4 text-xs text-[#475569] min-w-[220px] max-w-[300px]">
                          {(() => {
                            const addr =
                              c.addresses.find((a) => a.is_default) ||
                              c.addresses[0];
                            if (!addr) return "—";
                            return (
                              <div className="space-y-0.5 leading-snug">
                                <div className="font-medium text-[#0F1C2A]">
                                  {addr.apartment_building
                                    ? `${addr.apartment_building}, `
                                    : ""}
                                  {addr.full_address}
                                </div>
                                <div>
                                  {addr.area_locality}, {addr.city}
                                  {addr.pin_code ? ` – ${addr.pin_code}` : ""}
                                </div>
                                {addr.landmark && (
                                  <div className="text-[11px] text-[#64748B]">
                                    Landmark: {addr.landmark}
                                  </div>
                                )}
                                {c.addresses.length > 1 && (
                                  <div className="text-[11px] font-mono text-[#1D3247]">
                                    +{c.addresses.length - 1} more
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="p-4">
                          <div className="text-[#0F1C2A]">{c.email}</div>
                          <div className="text-xs font-mono text-[#64748B]">
                            {c.phone || "—"}
                          </div>
                        </td>
                        <td className="p-4 font-mono font-semibold text-[#1D3247]">
                          {c.vehicles.length}
                        </td>
                        <td className="p-4 font-mono font-semibold text-[#1D3247]">
                          {c.addresses.length}
                        </td>
                        <td className="p-4 font-mono font-semibold text-[#1D3247]">
                          {c.requestCount}
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                              c.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {c.is_active ? "Active" : "Deactivated"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/customers/${c.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full shinzo-gradient text-xs font-semibold text-white"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Profile
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleCustomer(c)}
                              className={`px-3.5 py-2 rounded-full border text-xs font-semibold ${
                                c.is_active
                                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {c.is_active ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* STAFF TAB — TABLE WITH VIEW PROFILE & DEACTIVATE */}
        {tab === "staff" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Search staff by name, phone, email, or area..."
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A]"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaff((p) => !p)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full shinzo-gradient shinzo-glow text-xs sm:text-sm font-semibold text-white"
              >
                <Plus className="w-4 h-4" />
                {showAddStaff ? "Close Staff Form" : "Add Staff Specialist"}
              </button>
            </div>

            {showAddStaff && (
              <form
                onSubmit={addStaff}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Add Cleaning Specialist (with KYC Details)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Full Name *"
                    value={staffForm.fullName}
                    onChange={(e) =>
                      setStaffForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email *"
                    value={staffForm.email}
                    onChange={(e) =>
                      setStaffForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <input
                    required
                    placeholder="Mobile Number *"
                    value={staffForm.phone}
                    onChange={(e) =>
                      setStaffForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    placeholder="Father's Name"
                    value={staffForm.fatherName}
                    onChange={(e) =>
                      setStaffForm((p) => ({
                        ...p,
                        fatherName: e.target.value,
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <input
                    placeholder="Aadhar Card Number (12 digits)"
                    value={staffForm.aadharNumber}
                    onChange={(e) =>
                      setStaffForm((p) => ({
                        ...p,
                        aadharNumber: e.target.value,
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs font-mono text-[#0F1C2A]"
                  />
                  <input
                    required
                    placeholder="Assigned Service Area *"
                    value={staffForm.serviceArea}
                    onChange={(e) =>
                      setStaffForm((p) => ({
                        ...p,
                        serviceArea: e.target.value,
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    placeholder="Residential Address"
                    value={staffForm.address}
                    onChange={(e) =>
                      setStaffForm((p) => ({ ...p, address: e.target.value }))
                    }
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <select
                    value={staffForm.vehicleSpecialty}
                    onChange={(e) =>
                      setStaffForm((p) => ({
                        ...p,
                        vehicleSpecialty: e.target.value as
                          | "car"
                          | "bike"
                          | "both",
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  >
                    <option value="both">Cars & Bikes</option>
                    <option value="car">Cars Only</option>
                    <option value="bike">Bikes Only</option>
                  </select>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="password"
                    placeholder="Staff Portal Login Password (min 8 chars, optional)"
                    value={staffForm.password}
                    onChange={(e) =>
                      setStaffForm((p) => ({ ...p, password: e.target.value }))
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                  >
                    Create Staff Member
                  </button>
                </div>
              </form>
            )}

            {filteredStaff.length === 0 ? (
              <div className="p-10 rounded-3xl bg-white border border-slate-200 text-center text-sm text-[#64748B]">
                No staff members found.
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
                <table className="w-full min-w-[940px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#64748B] font-mono text-xs uppercase bg-[#F8FAFC]">
                      <th className="p-4">Staff Name</th>
                      <th className="p-4">Phone & Email</th>
                      <th className="p-4">Zone & Specialty</th>
                      <th className="p-4">Doing / Bucket / Done</th>
                      <th className="p-4">Issues</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F8FAFC]">
                        <td className="p-4">
                          <div className="font-display font-bold text-[#0F1C2A]">
                            {s.full_name}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            {s.father_name
                              ? `S/o ${s.father_name}`
                              : "KYC editable in profile"}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-mono text-xs text-[#0F1C2A]">
                            {s.phone}
                          </div>
                          <div className="text-xs text-[#64748B]">{s.email}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-[#1D3247]">
                            {s.service_area}
                          </div>
                          <div className="text-xs capitalize text-[#64748B]">
                            {s.vehicle_specialty}
                          </div>
                        </td>
                        <td className="p-4 font-mono text-xs">
                          <span className="text-indigo-700 font-bold">
                            {s.in_progress_count || 0} doing
                          </span>{" "}
                          ·{" "}
                          <span className="text-[#1D3247] font-bold">
                            {s.bucket_count || 0} bucket
                          </span>{" "}
                          ·{" "}
                          <span className="text-emerald-700 font-bold">
                            {s.completed_jobs_count || 0} done
                          </span>
                        </td>
                        <td className="p-4 font-mono text-xs font-bold">
                          <span
                            className={
                              (s.open_complaints_count || 0) > 0
                                ? "text-rose-600"
                                : "text-slate-400"
                            }
                          >
                            {s.open_complaints_count || 0} open
                          </span>
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                              s.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {s.is_active ? "Active" : "Deactivated"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/staff/${s.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full shinzo-gradient text-xs font-semibold text-white"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Profile
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleStaff(s)}
                              className={`px-3.5 py-2 rounded-full border text-xs font-semibold ${
                                s.is_active
                                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {s.is_active ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PLANS, OFFERS, SETTINGS */}
        {tab === "plans" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
                  Configured Subscription Plans
                </h2>
                {plans.map((p) => (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-display font-bold text-[#0F1C2A]">
                        {p.name}{" "}
                        {!p.is_active && (
                          <span className="text-xs text-rose-600">(Disabled)</span>
                        )}
                      </div>
                      <div className="text-sm text-[#1D3247] font-semibold">
                        ₹{Math.round(p.monthly_price)}/mo · {p.frequency_label}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditPlan(p)}
                      className="px-4 py-2 rounded-full bg-[#F2F5F9] border border-slate-200 text-xs font-semibold text-[#1D3247]"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={savePlan}
                className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-[#0F1C2A]">
                  {editingPlan
                    ? `Edit ${editingPlan.name}`
                    : "Create New Subscription Plan"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Slug (car-care)"
                    value={planForm.slug}
                    onChange={(e) =>
                      setPlanForm((p) => ({ ...p, slug: e.target.value }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <input
                    required
                    placeholder="Plan Name"
                    value={planForm.name}
                    onChange={(e) =>
                      setPlanForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  />
                  <select
                    value={planForm.vehicleCategory}
                    onChange={(e) =>
                      setPlanForm((p) => ({
                        ...p,
                        vehicleCategory: e.target.value as
                          | "car"
                          | "bike"
                          | "combo",
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                  >
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                    <option value="combo">Combo</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B]">
                      Monthly ₹
                    </label>
                    <input
                      required
                      type="number"
                      value={planForm.monthlyPrice}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          monthlyPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B]">
                      Visits / Month
                    </label>
                    <input
                      required
                      type="number"
                      value={planForm.cleaningsPerMonth}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          cleaningsPerMonth: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B]">
                      Per Visit ₹
                    </label>
                    <input
                      required
                      type="number"
                      step="0.1"
                      value={planForm.perVisitPrice}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          perVisitPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B]">
                      Frequency
                    </label>
                    <input
                      required
                      value={planForm.frequencyLabel}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          frequencyLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                    />
                  </div>
                </div>

                <input
                  required
                  placeholder="Short Description"
                  value={planForm.description}
                  onChange={(e) =>
                    setPlanForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                />

                <textarea
                  required
                  rows={4}
                  placeholder="Features (one per line)"
                  value={planForm.featuresText}
                  onChange={(e) =>
                    setPlanForm((p) => ({
                      ...p,
                      featuresText: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                />

                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={planForm.isActive}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          isActive: e.target.checked,
                        }))
                      }
                    />
                    Plan Active
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={planForm.isFeatured}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          isFeatured: e.target.checked,
                        }))
                      }
                    />
                    Highlight as Featured
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                >
                  Save Plan
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={saveOffer}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3"
              >
                <h3 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Configure Offer / Discount
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Offer Code (e.g. WELCOME50)"
                    value={offerForm.code}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, code: e.target.value }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-mono uppercase text-[#0F1C2A]"
                  />
                  <input
                    required
                    placeholder="Title"
                    value={offerForm.title}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, title: e.target.value }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={offerForm.discountType}
                    onChange={(e) =>
                      setOfferForm((p) => ({
                        ...p,
                        discountType: e.target.value as "flat" | "percentage",
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                  >
                    <option value="flat">Flat ₹ Discount</option>
                    <option value="percentage">Percentage % Discount</option>
                  </select>
                  <input
                    required
                    type="number"
                    value={offerForm.discountValue}
                    onChange={(e) =>
                      setOfferForm((p) => ({
                        ...p,
                        discountValue: Number(e.target.value),
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                  />
                </div>
                <input
                  required
                  placeholder="Offer Description"
                  value={offerForm.description}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                >
                  Save Offer
                </button>
                <div className="pt-3 space-y-2">
                  {offers.map((o) => (
                    <div
                      key={o.id}
                      className="text-xs p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex justify-between"
                    >
                      <span>
                        <strong className="font-mono text-[#1D3247]">
                          {o.code}
                        </strong>{" "}
                        — {o.title}
                      </span>
                      <span className="font-semibold">
                        {o.discount_type === "flat"
                          ? `₹${o.discount_value}`
                          : `${o.discount_value}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </form>

              <form
                onSubmit={saveSettings}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-[#0F1C2A]">
                  Platform Coverage, Combo & Contact Config
                </h3>
                <div>
                  <label className="text-xs font-semibold text-[#64748B] block mb-1">
                    Active Service Cities (comma-separated)
                  </label>
                  <input
                    value={citiesInput}
                    onChange={(e) => setCitiesInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#64748B] block mb-1">
                    Booking & Enquiry Phone Display
                  </label>
                  <input
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-mono text-[#0F1C2A]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#64748B] block mb-1">
                    Combo Savings Display Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={comboDiscountInput}
                    onChange={(e) => setComboDiscountInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F1C2A]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
                >
                  Save Platform Settings
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ENQUIRIES */}
        {tab === "enquiries" && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0F1C2A]">
              Contact & Booking Enquiries ({enquiries.length})
            </h2>
            {enquiries.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-sm text-[#64748B]">
                No enquiries submitted yet.
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-[#0F1C2A]">
                        {enq.name}
                      </span>
                      <span className="text-xs font-mono text-[#1D3247] font-semibold">
                        {enq.phone}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#F8FAFC] border border-slate-200">
                        {enq.source}
                      </span>
                    </div>
                    <p className="text-sm text-[#475569]">{enq.message}</p>
                    <div className="text-xs text-[#64748B]">
                      {enq.city || "—"} · {enq.vehicle_type || "—"} ·{" "}
                      {enq.created_at.slice(0, 10)}
                    </div>
                  </div>
                  <select
                    value={enq.status}
                    onChange={(e) =>
                      updateEnquiryStatus(
                        enq.id,
                        e.target.value as Enquiry["status"]
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F1C2A]"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* REPORTS */}
        {tab === "reports" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
              <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                7-Day Daily Bookings Volume
              </h2>
              <div className="flex items-end gap-3 h-48 pt-4">
                {overview.charts.dailyBookings.map((d) => {
                  const pct = Math.round((d.count / maxDaily) * 100);
                  return (
                    <div
                      key={d.date}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="text-xs font-mono font-bold text-[#0F1C2A]">
                        {d.count}
                      </span>
                      <div className="w-full bg-slate-100 rounded-t-xl h-32 flex items-end overflow-hidden">
                        <div
                          className="w-full shinzo-gradient rounded-t-xl transition-all"
                          style={{ height: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[#64748B]">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F1C2A]">
                Audit Logs ({initialAuditLogs.length})
              </h2>
              {initialAuditLogs.length === 0 ? (
                <p className="text-xs text-[#64748B]">No audit logs yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {initialAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs flex justify-between"
                    >
                      <span className="font-mono text-[#0F1C2A]">
                        {log.action} · {log.entity_type}
                      </span>
                      <span className="text-[#64748B]">
                        {log.created_at.slice(0, 16)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Manage Request Modal */}
      {editingRequest && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <form
            onSubmit={saveRequestChanges}
            className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-[#1D3247] font-semibold">
                  {editingRequest.booking_code}
                </span>
                <h3 className="font-display text-xl font-bold text-[#0F1C2A]">
                  Manage Service Request
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs space-y-1 text-[#475569]">
              <div>
                <strong className="text-[#0F1C2A]">Customer:</strong>{" "}
                {editingRequest.customer?.full_name} (
                {editingRequest.customer?.phone})
              </div>
              <div>
                <strong className="text-[#0F1C2A]">Address:</strong>{" "}
                {editingRequest.address ? (
                  <>
                    {editingRequest.address.apartment_building
                      ? `${editingRequest.address.apartment_building}, `
                      : ""}
                    {editingRequest.address.full_address},{" "}
                    {editingRequest.address.area_locality},{" "}
                    {editingRequest.address.city}
                    {editingRequest.address.pin_code
                      ? ` – ${editingRequest.address.pin_code}`
                      : ""}
                    {editingRequest.address.landmark
                      ? ` (Landmark: ${editingRequest.address.landmark})`
                      : ""}
                  </>
                ) : (
                  "—"
                )}
              </div>
              {editingRequest.special_instructions && (
                <div>
                  <strong className="text-[#0F1C2A]">Customer Instructions:</strong>{" "}
                  {editingRequest.special_instructions}
                </div>
              )}
              {editingRequest.reschedule_reason && (
                <div className="text-[#1D3247] font-medium">
                  <strong>Reschedule/Skip Request:</strong>{" "}
                  {editingRequest.reschedule_requested_date}{" "}
                  {editingRequest.reschedule_requested_slot} —{" "}
                  {editingRequest.reschedule_reason}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Booking Status
                </label>
                <select
                  value={reqEditState.status}
                  onChange={(e) =>
                    setReqEditState((p) => ({
                      ...p,
                      status: e.target.value as BookingStatus,
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                >
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Assign Staff
                </label>
                <select
                  value={reqEditState.staffId}
                  onChange={(e) =>
                    setReqEditState((p) => ({ ...p, staffId: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                >
                  <option value="">Unassigned</option>
                  {staff
                    .filter((s) => s.is_active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.service_area})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Service Date
                </label>
                <input
                  type="date"
                  value={reqEditState.preferredDate}
                  onChange={(e) =>
                    setReqEditState((p) => ({
                      ...p,
                      preferredDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Time Slot
                </label>
                <select
                  value={reqEditState.timeSlot}
                  onChange={(e) =>
                    setReqEditState((p) => ({ ...p, timeSlot: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Payment Status
                </label>
                <select
                  value={reqEditState.paymentStatus}
                  onChange={(e) =>
                    setReqEditState((p) => ({
                      ...p,
                      paymentStatus: e.target.value as
                        | "unpaid"
                        | "pending"
                        | "paid"
                        | "refunded",
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="pending">Pending Verification</option>
                  <option value="paid">Paid (Record Payment)</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Payment Reference
                </label>
                <input
                  placeholder="UPI / Receipt Ref (optional)"
                  value={reqEditState.paymentReference}
                  onChange={(e) =>
                    setReqEditState((p) => ({
                      ...p,
                      paymentReference: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                Internal Admin Notes
              </label>
              <textarea
                rows={2}
                value={reqEditState.adminNotes}
                onChange={(e) =>
                  setReqEditState((p) => ({ ...p, adminNotes: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
              />
            </div>

            {reqEditState.status === "Cancelled" && (
              <div>
                <label className="text-xs font-semibold text-[#1D3247] block mb-1">
                  Cancellation Reason
                </label>
                <input
                  required
                  value={reqEditState.cancellationReason}
                  onChange={(e) =>
                    setReqEditState((p) => ({
                      ...p,
                      cancellationReason: e.target.value,
                    }))
                  }
                  placeholder="Reason for cancellation"
                  className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm sm:text-xs text-[#0F1C2A]"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                className="min-h-[42px] px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingReq}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full shinzo-gradient text-xs font-semibold text-white"
              >
                {savingReq && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Updates
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
