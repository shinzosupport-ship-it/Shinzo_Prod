import crypto from "crypto";
import { isPostgresConfigured, isSupabaseConfigured, PUBLIC_CONFIG } from "@/lib/env";
import { pgQueryOne, pgTransaction } from "@/lib/db/postgres";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSqliteDb } from "@/lib/db/sqlite";
import {
  clearSessionCookie,
  hashPassword,
  isAlwaysAdminEmail,
  setLocalSessionCookie,
  verifyPassword,
} from "@/lib/auth/session";
import type { Profile } from "@/types";

export async function registerCustomer(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ user: Profile; needsEmailVerification?: boolean }> {
  const email = input.email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
        },
        emailRedirectTo: `${PUBLIC_CONFIG.appUrl}/login`,
      },
    });
    if (error || !data.user) {
      throw new Error(error?.message || "Unable to create account");
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    return {
      user: (profile as Profile) || {
        id: data.user.id,
        role: "customer",
        full_name: input.fullName.trim(),
        email,
        phone: input.phone.trim(),
        avatar_url: null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      needsEmailVerification: !data.session,
    };
  }

  if (isPostgresConfigured()) {
    const existing = await pgQueryOne<{ id: string }>(
      "SELECT id FROM profiles WHERE email = $1",
      [email]
    );
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const created = await pgTransaction(async (client) => {
      const roleRes = await client.query<{ id: string }>(
        "SELECT id FROM roles WHERE name = 'customer' LIMIT 1"
      );
      const roleId = roleRes.rows[0]?.id ?? null;

      const profRes = await client.query<Profile>(
        `INSERT INTO profiles (id, role_id, role, full_name, email, phone, is_active, created_at, updated_at)
         VALUES ($1, $2, 'customer', $3, $4, $5, TRUE, $6, $6)
         RETURNING *`,
        [userId, roleId, input.fullName.trim(), email, input.phone.trim(), now]
      );

      await client.query(
        `INSERT INTO password_hashes (user_id, password_hash, updated_at) VALUES ($1, $2, $3)`,
        [userId, hashPassword(input.password), now]
      );

      await client.query(
        `INSERT INTO notifications (id, user_id, title, message, type, link)
         VALUES ($1, $2, 'Welcome to SHINZO', 'Add your vehicle and address to schedule your first doorstep clean.', 'info', '/book')`,
        [crypto.randomUUID(), userId]
      );

      return profRes.rows[0];
    });

    await setLocalSessionCookie(userId, "customer");
    return { user: { ...created, is_active: Boolean(created.is_active) } };
  }

  const db = getSqliteDb();
  const existing = db
    .prepare("SELECT id FROM profiles WHERE email = ?")
    .get(email) as { id: string } | undefined;
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const targetRole = isAlwaysAdminEmail(email) ? "admin" : "customer";
  const roleRow = db
    .prepare("SELECT id FROM roles WHERE name = ?")
    .get(targetRole) as { id: string } | undefined;
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  const insertTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO profiles (id, role_id, role, full_name, email, phone, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      userId,
      roleRow?.id ?? null,
      targetRole,
      input.fullName.trim(),
      email,
      input.phone.trim(),
      now,
      now
    );

    db.prepare(
      `INSERT INTO password_hashes (user_id, password_hash, updated_at) VALUES (?, ?, ?)`
    ).run(userId, hashPassword(input.password), now);

    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link)
       VALUES (?, ?, 'Welcome to SHINZO', 'Add your vehicle and address to schedule your first doorstep clean.', 'info', '/book')`
    ).run(crypto.randomUUID(), userId);
  });

  insertTx();
  await setLocalSessionCookie(userId, targetRole);

  const created = db
    .prepare("SELECT * FROM profiles WHERE id = ?")
    .get(userId) as Omit<Profile, "is_active"> & { is_active: number };

  return {
    user: { ...created, is_active: created.is_active === 1 },
  };
}

export async function loginWithEmailPassword(input: {
  email: string;
  password: string;
}): Promise<Profile> {
  const email = input.email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });
    if (error || !data.user) {
      throw new Error(error?.message || "Invalid email or password.");
    }
    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();
    if (profErr || !profile) {
      throw new Error("Profile record not found.");
    }
    if (!profile.is_active) {
      await supabase.auth.signOut();
      throw new Error("Your account has been deactivated. Please contact SHINZO support.");
    }
    if (isAlwaysAdminEmail(profile.email) && profile.role !== "admin") {
      return { ...(profile as Profile), role: "admin" };
    }
    return profile as Profile;
  }

  if (isPostgresConfigured()) {
    const row = await pgQueryOne<Profile>(
      "SELECT * FROM profiles WHERE email = $1 LIMIT 1",
      [email]
    );
    if (!row) {
      throw new Error("Invalid email or password.");
    }
    if (!row.is_active) {
      throw new Error("Your account has been deactivated. Please contact SHINZO support.");
    }
    const pwdRow = await pgQueryOne<{ password_hash: string }>(
      "SELECT password_hash FROM password_hashes WHERE user_id = $1",
      [row.id]
    );
    if (!pwdRow || !verifyPassword(input.password, pwdRow.password_hash)) {
      throw new Error("Invalid email or password.");
    }
    await setLocalSessionCookie(row.id, row.role);
    return { ...row, is_active: Boolean(row.is_active) };
  }

  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM profiles WHERE email = ?")
    .get(email) as (Omit<Profile, "is_active"> & { is_active: number }) | undefined;

  if (!row) {
    throw new Error("Invalid email or password.");
  }

  if (row.is_active !== 1) {
    throw new Error("Your account has been deactivated. Please contact SHINZO support.");
  }

  const pwdRow = db
    .prepare("SELECT password_hash FROM password_hashes WHERE user_id = ?")
    .get(row.id) as { password_hash: string } | undefined;

  if (!pwdRow || !verifyPassword(input.password, pwdRow.password_hash)) {
    throw new Error("Invalid email or password.");
  }

  if (isAlwaysAdminEmail(row.email) && row.role !== "admin") {
    const adminRole = db
      .prepare("SELECT id FROM roles WHERE name = 'admin'")
      .get() as { id: string } | undefined;
    db.prepare(
      "UPDATE profiles SET role = 'admin', role_id = ?, updated_at = ? WHERE id = ?"
    ).run(adminRole?.id ?? null, new Date().toISOString(), row.id);
    row.role = "admin";
  }

  await setLocalSessionCookie(row.id, row.role);
  return { ...row, is_active: row.is_active === 1 };
}

export async function requestPasswordReset(emailInput: string): Promise<{
  message: string;
  localResetUrl?: string;
}> {
  const email = emailInput.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${PUBLIC_CONFIG.appUrl}/reset-password`,
    });
    if (error) throw new Error(error.message);
    return {
      message:
        "If an account exists for that email, a password reset link has been sent.",
    };
  }

  if (isPostgresConfigured()) {
    const user = await pgQueryOne<{ id: string }>(
      "SELECT id FROM profiles WHERE email = $1 LIMIT 1",
      [email]
    );
    if (!user) {
      return {
        message:
          "If an account exists for that email, password reset instructions have been prepared.",
      };
    }
    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await pgQueryOne(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [crypto.randomUUID(), user.id, tokenHash, expiresAt]
    );
    return {
      message:
        "Password reset link generated. Without an SMTP provider configured, use the direct reset link below.",
      localResetUrl: `/reset-password?token=${rawToken}`,
    };
  }

  const db = getSqliteDb();
  const user = db
    .prepare("SELECT id FROM profiles WHERE email = ?")
    .get(email) as { id: string } | undefined;

  if (!user) {
    return {
      message:
        "If an account exists for that email, password reset instructions have been prepared.",
    };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`
  ).run(crypto.randomUUID(), user.id, tokenHash, expiresAt);

  return {
    message:
      "Password reset link generated. In local mode without an SMTP provider, use the direct reset link below.",
    localResetUrl: `/reset-password?token=${rawToken}`,
  };
}

export async function resetPasswordWithToken(input: {
  token: string;
  password: string;
}): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({
      password: input.password,
    });
    if (error) throw new Error(error.message);
    return;
  }

  if (isPostgresConfigured()) {
    const tokenHash = crypto
      .createHash("sha256")
      .update(input.token)
      .digest("hex");
    const resetRow = await pgQueryOne<{
      id: string;
      user_id: string;
      expires_at: string;
      used_at: string | null;
    }>(
      `SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = $1 LIMIT 1`,
      [tokenHash]
    );
    if (!resetRow || resetRow.used_at || new Date(resetRow.expires_at) < new Date()) {
      throw new Error("Reset link is invalid or has expired.");
    }
    const now = new Date().toISOString();
    await pgTransaction(async (client) => {
      await client.query(
        `INSERT INTO password_hashes (user_id, password_hash, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = EXCLUDED.updated_at`,
        [resetRow.user_id, hashPassword(input.password), now]
      );
      await client.query(
        `UPDATE password_resets SET used_at = $1 WHERE id = $2`,
        [now, resetRow.id]
      );
    });
    return;
  }

  const db = getSqliteDb();
  const tokenHash = crypto
    .createHash("sha256")
    .update(input.token)
    .digest("hex");

  const resetRow = db
    .prepare(
      `SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?`
    )
    .get(tokenHash) as
    | { id: string; user_id: string; expires_at: string; used_at: string | null }
    | undefined;

  if (!resetRow || resetRow.used_at || new Date(resetRow.expires_at) < new Date()) {
    throw new Error("Reset link is invalid or has expired.");
  }

  const now = new Date().toISOString();
  db.transaction(() => {
    db.prepare(
      `INSERT INTO password_hashes (user_id, password_hash, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at`
    ).run(resetRow.user_id, hashPassword(input.password), now);

    db.prepare(`UPDATE password_resets SET used_at = ? WHERE id = ?`).run(
      now,
      resetRow.id
    );
  })();
}

export async function findOrCreateGoogleUser(input: {
  email: string;
  fullName: string;
  avatarUrl?: string | null;
}): Promise<Profile> {
  const email = input.email.trim().toLowerCase();

  if (isPostgresConfigured()) {
    const existing = await pgQueryOne<Profile>(
      "SELECT * FROM profiles WHERE email = $1 LIMIT 1",
      [email]
    );
    if (existing) {
      if (!existing.is_active) {
        throw new Error("Your account has been deactivated. Please contact SHINZO support.");
      }
      if (input.avatarUrl && !existing.avatar_url) {
        await pgQueryOne(
          "UPDATE profiles SET avatar_url = $1, updated_at = $2 WHERE id = $3",
          [input.avatarUrl, new Date().toISOString(), existing.id]
        );
      }
      await setLocalSessionCookie(existing.id, existing.role);
      return {
        ...existing,
        avatar_url: existing.avatar_url || input.avatarUrl || null,
        is_active: true,
      };
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const created = await pgTransaction(async (client) => {
      const roleRes = await client.query<{ id: string }>(
        "SELECT id FROM roles WHERE name = 'customer' LIMIT 1"
      );
      const roleId = roleRes.rows[0]?.id ?? null;
      const profRes = await client.query<Profile>(
        `INSERT INTO profiles (id, role_id, role, full_name, email, phone, avatar_url, is_active, created_at, updated_at)
         VALUES ($1, $2, 'customer', $3, $4, '', $5, TRUE, $6, $6)
         RETURNING *`,
        [
          userId,
          roleId,
          input.fullName.trim() || email.split("@")[0],
          email,
          input.avatarUrl || null,
          now,
        ]
      );
      await client.query(
        `INSERT INTO notifications (id, user_id, title, message, type, link, created_at)
         VALUES ($1, $2, 'Welcome to SHINZO', 'Signed in with Google. Add your vehicle and address to schedule your first doorstep clean.', 'info', '/book', $3)`,
        [crypto.randomUUID(), userId, now]
      );
      return profRes.rows[0];
    });

    await setLocalSessionCookie(userId, "customer");
    return { ...created, is_active: Boolean(created.is_active) };
  }

  const db = getSqliteDb();
  const existing = db
    .prepare("SELECT * FROM profiles WHERE email = ?")
    .get(email) as (Omit<Profile, "is_active"> & { is_active: number }) | undefined;

  if (existing) {
    if (existing.is_active !== 1) {
      throw new Error("Your account has been deactivated. Please contact SHINZO support.");
    }
    if (input.avatarUrl && !existing.avatar_url) {
      db.prepare("UPDATE profiles SET avatar_url = ?, updated_at = ? WHERE id = ?").run(
        input.avatarUrl,
        new Date().toISOString(),
        existing.id
      );
    }
    const effectiveRole = isAlwaysAdminEmail(email) ? "admin" : existing.role;
    if (effectiveRole !== existing.role) {
      const adminRole = db
        .prepare("SELECT id FROM roles WHERE name = 'admin'")
        .get() as { id: string } | undefined;
      db.prepare(
        "UPDATE profiles SET role = 'admin', role_id = ?, updated_at = ? WHERE id = ?"
      ).run(adminRole?.id ?? null, new Date().toISOString(), existing.id);
    }
    await setLocalSessionCookie(existing.id, effectiveRole);
    return {
      ...existing,
      role: effectiveRole,
      avatar_url: existing.avatar_url || input.avatarUrl || null,
      is_active: true,
    };
  }

  const targetRole = isAlwaysAdminEmail(email) ? "admin" : "customer";
  const roleRow = db
    .prepare("SELECT id FROM roles WHERE name = ?")
    .get(targetRole) as { id: string } | undefined;
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO profiles (id, role_id, role, full_name, email, phone, avatar_url, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)`
    ).run(
      userId,
      roleRow?.id ?? null,
      targetRole,
      input.fullName.trim() || email.split("@")[0],
      email,
      input.avatarUrl || null,
      now,
      now
    );

    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link, created_at)
       VALUES (?, ?, 'Welcome to SHINZO', 'Signed in with Google. Add your vehicle and address to schedule your first doorstep clean.', 'info', '/book', ?)`
    ).run(crypto.randomUUID(), userId, now);
  })();

  await setLocalSessionCookie(userId, targetRole);
  const created = db
    .prepare("SELECT * FROM profiles WHERE id = ?")
    .get(userId) as Omit<Profile, "is_active"> & { is_active: number };
  return { ...created, is_active: created.is_active === 1 };
}

export async function logoutCurrent() {
  await clearSessionCookie();
}
