"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Calendar, Clock, Check, Trash2, X, Lock } from "lucide-react";
import { TIME_SLOTS } from "@/lib/validation";
import type { ScheduledSlot } from "@/types";

export const REQUIRED_MONTHLY_SLOTS = 12;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatShortDate(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatMonthRange(startIso: string, endIso: string): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  const startLabel = start.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const endLabel = end.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
}

function slotKey(date: string, timeSlot: string): string {
  return `${date}|${timeSlot}`;
}

export function MonthlySlotPicker({
  value,
  onChange,
  requiredCount = REQUIRED_MONTHLY_SLOTS,
  anchorDateIso,
  excludeRequestId,
  refreshKey = 0,
  lockTodayAndPast,
}: {
  value: ScheduledSlot[];
  onChange: (slots: ScheduledSlot[]) => void;
  requiredCount?: number;
  anchorDateIso?: string;
  excludeRequestId?: string;
  refreshKey?: number;
  lockTodayAndPast?: boolean;
}) {
  const isEditingExisting = lockTodayAndPast ?? Boolean(excludeRequestId);
  const [defaultTimeSlot, setDefaultTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [bookedSlots, setBookedSlots] = useState<ScheduledSlot[]>([]);
  const fetchKey = `${excludeRequestId || ""}:${refreshKey}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loadingAvailability = loadedKey !== fetchKey;

  useEffect(() => {
    let active = true;
    const qs = excludeRequestId
      ? `?excludeRequestId=${encodeURIComponent(excludeRequestId)}`
      : "";
    fetch(`/api/bookings/booked-slots${qs}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json?.ok && Array.isArray(json.data?.bookedSlots)) {
          setBookedSlots(json.data.bookedSlots);
        }
      })
      .catch(() => {
        // Keep current state on transient network failure
      })
      .finally(() => {
        if (active) setLoadedKey(fetchKey);
      });
    return () => {
      active = false;
    };
  }, [excludeRequestId, refreshKey, fetchKey]);

  const bookedSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of bookedSlots) {
      set.add(slotKey(s.date, s.timeSlot));
    }
    return set;
  }, [bookedSlots]);

  const bookedCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of bookedSlots) {
      map.set(s.date, (map.get(s.date) || 0) + 1);
    }
    return map;
  }, [bookedSlots]);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  const isDateLocked = (iso: string) => isEditingExisting && iso <= todayIso;

  const windowStartIso = useMemo(() => {
    if (anchorDateIso && anchorDateIso >= todayIso) return anchorDateIso;
    if (anchorDateIso && value.length > 0) {
      const earliest = [...value].sort((a, b) => a.date.localeCompare(b.date))[0].date;
      if (earliest < todayIso) return earliest;
    }
    return todayIso;
  }, [anchorDateIso, todayIso, value]);

  // Build 1-month (30-day) calendar cells padded to full weeks
  const { calendarCells, windowEndIso } = useMemo(() => {
    const start = parseIsoDate(windowStartIso);
    const days: string[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(toIsoDate(d));
    }
    const endIso = days[days.length - 1];
    const startWeekday = start.getDay();
    const cells: Array<{ iso: string | null; isInWindow: boolean }> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, isInWindow: false });
    }
    for (const iso of days) {
      cells.push({ iso, isInWindow: true });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, isInWindow: false });
    }

    return { calendarCells: cells, windowEndIso: endIso };
  }, [windowStartIso]);

  const selectedMap = useMemo(() => {
    const map = new Map<string, ScheduledSlot>();
    for (const slot of value) {
      map.set(slot.date, slot);
    }
    return map;
  }, [value]);

  const sortedSlots = useMemo(
    () => [...value].sort((a, b) => a.date.localeCompare(b.date)),
    [value]
  );

  function toggleDate(iso: string) {
    setLimitNotice(null);
    if (isDateLocked(iso)) {
      setLimitNotice("Today's and past slots are locked and cannot be changed.");
      return;
    }
    if (selectedMap.has(iso)) {
      onChange(value.filter((s) => s.date !== iso));
      return;
    }
    if (value.length >= requiredCount) {
      setLimitNotice(
        `You already selected ${requiredCount} slots. Remove a date first to pick another.`
      );
      return;
    }
    if ((bookedCountByDate.get(iso) || 0) >= TIME_SLOTS.length) {
      setLimitNotice(`All time slots on ${formatShortDate(iso)} are already booked.`);
      return;
    }
    if (bookedSet.has(slotKey(iso, defaultTimeSlot))) {
      setLimitNotice(
        `${defaultTimeSlot} on ${formatShortDate(iso)} is already booked. Please choose another date or time slot.`
      );
      return;
    }
    onChange([...value, { date: iso, timeSlot: defaultTimeSlot }]);
  }

  function updateSlotTime(iso: string, timeSlot: string) {
    if (isDateLocked(iso)) {
      setLimitNotice("Today's and past slots are locked and cannot be changed.");
      return;
    }
    if (bookedSet.has(slotKey(iso, timeSlot))) {
      setLimitNotice(
        `${timeSlot} on ${formatShortDate(iso)} is already booked by another customer.`
      );
      return;
    }
    setLimitNotice(null);
    onChange(
      value.map((s) => (s.date === iso ? { ...s, timeSlot } : s))
    );
  }

  function applyDefaultToAll() {
    let skipped = 0;
    let lockedCount = 0;
    const updated = value.map((s) => {
      if (isDateLocked(s.date)) {
        lockedCount += 1;
        return s;
      }
      if (bookedSet.has(slotKey(s.date, defaultTimeSlot))) {
        skipped += 1;
        return s;
      }
      return { ...s, timeSlot: defaultTimeSlot };
    });
    onChange(updated);
    if (skipped > 0 || lockedCount > 0) {
      const parts: string[] = [];
      if (lockedCount > 0) {
        parts.push(`${lockedCount} today/past ${lockedCount === 1 ? "slot is" : "slots are"} locked`);
      }
      if (skipped > 0) {
        parts.push(`${skipped} ${skipped === 1 ? "date kept its" : "dates kept their"} existing slot because ${defaultTimeSlot} was already booked`);
      }
      setLimitNotice(`Applied to editable future dates. ${parts.join("; ")}.`);
    } else {
      setLimitNotice(null);
    }
  }

  function clearAll() {
    setLimitNotice(null);
    if (isEditingExisting) {
      onChange(value.filter((s) => isDateLocked(s.date)));
      return;
    }
    onChange([]);
  }

  const remaining = Math.max(0, requiredCount - value.length);
  const isComplete = value.length === requiredCount;

  return (
    <div className="space-y-4">
      {/* Default Time Slot Picker */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#1D3247]">
            <Clock className="w-4 h-4 text-[#1D3247]" />
            Default Time Slot (applied to new selections)
          </label>
          {value.length > 0 && (
            <button
              type="button"
              onClick={applyDefaultToAll}
              className="text-[11px] font-semibold text-[#1D3247] hover:underline"
            >
              Apply to all selected
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {TIME_SLOTS.map((slot) => {
            const active = slot === defaultTimeSlot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setDefaultTimeSlot(slot);
                  setLimitNotice(null);
                }}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-mono transition ${
                  active
                    ? "shinzo-gradient border-[#1D3247] text-white font-semibold"
                    : "bg-[#F8FAFC] border-slate-200 text-[#0F1C2A] hover:border-[#1D3247]/40"
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-Month Calendar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-display font-bold text-[#0F1C2A]">
              <Calendar className="w-4 h-4 text-[#1D3247]" />
              {formatMonthRange(windowStartIso, windowEndIso)}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Tap {requiredCount} available dates. Slots booked by other customers are shared globally and cannot be double-booked.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {loadingAvailability && (
              <span className="text-[11px] text-[#64748B]">Checking availability...</span>
            )}
            <span
              className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${
                isComplete
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                  : "bg-white border border-slate-200 text-[#1D3247]"
              }`}
            >
              {value.length} / {requiredCount} selected
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {value.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-rose-300 text-xs font-semibold text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          {/* Availability Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm shinzo-gradient inline-block" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-300 inline-block" />
              Slot Booked
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-100 border border-rose-300 inline-block" />
              Full
            </span>
          </div>
        </div>

        {limitNotice && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <span>{limitNotice}</span>
            <button type="button" onClick={() => setLimitNotice(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-[11px] font-semibold uppercase text-[#64748B] py-1"
            >
              {day}
            </div>
          ))}
          {calendarCells.map((cell, idx) => {
            if (!cell.iso || !cell.isInWindow) {
              return <div key={`empty-${idx}`} className="h-12 sm:h-13" />;
            }
            const d = parseIsoDate(cell.iso);
            const selected = selectedMap.has(cell.iso);
            const isPast = cell.iso < todayIso;
            const isLockedDay = isDateLocked(cell.iso);
            const isDefaultBooked = bookedSet.has(slotKey(cell.iso, defaultTimeSlot));
            const isAllBooked = (bookedCountByDate.get(cell.iso) || 0) >= TIME_SLOTS.length;
            const isFirstOfMonth = d.getDate() === 1;
            const monthShort = d.toLocaleDateString("en-IN", { month: "short" });

            return (
              <button
                key={cell.iso}
                type="button"
                disabled={
                  isLockedDay || ((isPast || isAllBooked || isDefaultBooked) && !selected)
                }
                onClick={() => toggleDate(cell.iso!)}
                title={
                  isLockedDay
                    ? "Today's and past slots cannot be edited"
                    : isAllBooked
                    ? "All time slots booked"
                    : isDefaultBooked
                    ? `${defaultTimeSlot} is already booked — choose another time slot`
                    : undefined
                }
                className={`relative h-12 sm:h-13 rounded-xl border text-xs sm:text-sm font-semibold transition flex flex-col items-center justify-center ${
                  selected
                    ? isLockedDay
                      ? "bg-slate-600 border-slate-600 text-white cursor-not-allowed opacity-85"
                      : "shinzo-gradient border-[#1D3247] text-white shadow-xs"
                    : isPast || isLockedDay
                    ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                    : isAllBooked
                    ? "bg-rose-50 border-rose-200 text-rose-400 cursor-not-allowed"
                    : isDefaultBooked
                    ? "bg-amber-50 border-amber-200 text-amber-500 cursor-not-allowed opacity-80"
                    : "bg-white border-slate-200 text-[#0F1C2A] hover:border-[#1D3247]"
                }`}
              >
                {selected && !isLockedDay && (
                  <Check className="w-3 h-3 absolute top-1 right-1 opacity-90" />
                )}
                {(isLockedDay || (!selected && (isAllBooked || isDefaultBooked))) && (
                  <Lock className="w-2.5 h-2.5 absolute top-1 right-1 opacity-75" />
                )}
                <span className="leading-none">{d.getDate()}</span>
                <span
                  className={`text-[9px] leading-none mt-0.5 ${
                    selected
                      ? "text-white/80"
                      : isAllBooked
                      ? "text-rose-500 font-semibold"
                      : isDefaultBooked
                      ? "text-amber-700 font-semibold"
                      : isFirstOfMonth
                      ? "text-[#1D3247] font-bold"
                      : "text-[#64748B]"
                  }`}
                >
                  {selected
                    ? monthShort
                    : isAllBooked
                    ? "Full"
                    : isDefaultBooked
                    ? "Booked"
                    : monthShort}
                </span>
              </button>
            );
          })}
        </div>

        {!isComplete && (
          <p className="text-xs text-[#64748B]">
            Select <span className="font-semibold text-[#1D3247]">{remaining} more</span>{" "}
            {remaining === 1 ? "slot" : "slots"} to complete your 1-month schedule.
          </p>
        )}
      </div>

      {/* Selected Slots Editable List */}
      {sortedSlots.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[#1D3247] uppercase tracking-wider">
              Selected Slots ({sortedSlots.length}/{requiredCount})
            </h4>
            <span className="text-[11px] text-[#64748B]">
              Customize time slot per date
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
            {sortedSlots.map((slot, index) => {
              const locked = isDateLocked(slot.date);
              return (
                <div
                  key={slot.date}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                    locked
                      ? "bg-slate-50 border-slate-200 opacity-85"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-[#F2F5F9] text-[#1D3247] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1C2A] truncate">
                      <span>{formatShortDate(slot.date)}</span>
                      {locked && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-200 text-[9px] font-mono uppercase text-slate-600">
                          <Lock className="w-2.5 h-2.5" />
                          Locked
                        </span>
                      )}
                    </div>
                    <select
                      value={slot.timeSlot}
                      disabled={locked}
                      onChange={(e) => updateSlotTime(slot.date, e.target.value)}
                      className={`w-full mt-0.5 text-[11px] font-mono bg-transparent focus:outline-none ${
                        locked
                          ? "text-slate-500 cursor-not-allowed"
                          : "text-[#475569] cursor-pointer"
                      }`}
                    >
                      {TIME_SLOTS.map((ts) => {
                        const taken =
                          ts !== slot.timeSlot &&
                          bookedSet.has(slotKey(slot.date, ts));
                        return (
                          <option key={ts} value={ts} disabled={taken}>
                            {taken ? `${ts} (Booked)` : ts}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  {locked ? (
                    <span
                      title="Today's and past slots cannot be removed"
                      className="p-1.5 text-slate-400"
                    >
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleDate(slot.date)}
                      aria-label={`Remove ${slot.date}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
