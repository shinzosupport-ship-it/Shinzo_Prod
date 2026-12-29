import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminCustomerFullProfile } from "@/services/admin.service";
import { AdminCustomerDetailClient } from "@/features/admin/AdminCustomerDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminCustomerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/admin/login");
  }
  if (user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F1C2A] flex items-center justify-center p-6">
        <div className="max-w-md rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold">Access Restricted</h1>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-2.5 rounded-full shinzo-gradient text-sm font-semibold text-white"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { id } = await params;
  const profileData = await getAdminCustomerFullProfile(id);
  if (!profileData) {
    notFound();
  }

  return <AdminCustomerDetailClient data={profileData} />;
}
