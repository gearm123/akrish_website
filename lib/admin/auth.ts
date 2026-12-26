/**
 * Login, sessions and attempt limits are all Better Auth's. This file sets it up
 * on our tables and adds what is ours: blocked users and the activity log.
 */
import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { username } from "better-auth/plugins/username";
import { siteUrl } from "@/lib/seo";
import { record } from "./activity";
import { adminPool } from "./db";
import { MAX_PASSWORD, MIN_PASSWORD } from "./roles";

const DAY = 60 * 60 * 24;
const ipOf = (headers?: Headers) => headers?.get("x-nf-client-connection-ip") ?? headers?.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;

function create() {
  const secret = process.env.BETTER_AUTH_SECRET!;
  return betterAuth({
    appName: "AKRISH",
    database: adminPool(),
    secret,
    baseURL: process.env.BETTER_AUTH_URL || process.env.URL || siteUrl,
    telemetry: { enabled: false },
    user: {
      modelName: "users",
      fields: { emailVerified: "email_verified", createdAt: "created_at", updatedAt: "updated_at" },
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "supplier", input: false },
        status: { type: "string", required: false, defaultValue: "active", input: false },
        lastLoginAt: { type: "date", required: false, input: false, fieldName: "last_login_at" },
      },
    },
    session: {
      modelName: "sessions",
      fields: { userId: "user_id", expiresAt: "expires_at", ipAddress: "ip_address", userAgent: "user_agent", createdAt: "created_at", updatedAt: "updated_at" },
      // Fourteen days after logging in, whatever was done since.
      expiresIn: 14 * DAY,
      disableSessionRefresh: true,
    },
    account: {
      modelName: "accounts",
      fields: {
        userId: "user_id", accountId: "account_id", providerId: "provider_id", accessToken: "access_token", refreshToken: "refresh_token", idToken: "id_token",
        accessTokenExpiresAt: "access_token_expires_at", refreshTokenExpiresAt: "refresh_token_expires_at", createdAt: "created_at", updatedAt: "updated_at",
      },
    },
    verification: { modelName: "verifications", fields: { expiresAt: "expires_at", createdAt: "created_at", updatedAt: "updated_at" }, storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "rate_limits",
      fields: { lastRequest: "last_request" },
      window: 60,
      max: 60,
      // Per address: this many tries, then a wait of that many seconds.
      customRules: { "/sign-in/username": { window: 300, max: 5 } },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
    },
    databaseHooks: {
      session: {
        create: {
          // Reached only with the right password.
          before: async (session) => {
            const { rows } = await adminPool().query("SELECT status FROM users WHERE id = $1", [session.userId]);
            if (rows[0]?.status !== "active") throw new APIError("FORBIDDEN", { code: "USER_BLOCKED" });
          },
          after: async (session, context) => {
            const { rows } = await adminPool().query("UPDATE users SET last_login_at = now() WHERE id = $1 RETURNING id, name", [session.userId]);
            // The library keeps only the network part of an IPv6 address; the log gets the whole one.
            await record("login", { actor: rows[0], ip: ipOf(context?.headers) });
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-out") return;
        const found = await getSessionFromCtx(ctx);
        if (found) await record("logout", { actor: found.user, ip: ipOf(ctx.headers) });
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/username" || !(ctx.context.returned instanceof APIError)) return;
        await record("login_failed", { target: { name: String(ctx.body?.username ?? "") }, ip: ipOf(ctx.headers) });
      }),
    },
    advanced: { cookiePrefix: "akrish", ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip", "x-forwarded-for"] } },
    plugins: [username({ displayUsername: false })],
  });
}

let auth: ReturnType<typeof create> | undefined;

/** Nothing without a database and a secret: the login pages are then closed. */
export function getAuth() {
  if (!process.env.NETLIFY_DB_URL || (process.env.BETTER_AUTH_SECRET ?? "").length < 32) return undefined;
  return (auth ??= create());
}
