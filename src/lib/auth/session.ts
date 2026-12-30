import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies, headers } from "next/headers";
import { isPostgresConfigured, isSupabaseConfigured } from "@/lib/env";
import { pgQuery, pgQueryOne } from "@/lib/db/postgres";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSqliteDb } from "@/lib/db/sqlite";
import type { Profile, UserRole } from "@/types";

const SESSION_COOKIE = "shinzo_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export const ALWAYS_ADMIN_EMAILS = new Set(["shinzo.support@gmail.com"]);

export function isAlwaysAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ALWAYS_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const secretFile = path.join(dataDir, ".auth-secret");
  if (fs.existsSync(secretFile)) {
    cachedSecret = fs.readFileSync(secretFile, "utf8").trim();
    return cachedSecret;
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  cachedSecret = generated;
  return generated;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

interface SessionPayload {
  sub: string;
  role: UserRole;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function setLocalSessionCookie(userId: string, role: UserRole) {
  const token = signToken({
    sub: userId,
    role,
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  });
  const hdrs = await headers();
  const forwardedProto = hdrs.get("x-forwarded-proto");
  const origin = hdrs.get("origin") || hdrs.get("referer") || "";
  const isHttps =
    forwardedProto === "https" || origin.startsWith("https://");

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut error
    }
  }
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<Profile | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (!profile || !profile.is_active) return null;
      if (isAlwaysAdminEmail(profile.email) && profile.role !== "admin") {
        return { ...(profile as Profile), role: "admin" };
      }
      return profile as Profile;
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;

  if (isPostgresConfigured()) {
    const row = await pgQueryOne<Profile>(
      "SELECT * FROM profiles WHERE id = $1 LIMIT 1",
      [payload.sub]
    );
    if (!row || !row.is_active) return null;
    if (isAlwaysAdminEmail(row.email) && row.role !== "admin") {
      const adminRole = await pgQueryOne<{ id: string }>(
        "SELECT id FROM roles WHERE name = 'admin' LIMIT 1"
      );
      await pgQuery(
        "UPDATE profiles SET role = 'admin', role_id = $1, updated_at = now() WHERE id = $2",
        [adminRole?.id ?? null, row.id]
      );
      return { ...row, role: "admin", is_active: true };
    }
    return { ...row, is_active: Boolean(row.is_active) };
  }

  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM profiles WHERE id = ?")
    .get(payload.sub) as
    | (Omit<Profile, "is_active"> & { is_active: number })
    | undefined;
  if (!row || row.is_active !== 1) return null;
  if (isAlwaysAdminEmail(row.email) && row.role !== "admin") {
    const adminRole = db
      .prepare("SELECT id FROM roles WHERE name = 'admin'")
      .get() as { id: string } | undefined;
    db.prepare(
      "UPDATE profiles SET role = 'admin', role_id = ?, updated_at = ? WHERE id = ?"
    ).run(adminRole?.id ?? null, new Date().toISOString(), row.id);
    return {
      ...row,
      role: "admin",
      is_active: true,
    };
  }
  return {
    ...row,
    is_active: row.is_active === 1,
  };
}

export async function requireSessionUser(): Promise<Profile> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(allowed: UserRole[]): Promise<Profile> {
  const user = await requireSessionUser();
  if (!allowed.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
