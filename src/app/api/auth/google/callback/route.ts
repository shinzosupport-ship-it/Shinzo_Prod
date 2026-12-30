import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/request-origin";
import { findOrCreateGoogleUser } from "@/services/auth.service";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = getRequestOrigin(req);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Google sign-in was cancelled.")}`
    );
  }

  const cookieStore = await cookies();
  const storedState = cookieStore.get("shinzo_google_state")?.value;
  cookieStore.delete("shinzo_google_state");

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Invalid Google OAuth session state.")}`
    );
  }

  let nextPath = "/dashboard";
  try {
    const parsed = JSON.parse(
      Buffer.from(state, "base64url").toString("utf8")
    ) as { next?: string };
    if (
      parsed.next &&
      parsed.next.startsWith("/") &&
      !parsed.next.startsWith("//")
    ) {
      nextPath = parsed.next;
    }
  } catch {
    // fallback to /dashboard
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/login?google_setup=1`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(
        tokenJson.error_description || "Failed to exchange Google code."
      );
    }

    const userRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );
    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.email || profile.email_verified === false) {
      throw new Error("Google account email could not be verified.");
    }

    const user = await findOrCreateGoogleUser({
      email: profile.email,
      fullName: profile.name || profile.email.split("@")[0],
      avatarUrl: profile.picture || null,
    });

    const target =
      user.role === "admin"
        ? "/admin"
        : user.role === "staff"
        ? "/staff"
        : nextPath;

    return NextResponse.redirect(`${origin}${target}`);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Google sign-in failed";
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(msg)}`
    );
  }
}
