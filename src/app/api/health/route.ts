import { NextResponse } from "next/server";
import { isPostgresConfigured, isSupabaseConfigured } from "@/lib/env";
import { pgQuery } from "@/lib/db/postgres";
import { getSqliteDb } from "@/lib/db/sqlite";

export async function GET() {
  const mode = isPostgresConfigured()
    ? "postgres"
    : isSupabaseConfigured()
    ? "supabase"
    : "sqlite";

  if (mode === "postgres") {
    await pgQuery("SELECT 1");
  } else if (mode === "sqlite") {
    getSqliteDb();
  }

  return NextResponse.json({
    ok: true,
    brand: "SHINZO",
    backend: mode,
    timestamp: new Date().toISOString(),
  });
}
