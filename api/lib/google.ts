import * as jose from "jose";
import { env } from "./env";

type GoogleIdTokenClaims = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
};

let googleJwks: ReturnType<typeof jose.createRemoteJWKSet> | undefined;

function getGoogleJwks() {
  if (!googleJwks) {
    googleJwks = jose.createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
  }
  return googleJwks;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdTokenClaims> {
  const { payload } = await jose.jwtVerify(idToken, getGoogleJwks(), {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: env.googleClientId,
  });

  const sub = payload.sub;
  if (typeof sub !== "string" || !sub) {
    throw new Error("Invalid Google token (missing sub)");
  }

  return payload as unknown as GoogleIdTokenClaims;
}

