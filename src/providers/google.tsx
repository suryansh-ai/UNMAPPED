import type { ReactNode } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";

function getClientId() {
  const value = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  return (value ?? "").trim();
}

export function GoogleProvider({ children }: { children: ReactNode }) {
  const clientId = getClientId();
  if (!clientId) {
    // Allow the app to run without Google configured.
    return <>{children}</>;
  }

  return <GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>;
}

