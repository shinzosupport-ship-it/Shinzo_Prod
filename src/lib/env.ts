export function isPostgresConfigured(): boolean {
  const mode = process.env.SHINZO_DB_MODE ?? "auto";
  if (mode === "sqlite" || mode === "supabase") return false;
  return Boolean(process.env.DATABASE_URL);
}

export function isSupabaseConfigured(): boolean {
  const mode = process.env.SHINZO_DB_MODE ?? "auto";
  if (mode === "sqlite" || mode === "postgres") return false;
  if (mode === "auto" && process.env.DATABASE_URL) return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function isGoogleOAuthConfigured(): boolean {
  if (isSupabaseConfigured()) return true;
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

export const PUBLIC_CONFIG = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  contactPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "9182361042",
  contactPhoneDisplay:
    process.env.NEXT_PUBLIC_CONTACT_PHONE_DISPLAY || "91823 61042",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919182361042",
  defaultCities: (
    process.env.NEXT_PUBLIC_SERVICE_CITIES || "Bengaluru,Hyderabad,Pune"
  )
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean),
  paymentGatewayEnabled:
    process.env.NEXT_PUBLIC_PAYMENT_GATEWAY_ENABLED === "true",
};
