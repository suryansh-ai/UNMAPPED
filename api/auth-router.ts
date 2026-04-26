import * as cookie from "cookie";
import { z } from "zod";
import { Session } from "@contracts/constants";
import { getSessionCookieOptions } from "./lib/cookies";
import { createRouter, authedQuery, publicQuery } from "./middleware";
import { env } from "./lib/env";
import { signSessionToken } from "./kimi/session";
import { findUserByEmailNormalized, findUserByUnionId, upsertUser } from "./queries/users";
import { hashPassword, verifyPassword } from "./lib/password";
import { verifyGoogleIdToken } from "./lib/google";

const legacyLoginInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().optional().nullable(),
  role: z.enum(["user", "admin"]).default("admin"),
});

const signupInput = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(120).optional(),
});

const passwordLoginInput = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

const googleLoginInput = z.object({
  idToken: z.string().min(20),
});

function normalizeIdentifier(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function issueSession(ctx: { resHeaders: Headers; req: Request }, unionId: string) {
  const sessionToken = await signSessionToken({
    unionId,
    clientId: env.appId.trim() || "local-app",
  });
  appendSessionCookie(ctx.resHeaders, ctx.req.headers, sessionToken, 60 * 60 * 24 * 30);
}

function appendSessionCookie(
  headers: Headers,
  reqHeaders: Headers,
  sessionValue: string,
  maxAgeSeconds?: number,
) {
  const cookieOptions = getSessionCookieOptions(reqHeaders);

  headers.append(
    "set-cookie",
    cookie.serialize(Session.cookieName, sessionValue, {
      httpOnly: cookieOptions.httpOnly,
      path: cookieOptions.path,
      sameSite: cookieOptions.sameSite?.toLowerCase() as
        | "lax"
        | "none"
        | "strict",
      secure: cookieOptions.secure,
      maxAge: maxAgeSeconds,
    }),
  );
}

export const authRouter = createRouter({
  me: authedQuery.query((opts) => opts.ctx.user),

  signup: publicQuery.input(signupInput).mutation(async ({ input, ctx }) => {
    const emailNormalized = normalizeEmail(input.email);
    const existing = await findUserByEmailNormalized(emailNormalized);
    if (existing) {
      throw new Error("Email is already in use.");
    }

    const passwordHash = await hashPassword(input.password);
    const unionId = `email:${emailNormalized}`;
    const name = (input.name?.trim() || emailNormalized.split("@")[0] || "User").slice(0, 120);

    await upsertUser({
      unionId,
      name,
      email: input.email.trim(),
      emailNormalized,
      passwordHash,
      passwordUpdatedAt: new Date(),
      avatar: null,
      role: env.ownerEmail && env.ownerEmail === emailNormalized ? "admin" : "user",
      lastSignInAt: new Date(),
    });

    const user = await findUserByUnionId(unionId);
    if (!user) throw new Error("Unable to create or load the signed-in user");

    await issueSession(ctx, unionId);
    return { user };
  }),

  login: publicQuery
    .input(z.union([passwordLoginInput, legacyLoginInput]))
    .mutation(async ({ input, ctx }) => {
      if ("password" in input && "email" in input && !("name" in input)) {
        const emailNormalized = normalizeEmail(input.email);
        const user = await findUserByEmailNormalized(emailNormalized);
        if (!user || !user.passwordHash) {
          throw new Error("Invalid email or password.");
        }
        const ok = await verifyPassword(input.password, user.passwordHash);
        if (!ok) {
          throw new Error("Invalid email or password.");
        }

        await upsertUser({
          unionId: user.unionId,
          lastSignInAt: new Date(),
        });

        await issueSession(ctx, user.unionId);
        return { user };
      }

      // Legacy (demo/admin) login: keep current UI working.
      const legacy = input as z.infer<typeof legacyLoginInput>;
      const role = legacy.role ?? "admin";
      const identifierSource = legacy.email?.trim() || legacy.name.trim();
      const unionId = `${role}:${normalizeIdentifier(identifierSource) || "admin-user"}`;
      const name = legacy.name.trim();
      const email = legacy.email?.trim() || null;
      const emailNormalized = email ? normalizeEmail(email) : null;

      await upsertUser({
        unionId,
        name,
        email,
        emailNormalized,
        avatar: null,
        role,
        lastSignInAt: new Date(),
      });

      const user = await findUserByUnionId(unionId);
      if (!user) {
        throw new Error("Unable to create or load the signed-in user");
      }

      await issueSession(ctx, unionId);

      return { user };
    }),

  googleLogin: publicQuery.input(googleLoginInput).mutation(async ({ input, ctx }) => {
    const claims = await verifyGoogleIdToken(input.idToken);

    const unionId = `google:${claims.sub}`;
    const emailNormalized = claims.email ? normalizeEmail(claims.email) : null;
    const displayName =
      (claims.name || claims.given_name || (emailNormalized ? emailNormalized.split("@")[0] : "User")).slice(0, 120);
    const avatar = claims.picture ?? null;

    await upsertUser({
      unionId,
      name: displayName,
      email: claims.email?.trim() ?? null,
      emailNormalized,
      emailVerifiedAt: claims.email_verified ? new Date() : null,
      avatar,
      role: env.ownerEmail && emailNormalized && env.ownerEmail === emailNormalized ? "admin" : "user",
      lastSignInAt: new Date(),
    });

    const user = await findUserByUnionId(unionId);
    if (!user) throw new Error("Unable to create or load the signed-in user");

    await issueSession(ctx, unionId);
    return { user };
  }),

  logout: authedQuery.mutation(async ({ ctx }) => {
    appendSessionCookie(ctx.resHeaders, ctx.req.headers, "", 0);
    return { success: true };
  }),
});
