"use client";

import React, { useState } from "react";
import { Car, Bike, Loader2, Upload } from "lucide-react";
import type { Vehicle } from "@/types";

export function VehicleForm({
  defaultType = "car",
  defaultPhone = "",
  onCreated,
  onCancel,
}: {
  defaultType?: "car" | "bike";
  defaultPhone?: string;
  onCreated: (v: Vehicle) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState({
    vehicleType: defaultType,
    brand: "",
    model: "",
    registrationNumber: "",
    color: "",
    phone: defaultPhone,
    imageUrl: "",
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/vehicle-image", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Upload failed");
      setForm((p) => ({ ...p, imageUrl: json.data.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone: form.phone.trim(),
          imageUrl: form.imageUrl || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to save vehicle");
      }
      onCreated(json.data.vehicle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save vehicle");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#1D3247] mb-1">
          Registration Number *
        </label>
        <input
          required
          type="text"
          value={form.registrationNumber}
          onChange={(e) =>
            setForm((p) => ({
              ...p,
              registrationNumber: e.target.value.toUpperCase(),
            }))
          }
          placeholder="KA01AB1234"
          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono uppercase text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D3247] mb-1">
          Vehicle Type *
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(["car", "bike"] as const).map((t) => {
            const active = form.vehicleType === t;
            const Icon = t === "car" ? Car : Bike;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setForm((p) => ({ ...p, vehicleType: t }))}
                className={`min-h-[46px] flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold transition ${
                  active
                    ? "shinzo-gradient border-[#1D3247] text-white"
                    : "bg-white border-slate-200 text-[#475569] hover:border-slate-200"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t === "car" ? "Car" : "Bike"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#1D3247] mb-1">
            Brand (Optional)
          </label>
          <input
            type="text"
            value={form.brand}
            onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
            placeholder={
              form.vehicleType === "car"
                ? "Hyundai / Honda"
                : "Royal Enfield / Yamaha"
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1D3247] mb-1">
            Model (Optional)
          </label>
          <input
            type="text"
            value={form.model}
            onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
            placeholder={
              form.vehicleType === "car" ? "Creta / City" : "Classic 350 / R15"
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#1D3247] mb-1">
            Phone Number *
          </label>
          <input
            required
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            placeholder="+91 98765 43210"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1D3247] mb-1">
            Colour (Optional)
          </label>
          <input
            type="text"
            value={form.color}
            onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
            placeholder="Midnight Black"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-[#0F1C2A] focus:outline-none focus:border-[#1D3247]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D3247] mb-1">
          Vehicle Photo (Optional)
        </label>
        <label className="flex items-center justify-between px-4 py-3 rounded-xl bg-white border border-dashed border-slate-300 text-xs text-[#475569] cursor-pointer hover:border-[#1D3247]">
          <span className="inline-flex items-center gap-2">
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#1D3247]" />
            ) : (
              <Upload className="w-4 h-4 text-[#1D3247]" />
            )}
            {form.imageUrl
              ? "Image uploaded — tap to replace"
              : uploading
              ? "Uploading..."
              : "Upload JPG/PNG/WEBP (max 3MB)"}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 min-h-[42px] rounded-full border border-slate-200 text-xs font-semibold text-[#475569] hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full shinzo-gradient text-xs sm:text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Vehicle
        </button>
      </div>
    </form>
  );
}
