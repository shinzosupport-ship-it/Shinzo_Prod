import React, { Suspense } from "react";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { RegisterFormClient } from "@/features/auth/RegisterFormClient";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const googleEnabled = isGoogleOAuthConfigured();
  return (
    <Suspense fallback={null}>
      <RegisterFormClient googleEnabled={googleEnabled} />
    </Suspense>
  );
}
