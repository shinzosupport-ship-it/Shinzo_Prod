import crypto from "crypto";
import { isPostgresConfigured, isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import { pgQuery, pgQueryOne, pgTransaction } from "@/lib/db/postgres";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashPassword } from "@/lib/auth/session";
import {
  getAllServiceRequestsAdmin,
  getUserServiceHistory,
  getUserServiceRequests,
} from "@/services/booking.service";
import {
  getCustomerAddresses,
  getCustomerNotifications,
  getCustomerSubscriptions,
  getCustomerVehicles,
} from "@/services/customer.service";
import type {
  AuditLog,
  CustomerAddress,
  CustomerSubscription,
  Enquiry,
  NotificationItem,
  PaymentRecord,
  Profile,
  ServiceHistoryEntry,
  ServiceRequest,
  StaffComplaint,
  StaffMember,
  Vehicle,
} from "@/types";

export interface AdminOverviewData {
  metrics: {
    totalCustomers: number;
    activeCustomers: number;
    activeSubscriptions: number;
    totalRequests: number;
    pendingRequests: number;
    confirmedBookings: number;
    inProgressServices: number;
    completedServices: number;
    cancelledBookings: number;
    monthlyRevenue: number;
    totalRevenue: number;
    openEnquiries: number;
    totalStaff: number;
    activeStaff: number;
    openComplaints: number;
  };
  recentActivity: Array<{
    id: string;
    action: string;
    notes: string | null;
    created_at: string;
  }>;
  upcomingSchedule: ServiceRequest[];
  recentEnquiries: Enquiry[];
  charts: {
    dailyBookings: Array<{ date: string; count: number; revenue: number }>;
    statusBreakdown: Array<{ status: string; count: number }>;
    planDistribution: Array<{ name: string; count: number }>;
    cityDistribution: Array<{ city: string; count: number }>;
    staffWorkload: Array<{
      id: string;
      name: string;
      serviceArea: string;
      doing: number;
      bucket: number;
      completed: number;
      complaints: number;
    }>;
  };
}

export interface AdminCustomerDetail extends Profile {
  vehicles: Vehicle[];
  addresses: CustomerAddress[];
  subscriptions: CustomerSubscription[];
  requestCount: number;
}

export interface AdminCustomerFullProfile {
  profile: Profile;
  addresses: CustomerAddress[];
  vehicles: Vehicle[];
  subscriptions: CustomerSubscription[];
  requests: ServiceRequest[];
  completedCleanings: ServiceRequest[];
  payments: PaymentRecord[];
  history: ServiceHistoryEntry[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
}

export interface AdminStaffFullProfile {
  staff: StaffMember;
  activities: {
    doingCount: number;
    bucketCount: number;
    completedCount: number;
    totalAssignedCount: number;
  };
  doingJobs: ServiceRequest[];
  bucketJobs: ServiceRequest[];
  completedJobs: ServiceRequest[];
  allJobs: ServiceRequest[];
  complaints: StaffComplaint[];
  history: ServiceHistoryEntry[];
  customersSummary: Array<{ id: string; full_name: string; email: string }>;
}

export async function getAdminOverview(): Promise<AdminOverviewData> {
  const [allRequests, staffList, enquiries] = await Promise.all([
    getAllServiceRequestsAdmin(),
    getStaffList(),
    getAdminEnquiries(),
  ]);

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();

    const [
      { data: customers },
      { data: subs },
      { data: payments },
      { data: history },
      { data: plans },
      { data: complaints },
    ] = await Promise.all([
      client.from("profiles").select("id, is_active").eq("role", "customer"),
      client.from("customer_subscriptions").select("id, status"),
      client
        .from("payments")
        .select("amount, status, paid_at, created_at")
        .eq("status", "paid"),
      client
        .from("service_history")
        .select("id, action, notes, created_at")
        .order("created_at", { ascending: false })
        .limit(12),
      client.from("subscription_plans").select("id, name"),
      client.from("staff_complaints").select("id, status"),
    ]);

    const subList = subs || [];
    const custList = customers || [];
    const payList = payments || [];
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const monthlyRevenue = payList
      .filter((p) => !p.paid_at || new Date(p.paid_at) >= monthStart)
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const totalRevenue = payList.reduce((acc, p) => acc + Number(p.amount), 0);

    const dailyMap = new Map<string, { count: number; revenue: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dailyMap.set(d, { count: 0, revenue: 0 });
    }
    for (const r of allRequests) {
      const day = String(r.created_at).slice(0, 10);
      const entry = dailyMap.get(day);
      if (entry) entry.count += 1;
    }
    for (const p of payList) {
      const day = String(p.paid_at || p.created_at).slice(0, 10);
      const entry = dailyMap.get(day);
      if (entry) entry.revenue += Number(p.amount);
    }

    const statusMap = new Map<string, number>();
    const cityMap = new Map<string, number>();
    for (const r of allRequests) {
      statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);
      const city = r.address?.city || "Unspecified";
      cityMap.set(city, (cityMap.get(city) || 0) + 1);
    }

    const planNames = new Map((plans || []).map((p) => [p.id, p.name]));
    const planMap = new Map<string, number>();
    for (const r of allRequests) {
      const label = planNames.get(r.plan_id) || "Other";
      planMap.set(label, (planMap.get(label) || 0) + 1);
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingSchedule = allRequests
      .filter(
        (r) =>
          r.preferred_date >= todayStr &&
          !["Completed", "Cancelled"].includes(r.status)
      )
      .sort((a, b) => a.preferred_date.localeCompare(b.preferred_date))
      .slice(0, 8);

    return {
      metrics: {
        totalCustomers: custList.length,
        activeCustomers: custList.filter((c) => c.is_active).length,
        activeSubscriptions: subList.filter((s) => s.status === "active").length,
        totalRequests: allRequests.length,
        pendingRequests: allRequests.filter(
          (r) => r.status === "Pending" || r.status === "Reschedule Requested"
        ).length,
        confirmedBookings: allRequests.filter(
          (r) => r.status === "Confirmed" || r.status === "Assigned"
        ).length,
        inProgressServices: allRequests.filter(
          (r) => r.status === "In Progress"
        ).length,
        completedServices: allRequests.filter((r) => r.status === "Completed")
          .length,
        cancelledBookings: allRequests.filter((r) => r.status === "Cancelled")
          .length,
        monthlyRevenue,
        totalRevenue,
        openEnquiries: enquiries.filter((e) => e.status === "new").length,
        totalStaff: staffList.length,
        activeStaff: staffList.filter((s) => s.is_active).length,
        openComplaints: (complaints || []).filter((c) => c.status !== "resolved")
          .length,
      },
      recentActivity: (history || []) as AdminOverviewData["recentActivity"],
      upcomingSchedule,
      recentEnquiries: enquiries.slice(0, 5),
      charts: {
        dailyBookings: Array.from(dailyMap.entries()).map(([date, v]) => ({
          date,
          count: v.count,
          revenue: v.revenue,
        })),
        statusBreakdown: Array.from(statusMap.entries()).map(
          ([status, count]) => ({ status, count })
        ),
        planDistribution: Array.from(planMap.entries()).map(([name, count]) => ({
          name,
          count,
        })),
        cityDistribution: Array.from(cityMap.entries()).map(([city, count]) => ({
          city,
          count,
        })),
        staffWorkload: staffList.map((s) => ({
          id: s.id,
          name: s.full_name,
          serviceArea: s.service_area,
          doing: s.in_progress_count || 0,
          bucket: s.bucket_count || 0,
          completed: s.completed_jobs_count || 0,
          complaints: s.open_complaints_count || 0,
        })),
      },
    };
  }

  if (isPostgresConfigured()) {
    const monthPrefix = new Date().toISOString().slice(0, 7);
    const [
      customersRes,
      subsRes,
      paymentsRes,
      historyRes,
      plansRes,
      complaintsRes,
    ] = await Promise.all([
      pgQuery<{ id: string; is_active: boolean }>(
        "SELECT id, is_active FROM profiles WHERE role = 'customer'"
      ),
      pgQuery<{ id: string; status: string }>(
        "SELECT id, status FROM customer_subscriptions"
      ),
      pgQuery<{ amount: number; dt: string }>(
        "SELECT amount, COALESCE(paid_at, created_at) as dt FROM payments WHERE status = 'paid'"
      ),
      pgQuery<AdminOverviewData["recentActivity"][number]>(
        "SELECT id, action, notes, created_at FROM service_history ORDER BY created_at DESC LIMIT 12"
      ),
      pgQuery<{ id: string; name: string }>(
        "SELECT id, name FROM subscription_plans"
      ),
      pgQuery<{ id: string; status: string }>(
        "SELECT id, status FROM staff_complaints"
      ),
    ]);

    const custList = customersRes.rows;
    const subList = subsRes.rows;
    const payList = paymentsRes.rows;
    const monthlyRevenue = payList
      .filter((p) => String(p.dt).slice(0, 7) === monthPrefix)
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const totalRevenue = payList.reduce((acc, p) => acc + Number(p.amount), 0);

    const dailyMap = new Map<string, { count: number; revenue: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dailyMap.set(d, { count: 0, revenue: 0 });
    }
    for (const r of allRequests) {
      const day = String(r.created_at).slice(0, 10);
      const entry = dailyMap.get(day);
      if (entry) entry.count += 1;
    }
    for (const p of payList) {
      const day = String(p.dt).slice(0, 10);
      const entry = dailyMap.get(day);
      if (entry) entry.revenue += Number(p.amount);
    }

    const statusMap = new Map<string, number>();
    const cityMap = new Map<string, number>();
    for (const r of allRequests) {
      statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);
      const city = r.address?.city || "Unspecified";
      cityMap.set(city, (cityMap.get(city) || 0) + 1);
    }

    const planNames = new Map(plansRes.rows.map((p) => [p.id, p.name]));
    const planMap = new Map<string, number>();
    for (const r of allRequests) {
      const label = planNames.get(r.plan_id) || "Other";
      planMap.set(label, (planMap.get(label) || 0) + 1);
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingSchedule = allRequests
      .filter(
        (r) =>
          r.preferred_date >= todayStr &&
          !["Completed", "Cancelled"].includes(r.status)
      )
      .sort((a, b) => a.preferred_date.localeCompare(b.preferred_date))
      .slice(0, 8);

    return {
      metrics: {
        totalCustomers: custList.length,
        activeCustomers: custList.filter((c) => c.is_active).length,
        activeSubscriptions: subList.filter((s) => s.status === "active").length,
        totalRequests: allRequests.length,
        pendingRequests: allRequests.filter(
          (r) => r.status === "Pending" || r.status === "Reschedule Requested"
        ).length,
        confirmedBookings: allRequests.filter(
          (r) => r.status === "Confirmed" || r.status === "Assigned"
        ).length,
        inProgressServices: allRequests.filter((r) => r.status === "In Progress")
          .length,
        completedServices: allRequests.filter((r) => r.status === "Completed")
          .length,
        cancelledBookings: allRequests.filter((r) => r.status === "Cancelled")
          .length,
        monthlyRevenue,
        totalRevenue,
        openEnquiries: enquiries.filter((e) => e.status === "new").length,
        totalStaff: staffList.length,
        activeStaff: staffList.filter((s) => s.is_active).length,
        openComplaints: complaintsRes.rows.filter((c) => c.status !== "resolved")
          .length,
      },
      recentActivity: historyRes.rows,
      upcomingSchedule,
      recentEnquiries: enquiries.slice(0, 5),
      charts: {
        dailyBookings: Array.from(dailyMap.entries()).map(([date, v]) => ({
          date,
          count: v.count,
          revenue: v.revenue,
        })),
        statusBreakdown: Array.from(statusMap.entries()).map(
          ([status, count]) => ({ status, count })
        ),
        planDistribution: Array.from(planMap.entries()).map(([name, count]) => ({
          name,
          count,
        })),
        cityDistribution: Array.from(cityMap.entries()).map(([city, count]) => ({
          city,
          count,
        })),
        staffWorkload: staffList.map((s) => ({
          id: s.id,
          name: s.full_name,
          serviceArea: s.service_area,
          doing: s.in_progress_count || 0,
          bucket: s.bucket_count || 0,
          completed: s.completed_jobs_count || 0,
          complaints: s.open_complaints_count || 0,
        })),
      },
    };
  }

  const db = getSqliteDb();
  const totalCustomers = (
    db
      .prepare("SELECT COUNT(*) as c FROM profiles WHERE role = 'customer'")
      .get() as { c: number }
  ).c;
  const activeCustomers = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM profiles WHERE role = 'customer' AND is_active = 1"
      )
      .get() as { c: number }
  ).c;
  const activeSubscriptions = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM customer_subscriptions WHERE status = 'active'"
      )
      .get() as { c: number }
  ).c;
  const openComplaints = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM staff_complaints WHERE status != 'resolved'"
      )
      .get() as { c: number }
  ).c;

  const monthPrefix = new Date().toISOString().slice(0, 7);
  const revRow = db
    .prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' AND substr(COALESCE(paid_at, created_at), 1, 7) = ?"
    )
    .get(monthPrefix) as { total: number };
  const totalRevRow = db
    .prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid'"
    )
    .get() as { total: number };

  const paidRows = db
    .prepare(
      "SELECT amount, COALESCE(paid_at, created_at) as dt FROM payments WHERE status = 'paid'"
    )
    .all() as Array<{ amount: number; dt: string }>;

  const recentActivity = db
    .prepare(
      "SELECT id, action, notes, created_at FROM service_history ORDER BY created_at DESC LIMIT 12"
    )
    .all() as AdminOverviewData["recentActivity"];

  const dailyMap = new Map<string, { count: number; revenue: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    dailyMap.set(d, { count: 0, revenue: 0 });
  }
  for (const r of allRequests) {
    const day = r.created_at.slice(0, 10);
    const entry = dailyMap.get(day);
    if (entry) entry.count += 1;
  }
  for (const p of paidRows) {
    const day = String(p.dt).slice(0, 10);
    const entry = dailyMap.get(day);
    if (entry) entry.revenue += Number(p.amount);
  }

  const statusMap = new Map<string, number>();
  const cityMap = new Map<string, number>();
  for (const r of allRequests) {
    statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);
    const city = r.address?.city || "Unspecified";
    cityMap.set(city, (cityMap.get(city) || 0) + 1);
  }

  const plans = db
    .prepare("SELECT id, name FROM subscription_plans")
    .all() as Array<{ id: string; name: string }>;
  const planNames = new Map(plans.map((p) => [p.id, p.name]));
  const planMap = new Map<string, number>();
  for (const r of allRequests) {
    const label = planNames.get(r.plan_id) || "Other";
    planMap.set(label, (planMap.get(label) || 0) + 1);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingSchedule = allRequests
    .filter(
      (r) =>
        r.preferred_date >= todayStr &&
        !["Completed", "Cancelled"].includes(r.status)
    )
    .sort((a, b) => a.preferred_date.localeCompare(b.preferred_date))
    .slice(0, 8);

  return {
    metrics: {
      totalCustomers,
      activeCustomers,
      activeSubscriptions,
      totalRequests: allRequests.length,
      pendingRequests: allRequests.filter(
        (r) => r.status === "Pending" || r.status === "Reschedule Requested"
      ).length,
      confirmedBookings: allRequests.filter(
        (r) => r.status === "Confirmed" || r.status === "Assigned"
      ).length,
      inProgressServices: allRequests.filter((r) => r.status === "In Progress")
        .length,
      completedServices: allRequests.filter((r) => r.status === "Completed")
        .length,
      cancelledBookings: allRequests.filter((r) => r.status === "Cancelled")
        .length,
      monthlyRevenue: Number(revRow.total || 0),
      totalRevenue: Number(totalRevRow.total || 0),
      openEnquiries: enquiries.filter((e) => e.status === "new").length,
      totalStaff: staffList.length,
      activeStaff: staffList.filter((s) => s.is_active).length,
      openComplaints,
    },
    recentActivity,
    upcomingSchedule,
    recentEnquiries: enquiries.slice(0, 5),
    charts: {
      dailyBookings: Array.from(dailyMap.entries()).map(([date, v]) => ({
        date,
        count: v.count,
        revenue: v.revenue,
      })),
      statusBreakdown: Array.from(statusMap.entries()).map(
        ([status, count]) => ({ status, count })
      ),
      planDistribution: Array.from(planMap.entries()).map(([name, count]) => ({
        name,
        count,
      })),
      cityDistribution: Array.from(cityMap.entries()).map(([city, count]) => ({
        city,
        count,
      })),
      staffWorkload: staffList.map((s) => ({
        id: s.id,
        name: s.full_name,
        serviceArea: s.service_area,
        doing: s.in_progress_count || 0,
        bucket: s.bucket_count || 0,
        completed: s.completed_jobs_count || 0,
        complaints: s.open_complaints_count || 0,
      })),
    },
  };
}

export async function getAdminCustomers(
  search?: string
): Promise<AdminCustomerDetail[]> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data: profiles } = await client
      .from("profiles")
      .select("*")
      .eq("role", "customer")
      .order("created_at", { ascending: false });

    const [{ data: vehicles }, { data: addresses }, { data: subs }, { data: reqs }] =
      await Promise.all([
        client.from("vehicles").select("*"),
        client.from("customer_addresses").select("*"),
        client
          .from("customer_subscriptions")
          .select("*, plan:subscription_plans(*)"),
        client.from("service_requests").select("id, user_id"),
      ]);

    let list = (profiles || []).map((p) => ({
      ...(p as Profile),
      vehicles: (vehicles || []).filter((v) => v.user_id === p.id) as Vehicle[],
      addresses: (addresses || []).filter(
        (a) => a.user_id === p.id
      ) as CustomerAddress[],
      subscriptions: (subs || []).filter(
        (s) => s.user_id === p.id
      ) as CustomerSubscription[],
      requestCount: (reqs || []).filter((r) => r.user_id === p.id).length,
    }));

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      );
    }
    return list;
  }

  if (isPostgresConfigured()) {
    const [profilesRes, vehiclesRes, addressesRes, subsRes, reqsRes] =
      await Promise.all([
        pgQuery<Profile>(
          "SELECT * FROM profiles WHERE role = 'customer' ORDER BY created_at DESC"
        ),
        pgQuery<Vehicle>("SELECT * FROM vehicles"),
        pgQuery<CustomerAddress>("SELECT * FROM customer_addresses"),
        pgQuery<CustomerSubscription>(
          `SELECT cs.*, to_jsonb(sp.*) as plan
           FROM customer_subscriptions cs
           LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id`
        ),
        pgQuery<{ id: string; user_id: string }>(
          "SELECT id, user_id FROM service_requests"
        ),
      ]);

    let list: AdminCustomerDetail[] = profilesRes.rows.map((p) => ({
      ...p,
      is_active: Boolean(p.is_active),
      vehicles: vehiclesRes.rows.filter((v) => v.user_id === p.id),
      addresses: addressesRes.rows.filter((a) => a.user_id === p.id),
      subscriptions: subsRes.rows.filter((s) => s.user_id === p.id),
      requestCount: reqsRes.rows.filter((r) => r.user_id === p.id).length,
    }));

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      );
    }
    return list;
  }

  const db = getSqliteDb();
  const rows = db
    .prepare(
      "SELECT * FROM profiles WHERE role = 'customer' ORDER BY created_at DESC"
    )
    .all() as Array<Omit<Profile, "is_active"> & { is_active: number }>;

  let list: AdminCustomerDetail[] = rows.map((p) => {
    const vehicles = db
      .prepare("SELECT * FROM vehicles WHERE user_id = ?")
      .all(p.id) as Vehicle[];
    const addresses = (
      db
        .prepare("SELECT * FROM customer_addresses WHERE user_id = ?")
        .all(p.id) as Array<
        Omit<CustomerAddress, "is_default"> & { is_default: number }
      >
    ).map((a) => ({ ...a, is_default: a.is_default === 1 }));
    const subs = db
      .prepare("SELECT * FROM customer_subscriptions WHERE user_id = ?")
      .all(p.id) as CustomerSubscription[];
    const reqCount = (
      db
        .prepare("SELECT COUNT(*) as c FROM service_requests WHERE user_id = ?")
        .get(p.id) as { c: number }
    ).c;

    return {
      ...p,
      is_active: p.is_active === 1,
      vehicles,
      addresses,
      subscriptions: subs,
      requestCount: reqCount,
    };
  });

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }
  return list;
}

export async function getAdminCustomerFullProfile(
  customerId: string
): Promise<AdminCustomerFullProfile | null> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data: profile } = await client
      .from("profiles")
      .select("*")
      .eq("id", customerId)
      .single();
    if (!profile) return null;

    const [
      addresses,
      vehicles,
      subscriptions,
      requests,
      { data: payments },
      history,
      notifications,
      { data: auditLogs },
    ] = await Promise.all([
      getCustomerAddresses(customerId),
      getCustomerVehicles(customerId),
      getCustomerSubscriptions(customerId),
      getUserServiceRequests(customerId),
      client
        .from("payments")
        .select("*")
        .eq("user_id", customerId)
        .order("created_at", { ascending: false }),
      getUserServiceHistory(customerId),
      getCustomerNotifications(customerId),
      client
        .from("audit_logs")
        .select("*")
        .eq("entity_id", customerId)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    return {
      profile: profile as Profile,
      addresses,
      vehicles,
      subscriptions,
      requests,
      completedCleanings: requests.filter((r) => r.status === "Completed"),
      payments: (payments || []) as PaymentRecord[],
      history,
      notifications,
      auditLogs: (auditLogs || []) as AuditLog[],
    };
  }

  if (isPostgresConfigured()) {
    const profile = await pgQueryOne<Profile>(
      "SELECT * FROM profiles WHERE id = $1 LIMIT 1",
      [customerId]
    );
    if (!profile) return null;

    const [
      addresses,
      vehicles,
      subscriptions,
      requests,
      paymentsRes,
      history,
      notifications,
      auditRes,
    ] = await Promise.all([
      getCustomerAddresses(customerId),
      getCustomerVehicles(customerId),
      getCustomerSubscriptions(customerId),
      getUserServiceRequests(customerId),
      pgQuery<PaymentRecord>(
        "SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC",
        [customerId]
      ),
      getUserServiceHistory(customerId),
      getCustomerNotifications(customerId),
      pgQuery<AuditLog>(
        "SELECT * FROM audit_logs WHERE entity_id = $1 OR actor_id = $2::uuid ORDER BY created_at DESC LIMIT 30",
        [customerId, customerId]
      ),
    ]);

    return {
      profile: { ...profile, is_active: Boolean(profile.is_active) },
      addresses,
      vehicles,
      subscriptions,
      requests,
      completedCleanings: requests.filter((r) => r.status === "Completed"),
      payments: paymentsRes.rows,
      history,
      notifications,
      auditLogs: auditRes.rows,
    };
  }

  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM profiles WHERE id = ?")
    .get(customerId) as
    | (Omit<Profile, "is_active"> & { is_active: number })
    | undefined;
  if (!row) return null;

  const [addresses, vehicles, subscriptions, requests, history, notifications] =
    await Promise.all([
      getCustomerAddresses(customerId),
      getCustomerVehicles(customerId),
      getCustomerSubscriptions(customerId),
      getUserServiceRequests(customerId),
      getUserServiceHistory(customerId),
      getCustomerNotifications(customerId),
    ]);

  const payments = db
    .prepare("SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC")
    .all(customerId) as PaymentRecord[];

  const auditRows = db
    .prepare(
      "SELECT * FROM audit_logs WHERE entity_id = ? OR actor_id = ? ORDER BY created_at DESC LIMIT 30"
    )
    .all(customerId, customerId) as Array<
    Omit<AuditLog, "metadata"> & { metadata: string }
  >;

  return {
    profile: { ...row, is_active: row.is_active === 1 },
    addresses,
    vehicles,
    subscriptions,
    requests,
    completedCleanings: requests.filter((r) => r.status === "Completed"),
    payments,
    history,
    notifications,
    auditLogs: auditRows.map((a) => ({
      ...a,
      metadata: JSON.parse(a.metadata || "{}"),
    })),
  };
}

export async function toggleCustomerActiveStatus(
  adminId: string,
  customerId: string,
  isActive: boolean
) {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { error } = await client
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", customerId)
      .eq("role", "customer");
    if (error) throw new Error(error.message);
    await client.from("audit_logs").insert({
      actor_id: adminId,
      actor_role: "admin",
      action: isActive ? "activate_customer" : "deactivate_customer",
      entity_type: "profile",
      entity_id: customerId,
    });
    return;
  }

  if (isPostgresConfigured()) {
    const now = new Date().toISOString();
    await pgTransaction(async (client) => {
      await client.query(
        "UPDATE profiles SET is_active = $1, updated_at = $2 WHERE id = $3 AND role = 'customer'",
        [isActive, now, customerId]
      );
      await client.query(
        `INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at)
         VALUES ($1, $2, 'admin', $3, 'profile', $4, '{}'::jsonb, $5)`,
        [
          crypto.randomUUID(),
          adminId,
          isActive ? "activate_customer" : "deactivate_customer",
          customerId,
          now,
        ]
      );
    });
    return;
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE profiles SET is_active = ?, updated_at = ? WHERE id = ? AND role = 'customer'"
  ).run(isActive ? 1 : 0, now, customerId);
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at)
     VALUES (?, ?, 'admin', ?, 'profile', ?, '{}', ?)`
  ).run(
    crypto.randomUUID(),
    adminId,
    isActive ? "activate_customer" : "deactivate_customer",
    customerId,
    now
  );
}

export async function getStaffList(): Promise<StaffMember[]> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const [{ data, error }, allRequests, { data: complaints }] =
      await Promise.all([
        client
          .from("staff")
          .select("*")
          .order("created_at", { ascending: false }),
        getAllServiceRequestsAdmin(),
        client.from("staff_complaints").select("id, staff_id, status"),
      ]);
    if (error) throw new Error(error.message);

    return ((data || []) as StaffMember[]).map((s) => {
      const staffJobs = allRequests.filter(
        (r) => r.assignment?.staff_id === s.id
      );
      return {
        ...s,
        in_progress_count: staffJobs.filter((r) => r.status === "In Progress")
          .length,
        completed_jobs_count: staffJobs.filter((r) => r.status === "Completed")
          .length,
        bucket_count: staffJobs.filter((r) =>
          ["Assigned", "Confirmed"].includes(r.status)
        ).length,
        open_complaints_count: (complaints || []).filter(
          (c) => c.staff_id === s.id && c.status !== "resolved"
        ).length,
      };
    });
  }

  if (isPostgresConfigured()) {
    const [staffRes, assignRes, complaintRes] = await Promise.all([
      pgQuery<StaffMember>("SELECT * FROM staff ORDER BY created_at DESC"),
      pgQuery<{ staff_id: string; status: string }>(
        `SELECT sa.staff_id, sr.status
         FROM service_assignments sa
         JOIN service_requests sr ON sr.id = sa.service_request_id
         WHERE sa.status != 'reassigned'`
      ),
      pgQuery<{ staff_id: string; status: string }>(
        "SELECT staff_id, status FROM staff_complaints WHERE status != 'resolved'"
      ),
    ]);

    return staffRes.rows.map((r) => {
      const jobs = assignRes.rows.filter((a) => a.staff_id === r.id);
      return {
        ...r,
        father_name: r.father_name ?? null,
        aadhar_number: r.aadhar_number ?? null,
        address: r.address ?? null,
        is_active: Boolean(r.is_active),
        in_progress_count: jobs.filter((j) => j.status === "In Progress").length,
        completed_jobs_count: jobs.filter((j) => j.status === "Completed").length,
        bucket_count: jobs.filter((j) =>
          ["Assigned", "Confirmed"].includes(j.status)
        ).length,
        open_complaints_count: complaintRes.rows.filter((c) => c.staff_id === r.id)
          .length,
      };
    });
  }

  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT * FROM staff ORDER BY created_at DESC")
    .all() as Array<Omit<StaffMember, "is_active"> & { is_active: number }>;

  const assignmentStats = db
    .prepare(
      `SELECT sa.staff_id, sr.status
       FROM service_assignments sa
       JOIN service_requests sr ON sr.id = sa.service_request_id
       WHERE sa.status != 'reassigned'`
    )
    .all() as Array<{ staff_id: string; status: string }>;

  const complaintStats = db
    .prepare(
      "SELECT staff_id, status FROM staff_complaints WHERE status != 'resolved'"
    )
    .all() as Array<{ staff_id: string; status: string }>;

  return rows.map((r) => {
    const jobs = assignmentStats.filter((a) => a.staff_id === r.id);
    return {
      ...r,
      father_name: r.father_name ?? null,
      aadhar_number: r.aadhar_number ?? null,
      address: r.address ?? null,
      is_active: r.is_active === 1,
      in_progress_count: jobs.filter((j) => j.status === "In Progress").length,
      completed_jobs_count: jobs.filter((j) => j.status === "Completed").length,
      bucket_count: jobs.filter((j) =>
        ["Assigned", "Confirmed"].includes(j.status)
      ).length,
      open_complaints_count: complaintStats.filter((c) => c.staff_id === r.id)
        .length,
    };
  });
}

export async function getAdminStaffFullProfile(
  staffId: string
): Promise<AdminStaffFullProfile | null> {
  const [staffList, allRequests, customers] = await Promise.all([
    getStaffList(),
    getAllServiceRequestsAdmin(),
    getAdminCustomers(),
  ]);

  const staff = staffList.find((s) => s.id === staffId);
  if (!staff) return null;

  const allJobs = allRequests.filter((r) => r.assignment?.staff_id === staffId);
  const doingJobs = allJobs.filter((r) => r.status === "In Progress");
  const bucketJobs = allJobs.filter((r) =>
    ["Assigned", "Confirmed"].includes(r.status)
  );
  const completedJobs = allJobs.filter((r) => r.status === "Completed");

  let complaints: StaffComplaint[] = [];
  let history: ServiceHistoryEntry[] = [];

  if (isPostgresConfigured()) {
    const [compRes, histRes] = await Promise.all([
      pgQuery<StaffComplaint>(
        `SELECT sc.*,
                CASE WHEN p.id IS NOT NULL THEN jsonb_build_object('id', p.id, 'full_name', p.full_name, 'email', p.email, 'phone', p.phone) ELSE NULL END as customer,
                sr.booking_code
         FROM staff_complaints sc
         LEFT JOIN profiles p ON p.id = sc.customer_id
         LEFT JOIN service_requests sr ON sr.id = sc.service_request_id
         WHERE sc.staff_id = $1
         ORDER BY sc.created_at DESC`,
        [staffId]
      ),
      pgQuery<ServiceHistoryEntry>(
        "SELECT * FROM service_history WHERE staff_id = $1 ORDER BY created_at DESC LIMIT 40",
        [staffId]
      ),
    ]);
    complaints = compRes.rows;
    history = histRes.rows;
  } else if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const [{ data: compRows }, { data: histRows }] = await Promise.all([
      client
        .from("staff_complaints")
        .select("*, customer:profiles!customer_id(id, full_name, email, phone)")
        .eq("staff_id", staffId)
        .order("created_at", { ascending: false }),
      client
        .from("service_history")
        .select("*")
        .eq("staff_id", staffId)
        .order("created_at", { ascending: false })
        .limit(40),
    ]);
    complaints = (compRows || []) as StaffComplaint[];
    history = (histRows || []) as ServiceHistoryEntry[];
  } else {
    const db = getSqliteDb();
    const compRows = db
      .prepare(
        "SELECT * FROM staff_complaints WHERE staff_id = ? ORDER BY created_at DESC"
      )
      .all(staffId) as Array<Record<string, unknown>>;
    complaints = compRows.map((c) => {
      const cust = c.customer_id
        ? (db
            .prepare("SELECT id, full_name, email, phone FROM profiles WHERE id = ?")
            .get(String(c.customer_id)) as
            | Pick<Profile, "id" | "full_name" | "email" | "phone">
            | undefined)
        : undefined;
      const req = c.service_request_id
        ? (db
            .prepare("SELECT booking_code FROM service_requests WHERE id = ?")
            .get(String(c.service_request_id)) as
            | { booking_code: string }
            | undefined)
        : undefined;
      return {
        id: String(c.id),
        staff_id: String(c.staff_id),
        customer_id: c.customer_id ? String(c.customer_id) : null,
        service_request_id: c.service_request_id
          ? String(c.service_request_id)
          : null,
        subject: String(c.subject),
        description: String(c.description),
        severity: c.severity as StaffComplaint["severity"],
        status: c.status as StaffComplaint["status"],
        resolution_notes: c.resolution_notes ? String(c.resolution_notes) : null,
        reported_by: c.reported_by ? String(c.reported_by) : null,
        created_at: String(c.created_at),
        updated_at: String(c.updated_at),
        customer: cust ?? null,
        booking_code: req?.booking_code ?? null,
      };
    });

    history = db
      .prepare(
        "SELECT * FROM service_history WHERE staff_id = ? ORDER BY created_at DESC LIMIT 40"
      )
      .all(staffId) as ServiceHistoryEntry[];
  }

  return {
    staff,
    activities: {
      doingCount: doingJobs.length,
      bucketCount: bucketJobs.length,
      completedCount: completedJobs.length,
      totalAssignedCount: allJobs.length,
    },
    doingJobs,
    bucketJobs,
    completedJobs,
    allJobs,
    complaints,
    history,
    customersSummary: customers.map((c) => ({
      id: c.id,
      full_name: c.full_name,
      email: c.email,
    })),
  };
}

export async function createStaffMember(input: {
  fullName: string;
  email: string;
  phone: string;
  fatherName?: string | null;
  aadharNumber?: string | null;
  address?: string | null;
  serviceArea: string;
  vehicleSpecialty: "car" | "bike" | "both";
  password?: string;
}): Promise<StaffMember> {
  const email = input.email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const client = createSupabaseAdminClient();
    let userId: string | null = null;
    if (input.password) {
      const { data: createdUser, error: uErr } =
        await client.auth.admin.createUser({
          email,
          password: input.password,
          email_confirm: true,
          user_metadata: { full_name: input.fullName.trim(), phone: input.phone },
        });
      if (uErr) throw new Error(uErr.message);
      userId = createdUser.user.id;
      await client.from("profiles").upsert({
        id: userId,
        role: "staff",
        full_name: input.fullName.trim(),
        email,
        phone: input.phone.trim(),
        is_active: true,
      });
    }

    const { data, error } = await client
      .from("staff")
      .insert({
        user_id: userId,
        full_name: input.fullName.trim(),
        email,
        phone: input.phone.trim(),
        father_name: input.fatherName?.trim() || null,
        aadhar_number: input.aadharNumber?.trim() || null,
        address: input.address?.trim() || null,
        service_area: input.serviceArea.trim(),
        vehicle_specialty: input.vehicleSpecialty,
        is_active: true,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as StaffMember;
  }

  if (isPostgresConfigured()) {
    const existing = await pgQueryOne<{ id: string }>(
      "SELECT id FROM staff WHERE email = $1 LIMIT 1",
      [email]
    );
    if (existing) {
      throw new Error("A staff member with this email already exists.");
    }

    const staffId = crypto.randomUUID();
    const now = new Date().toISOString();

    const created = await pgTransaction(async (client) => {
      let linkedUserId: string | null = null;
      if (input.password) {
        const existingProfile = await client.query<{ id: string }>(
          "SELECT id FROM profiles WHERE email = $1 LIMIT 1",
          [email]
        );
        if (existingProfile.rows[0]) {
          throw new Error("A user account with this email already exists.");
        }
        const roleRes = await client.query<{ id: string }>(
          "SELECT id FROM roles WHERE name = 'staff' LIMIT 1"
        );
        linkedUserId = crypto.randomUUID();
        await client.query(
          `INSERT INTO profiles (id, role_id, role, full_name, email, phone, is_active, created_at, updated_at)
           VALUES ($1, $2, 'staff', $3, $4, $5, TRUE, $6, $6)`,
          [
            linkedUserId,
            roleRes.rows[0]?.id ?? null,
            input.fullName.trim(),
            email,
            input.phone.trim(),
            now,
          ]
        );
        await client.query(
          `INSERT INTO password_hashes (user_id, password_hash, updated_at) VALUES ($1, $2, $3)`,
          [linkedUserId, hashPassword(input.password), now]
        );
      }

      const staffRes = await client.query<StaffMember>(
        `INSERT INTO staff (id, user_id, full_name, email, phone, father_name, aadhar_number, address, service_area, vehicle_specialty, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, $11, $11)
         RETURNING *`,
        [
          staffId,
          linkedUserId,
          input.fullName.trim(),
          email,
          input.phone.trim(),
          input.fatherName?.trim() || null,
          input.aadharNumber?.trim() || null,
          input.address?.trim() || null,
          input.serviceArea.trim(),
          input.vehicleSpecialty,
          now,
        ]
      );
      return staffRes.rows[0];
    });

    return {
      ...created,
      is_active: Boolean(created.is_active),
      in_progress_count: 0,
      completed_jobs_count: 0,
      bucket_count: 0,
      open_complaints_count: 0,
    };
  }

  const db = getSqliteDb();
  const existing = db
    .prepare("SELECT id FROM staff WHERE email = ?")
    .get(email);
  if (existing) {
    throw new Error("A staff member with this email already exists.");
  }

  const staffId = crypto.randomUUID();
  const now = new Date().toISOString();
  let linkedUserId: string | null = null;

  db.transaction(() => {
    if (input.password) {
      const existingProfile = db
        .prepare("SELECT id FROM profiles WHERE email = ?")
        .get(email) as { id: string } | undefined;
      if (existingProfile) {
        throw new Error("A user account with this email already exists.");
      }
      const roleRow = db
        .prepare("SELECT id FROM roles WHERE name = 'staff'")
        .get() as { id: string } | undefined;
      linkedUserId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO profiles (id, role_id, role, full_name, email, phone, is_active, created_at, updated_at)
         VALUES (?, ?, 'staff', ?, ?, ?, 1, ?, ?)`
      ).run(
        linkedUserId,
        roleRow?.id ?? null,
        input.fullName.trim(),
        email,
        input.phone.trim(),
        now,
        now
      );
      db.prepare(
        `INSERT INTO password_hashes (user_id, password_hash, updated_at) VALUES (?, ?, ?)`
      ).run(linkedUserId, hashPassword(input.password), now);
    }

    db.prepare(
      `INSERT INTO staff (id, user_id, full_name, email, phone, father_name, aadhar_number, address, service_area, vehicle_specialty, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      staffId,
      linkedUserId,
      input.fullName.trim(),
      email,
      input.phone.trim(),
      input.fatherName?.trim() || null,
      input.aadharNumber?.trim() || null,
      input.address?.trim() || null,
      input.serviceArea.trim(),
      input.vehicleSpecialty,
      now,
      now
    );
  })();

  const created = db
    .prepare("SELECT * FROM staff WHERE id = ?")
    .get(staffId) as Omit<StaffMember, "is_active"> & { is_active: number };
  return {
    ...created,
    father_name: created.father_name ?? null,
    aadhar_number: created.aadhar_number ?? null,
    address: created.address ?? null,
    is_active: created.is_active === 1,
    in_progress_count: 0,
    completed_jobs_count: 0,
    bucket_count: 0,
    open_complaints_count: 0,
  };
}

export async function updateStaffDetails(
  adminId: string,
  staffId: string,
  input: {
    fullName: string;
    phone: string;
    fatherName?: string | null;
    aadharNumber?: string | null;
    address?: string | null;
    serviceArea: string;
    vehicleSpecialty: "car" | "bike" | "both";
  }
): Promise<StaffMember> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data, error } = await client
      .from("staff")
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        father_name: input.fatherName?.trim() || null,
        aadhar_number: input.aadharNumber?.trim() || null,
        address: input.address?.trim() || null,
        service_area: input.serviceArea.trim(),
        vehicle_specialty: input.vehicleSpecialty,
      })
      .eq("id", staffId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await client.from("audit_logs").insert({
      actor_id: adminId,
      actor_role: "admin",
      action: "update_staff_profile",
      entity_type: "staff",
      entity_id: staffId,
    });
    return data as StaffMember;
  }

  if (isPostgresConfigured()) {
    const now = new Date().toISOString();
    const updated = await pgTransaction(async (client) => {
      const res = await client.query<StaffMember>(
        `UPDATE staff SET
          full_name = $1, phone = $2, father_name = $3, aadhar_number = $4, address = $5,
          service_area = $6, vehicle_specialty = $7, updated_at = $8
         WHERE id = $9
         RETURNING *`,
        [
          input.fullName.trim(),
          input.phone.trim(),
          input.fatherName?.trim() || null,
          input.aadharNumber?.trim() || null,
          input.address?.trim() || null,
          input.serviceArea.trim(),
          input.vehicleSpecialty,
          now,
          staffId,
        ]
      );
      await client.query(
        `INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at)
         VALUES ($1, $2, 'admin', 'update_staff_profile', 'staff', $3, '{}'::jsonb, $4)`,
        [crypto.randomUUID(), adminId, staffId, now]
      );
      return res.rows[0];
    });
    if (!updated) throw new Error("Staff member not found.");
    return { ...updated, is_active: Boolean(updated.is_active) };
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE staff SET
      full_name = ?, phone = ?, father_name = ?, aadhar_number = ?, address = ?,
      service_area = ?, vehicle_specialty = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    input.fullName.trim(),
    input.phone.trim(),
    input.fatherName?.trim() || null,
    input.aadharNumber?.trim() || null,
    input.address?.trim() || null,
    input.serviceArea.trim(),
    input.vehicleSpecialty,
    now,
    staffId
  );

  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at)
     VALUES (?, ?, 'admin', 'update_staff_profile', 'staff', ?, '{}', ?)`
  ).run(crypto.randomUUID(), adminId, staffId, now);

  const updated = db
    .prepare("SELECT * FROM staff WHERE id = ?")
    .get(staffId) as Omit<StaffMember, "is_active"> & { is_active: number };
  return { ...updated, is_active: updated.is_active === 1 };
}

export async function createStaffComplaint(
  adminId: string,
  input: {
    staffId: string;
    customerId?: string | null;
    serviceRequestId?: string | null;
    subject: string;
    description: string;
    severity: "low" | "medium" | "high";
  }
): Promise<StaffComplaint> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data, error } = await client
      .from("staff_complaints")
      .insert({
        staff_id: input.staffId,
        customer_id: input.customerId || null,
        service_request_id: input.serviceRequestId || null,
        subject: input.subject.trim(),
        description: input.description.trim(),
        severity: input.severity,
        status: "open",
        reported_by: adminId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as StaffComplaint;
  }

  if (isPostgresConfigured()) {
    const now = new Date().toISOString();
    const row = await pgQueryOne<StaffComplaint>(
      `INSERT INTO staff_complaints (
        id, staff_id, customer_id, service_request_id, subject, description, severity, status, reported_by, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'open', $8, $9, $9)
      RETURNING *`,
      [
        crypto.randomUUID(),
        input.staffId,
        input.customerId || null,
        input.serviceRequestId || null,
        input.subject.trim(),
        input.description.trim(),
        input.severity,
        adminId,
        now,
      ]
    );
    if (!row) throw new Error("Failed to create staff complaint.");
    return row;
  }

  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO staff_complaints (
      id, staff_id, customer_id, service_request_id, subject, description, severity, status, reported_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
  ).run(
    id,
    input.staffId,
    input.customerId || null,
    input.serviceRequestId || null,
    input.subject.trim(),
    input.description.trim(),
    input.severity,
    adminId,
    now,
    now
  );
  return db
    .prepare("SELECT * FROM staff_complaints WHERE id = ?")
    .get(id) as StaffComplaint;
}

export async function updateStaffComplaint(
  adminId: string,
  input: {
    id: string;
    status: "open" | "investigating" | "resolved";
    resolutionNotes?: string | null;
  }
) {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    await client
      .from("staff_complaints")
      .update({
        status: input.status,
        resolution_notes: input.resolutionNotes ?? null,
      })
      .eq("id", input.id);
    await client.from("audit_logs").insert({
      actor_id: adminId,
      actor_role: "admin",
      action: "update_staff_complaint",
      entity_type: "staff_complaint",
      entity_id: input.id,
      metadata: { status: input.status },
    });
    return;
  }

  if (isPostgresConfigured()) {
    await pgTransaction(async (client) => {
      await client.query(
        "UPDATE staff_complaints SET status = $1, resolution_notes = $2, updated_at = $3 WHERE id = $4",
        [input.status, input.resolutionNotes ?? null, new Date().toISOString(), input.id]
      );
      await client.query(
        `INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at)
         VALUES ($1, $2, 'admin', 'update_staff_complaint', 'staff_complaint', $3, $4::jsonb, $5)`,
        [
          crypto.randomUUID(),
          adminId,
          input.id,
          JSON.stringify({ status: input.status }),
          new Date().toISOString(),
        ]
      );
    });
    return;
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE staff_complaints SET status = ?, resolution_notes = ?, updated_at = ? WHERE id = ?"
  ).run(input.status, input.resolutionNotes ?? null, now, input.id);
}

export async function toggleStaffActive(staffId: string, isActive: boolean) {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    await client
      .from("staff")
      .update({ is_active: isActive })
      .eq("id", staffId);
    return;
  }

  if (isPostgresConfigured()) {
    await pgQuery(
      "UPDATE staff SET is_active = $1, updated_at = $2 WHERE id = $3",
      [isActive, new Date().toISOString(), staffId]
    );
    return;
  }

  const db = getSqliteDb();
  db.prepare(
    "UPDATE staff SET is_active = ?, updated_at = ? WHERE id = ?"
  ).run(isActive ? 1 : 0, new Date().toISOString(), staffId);
}

export async function getAdminEnquiries(): Promise<Enquiry[]> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data, error } = await client
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Enquiry[];
  }

  if (isPostgresConfigured()) {
    const res = await pgQuery<Enquiry>(
      "SELECT * FROM enquiries ORDER BY created_at DESC"
    );
    return res.rows;
  }

  const db = getSqliteDb();
  return db
    .prepare("SELECT * FROM enquiries ORDER BY created_at DESC")
    .all() as Enquiry[];
}

export async function updateAdminEnquiry(
  id: string,
  status: Enquiry["status"],
  adminNotes?: string | null
) {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    await client
      .from("enquiries")
      .update({ status, admin_notes: adminNotes ?? null })
      .eq("id", id);
    return;
  }

  if (isPostgresConfigured()) {
    await pgQuery(
      "UPDATE enquiries SET status = $1, admin_notes = $2, updated_at = $3 WHERE id = $4",
      [status, adminNotes ?? null, new Date().toISOString(), id]
    );
    return;
  }

  const db = getSqliteDb();
  db.prepare(
    "UPDATE enquiries SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?"
  ).run(status, adminNotes ?? null, new Date().toISOString(), id);
}

export async function getAdminAuditLogs(): Promise<AuditLog[]> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();
    const { data } = await client
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40);
    return (data || []) as AuditLog[];
  }

  if (isPostgresConfigured()) {
    const res = await pgQuery<AuditLog>(
      "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40"
    );
    return res.rows;
  }

  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40")
    .all() as Array<Omit<AuditLog, "metadata"> & { metadata: string }>;
  return rows.map((r) => ({
    ...r,
    metadata: JSON.parse(r.metadata || "{}"),
  }));
}
