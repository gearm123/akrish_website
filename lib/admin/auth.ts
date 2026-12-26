/**
 * Login, sessions, password links and attempt limits are all Better Auth's. This file sets it up
 * on our tables and adds what is ours: blocked users, the first admin and the activity log.
 */
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { betterAuth } from "better-auth";
import { APIError, createAuthEndpoint, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import * as z from "zod";
import { siteUrl } from "@/lib/seo";
import { record } from "./activity";
import { adminPool } from "./db";
import { LINK_HOURS, MIN_PASSWORD } from "./roles";

const DAY = 60 * 60 * 24;
const digest = (text: string) => createHash("sha256").update(text).digest();

/** ADMIN_SETUP_CODE, if it is long enough to be worth anything. */
export const setupCode = () => ((process.env.ADMIN_SETUP_CODE ?? "").length >= 16 ? process.env.ADMIN_SETUP_CODE : undefined);

export async function adminExists() {
  const { rows } = await adminPool().query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1");
  return rows.length > 0;
}

const ipOf = (headers?: Headers) => headers?.get("x-nf-client-connection-ip") ?? headers?.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;

/** POST /api/auth/setup-admin: makes the first admin, and only the first. */
const firstAdmin = {
  id: "first-admin",
  endpoints: {
    setupAdmin: createAuthEndpoint(
      "/setup-admin",
      { method: "POST", body: z.object({ code: z.string().max(200), name: z.string().trim().min(2).max(80), email: z.email().max(200), password: z.string() }) },
      async (ctx) => {
        const expected = setupCode();
        if (!expected) throw new APIError("NOT_FOUND");
        const { code, name, email, password } = ctx.body;
        if (!timingSafeEqual(digest(code.trim()), digest(expected))) throw new APIError("FORBIDDEN", { code: "WRONG_CODE" });
        const { minPasswordLength, maxPasswordLength } = ctx.context.password.config;
        if (password.length < minPasswordLength) throw new APIError("BAD_REQUEST", { code: "PASSWORD_TOO_SHORT" });
        if (password.length > maxPasswordLength) throw new APIError("BAD_REQUEST", { code: "PASSWORD_TOO_LONG" });

        const lock = await adminPool().connect();
        try {
          // Two requests at once must not both find no admin. Held until the COMMIT below; a lock of
          // the whole session would not hold behind a connection pooler.
          await lock.query("BEGIN");
          await lock.query("SELECT pg_advisory_xact_lock(7002)");
          if (await adminExists()) throw new APIError("NOT_FOUND");
          const hash = await ctx.context.password.hash(password);
          const user = await ctx.context.internalAdapter.createUser({ name, email: email.toLowerCase(), emailVerified: true, role: "admin", status: "active" }, { method: "setup" });
          await ctx.context.internalAdapter.createAccount({ userId: user.id, providerId: "credential", accountId: user.id, password: hash });
          await record("admin_created", { actor: user, target: user, ip: ipOf(ctx.headers) });
        } finally {
          await lock.query("COMMIT").catch(() => {});
          lock.release();
        }
        return ctx.json({ status: true });
      },
    ),
  },
};

/** A link's token as Better Auth hands it out, to be copied instead of mailed. */
export const issuedTokens = new Map<string, string>();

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
    verification: { modelName: "one_time_links", fields: { expiresAt: "expires_at", createdAt: "created_at", updatedAt: "updated_at" }, storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "rate_limits",
      fields: { lastRequest: "last_request" },
      window: 60,
      max: 60,
      // Per address: this many tries, then a wait of that many seconds.
      customRules: { "/sign-in/email": { window: 300, max: 5 }, "/setup-admin": { window: 900, max: 5 }, "/reset-password": { window: 300, max: 10 } },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD,
      resetPasswordTokenExpiresIn: LINK_HOURS * 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => void issuedTokens.set(user.id, token),
      onPasswordReset: async ({ user }, request) => record("password_set", { actor: user, target: user, ip: ipOf(request?.headers) }),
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
        if (ctx.path !== "/sign-in/email" || !(ctx.context.returned instanceof APIError)) return;
        await record("login_failed", { target: { name: String(ctx.body?.email ?? "") }, ip: ipOf(ctx.headers) });
      }),
    },
    advanced: { cookiePrefix: "akrish", ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip", "x-forwarded-for"] } },
    plugins: [firstAdmin],
  });
}

let auth: ReturnType<typeof create> | undefined;

/** Nothing without a database and a secret: the login pages are then closed. */
export function getAuth() {
  if (!process.env.NETLIFY_DB_URL || (process.env.BETTER_AUTH_SECRET ?? "").length < 32) return undefined;
  return (auth ??= create());
}
