import crypto from "crypto";
import { isPostgresConfigured, isSupabaseConfigured } from "@/lib/env";
import { pgQueryOne } from "@/lib/db/postgres";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Enquiry } from "@/types";

export async function createEnquiry(input: {
  name: string;
  email?: string | null;
  phone: string;
  vehicleType?: string | null;
  city?: string | null;
  source?: "contact_form" | "booking_enquiry" | "whatsapp_intent";
  message: string;
}): Promise<Enquiry> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("enquiries")
      .insert({
        name: input.name.trim(),
        email: input.email ? input.email.trim().toLowerCase() : null,
        phone: input.phone.trim(),
        vehicle_type: input.vehicleType || null,
        city: input.city || null,
        source: input.source || "contact_form",
        message: input.message.trim(),
        status: "new",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Enquiry;
  }

  if (isPostgresConfigured()) {
    const row = await pgQueryOne<Enquiry>(
      `INSERT INTO enquiries (id, name, email, phone, vehicle_type, city, source, message, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', $9, $9)
       RETURNING *`,
      [
        crypto.randomUUID(),
        input.name.trim(),
        input.email ? input.email.trim().toLowerCase() : null,
        input.phone.trim(),
        input.vehicleType || null,
        input.city || null,
        input.source || "contact_form",
        input.message.trim(),
        new Date().toISOString(),
      ]
    );
    if (!row) throw new Error("Failed to create enquiry.");
    return row;
  }

  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO enquiries (id, name, email, phone, vehicle_type, city, source, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
  ).run(
    id,
    input.name.trim(),
    input.email ? input.email.trim().toLowerCase() : null,
    input.phone.trim(),
    input.vehicleType || null,
    input.city || null,
    input.source || "contact_form",
    input.message.trim(),
    now,
    now
  );
  return db.prepare("SELECT * FROM enquiries WHERE id = ?").get(id) as Enquiry;
}
