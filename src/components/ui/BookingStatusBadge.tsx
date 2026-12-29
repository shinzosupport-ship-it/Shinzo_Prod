import React from "react";
import type { BookingStatus } from "@/types";

const STATUS_STYLES: Record<BookingStatus, string> = {
  Pending: "bg-amber-50 border-amber-200 text-amber-800",
  Confirmed: "bg-sky-50 border-sky-200 text-sky-800",
  Assigned: "bg-slate-100 border-slate-200 text-[#1D3247]",
  "In Progress": "bg-indigo-50 border-indigo-200 text-indigo-800",
  Completed: "bg-emerald-50 border-emerald-200 text-emerald-800",
  Cancelled: "bg-rose-50 border-rose-200 text-rose-800",
  "Reschedule Requested": "bg-slate-100 border-slate-200 text-[#1D3247]",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-semibold ${
        STATUS_STYLES[status] || "bg-slate-100 border-slate-200 text-slate-800"
      }`}
    >
      {status}
    </span>
  );
}
