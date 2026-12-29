import React, { Suspense } from "react";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { LoginFormClient } from "@/features/auth/LoginFormClient";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const googleEnabled = isGoogleOAuthConfigured();
  return (
    <Suspense fallback={null}>
      <LoginFormClient googleEnabled={googleEnabled} />
    </Suspense>
  );
}
