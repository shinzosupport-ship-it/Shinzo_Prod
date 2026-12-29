import { apiError, apiSuccess } from "@/lib/api-response";
import { findOrCreateGoogleUser } from "@/services/auth.service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { idToken?: string };
    if (!body.idToken) {
      throw new Error("Google idToken is required");
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        body.idToken
      )}`
    );
    const info = (await verifyRes.json()) as {
      aud?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
      error_description?: string;
    };

    if (!verifyRes.ok || !info.email) {
      throw new Error(info.error_description || "Invalid Google ID token");
    }

    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && info.aud !== expectedClientId) {
      throw new Error("Google token audience mismatch");
    }

    if (info.email_verified !== true && info.email_verified !== "true") {
      throw new Error("Google email is not verified");
    }

    const user = await findOrCreateGoogleUser({
      email: info.email,
      fullName: info.name || info.email.split("@")[0],
      avatarUrl: info.picture || null,
    });

    return apiSuccess({ user });
  } catch (err) {
    return apiError(err, 401);
  }
}
