/** Logging in and what each role may do, against a real local Postgres with the migrations. */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NetlifyDB } from "@netlify/database-dev";
import { getMigrations } from "better-auth/db/migration";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/** The request a page or an action sees. */
const request = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => request.headers }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {} }));

import { addUser, changeBlock, changeRole, deleteUser, makeLink } from "@/app/(panel)/admin/(shell)/users/actions";
import AdminLayout from "@/app/(panel)/admin/(shell)/layout";
import ActivityPage from "@/app/(panel)/admin/(shell)/activity/page";
import AdminHome from "@/app/(panel)/admin/(shell)/page";
import UsersPage from "@/app/(panel)/admin/(shell)/users/page";
import SupplierPage from "@/app/(panel)/supplier/page";
import { POST } from "@/app/api/auth/[...all]/route";
import { tableNames } from "@/lib/content/tables";
import { activity } from "./activity";
import { getAuth } from "./auth";
import { adminPool } from "./db";
import { viewer } from "./session";
import { createLink, createUser, linkOwner, listUsers, removeUser, setBlocked, setRole } from "./users";

const SITE = "http://localhost:3000";
const CODE = "setup-code-for-tests-only";
const PASSWORD = "correct horse battery";
/**
 * The local database gives every connection the same session, so locks do nothing in it. What two
 * requests do at the same moment is tested only against a real Postgres: an empty one in
 * TEST_DATABASE_URL.
 */
const REAL = process.env.TEST_DATABASE_URL;
let db: NetlifyDB;
let directory: string;
let ip = 0;

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), "akrish-db-"));
  if (REAL) {
    process.env.NETLIFY_DB_URL = REAL;
    for (const file of readdirSync("netlify/database/migrations").sort()) await adminPool().query(readFileSync(join("netlify/database/migrations", file), "utf8"));
  } else {
    db = new NetlifyDB({ directory, logger: () => {} });
    process.env.NETLIFY_DB_URL = await db.start();
    await db.applyMigrations("netlify/database/migrations");
  }
  Object.assign(process.env, { BETTER_AUTH_SECRET: "a-secret-for-tests-only-0123456789abcdef", ADMIN_SETUP_CODE: CODE, BETTER_AUTH_URL: SITE });
  // Refused log-ins are expected here.
  vi.spyOn(console, "error").mockImplementation(() => {});
}, 120_000);

afterAll(async () => {
  await adminPool().end();
  await db?.stop();
  rmSync(directory, { recursive: true, force: true });
});

/** Each call from its own address, unless one is given, so that the attempt limit stays out of the way. */
async function call(path: string, body: unknown, { cookie = "", from = `10.0.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}` } = {}) {
  const response = await POST(
    new Request(`${SITE}/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json", origin: SITE, "x-nf-client-connection-ip": from, cookie }, body: JSON.stringify(body) }),
    { params: Promise.resolve({ all: path.split("/") }) },
  );
  const data = await response.json().catch(() => null);
  const setCookie = response.headers.getSetCookie();
  return { status: response.status, code: data?.code as string | undefined, setCookie, cookie: setCookie.map((c) => c.split(";")[0]).join("; ") };
}

const logIn = (email: string, password = PASSWORD) => call("sign-in/email", { email, password });
const as = (cookie: string) => (request.headers = new Headers({ cookie, host: "localhost:3000" }));
const form = (values: Record<string, string>) => Object.entries(values).reduce((data, [k, v]) => (data.set(k, v), data), new FormData());
const tokenOf = (path: string) => new URL(path, SITE).searchParams.get("token")!;
const idOf = async (email: string) => (await listUsers()).find((u) => u.email === email)!.id;
/** Where a page or action sends whoever asks, if it does. */
const sentTo = (promise: Promise<unknown>) => promise.then(() => undefined, (error) => String(error.digest).split(";")[2]);

let boss: { id: string; name: string };
let bossCookie = "";

async function supplier(email: string, name = "Supplier") {
  const id = await createUser(boss, { name, email, role: "supplier" });
  const { path } = await createLink(boss, id);
  expect((await call("reset-password", { token: tokenOf(path), newPassword: PASSWORD })).status).toBe(200);
  return { id, cookie: (await logIn(email)).cookie };
}

describe("the tables", () => {
  it("are what the login library expects", async () => {
    const { toBeCreated, toBeAdded } = await getMigrations(getAuth()!.options);
    expect([toBeCreated.map((t) => t.table), toBeAdded.map((t) => [t.table, Object.keys(t.fields)])]).toEqual([[], []]);
  });

  it("are not part of the published content", () => {
    for (const table of ["users", "sessions", "accounts", "one_time_links", "rate_limits", "activity_log"]) expect(tableNames as string[]).not.toContain(table);
  });
});

describe("the first admin", () => {
  const admin = { name: "Boss", email: "Boss@example.com", password: PASSWORD };

  it("needs the setup code", async () => {
    expect((await call("setup-admin", { ...admin, code: "a wrong code of some length" })).code).toBe("WRONG_CODE");
    expect((await call("setup-admin", { ...admin, code: CODE, password: "short" })).code).toBe("PASSWORD_TOO_SHORT");
    process.env.ADMIN_SETUP_CODE = "";
    expect((await call("setup-admin", { ...admin, code: "" })).status).toBe(404);
    process.env.ADMIN_SETUP_CODE = CODE;
    expect(await listUsers()).toEqual([]);
  });

  it("is made once", async () => {
    const ask = (email: string) => call("setup-admin", { ...admin, email, code: CODE });
    const both = REAL ? await Promise.all([ask(admin.email), ask("second@example.com")]) : [await ask(admin.email), await ask("second@example.com")];
    expect(both.map((r) => r.status).sort()).toEqual([200, 404]);
    expect((await listUsers()).map((u) => u.role)).toEqual(["admin"]);
    expect((await call("setup-admin", { ...admin, email: "third@example.com", code: CODE })).status).toBe(404);
  });
});

describe("logging in", () => {
  it("gives an HttpOnly cookie, and the session is in the database", async () => {
    const [{ email, id, name }] = await listUsers();
    const done = await logIn(email);
    expect(done.status).toBe(200);
    expect(done.setCookie.join()).toMatch(/HttpOnly/i);
    expect(done.setCookie.join()).toMatch(/SameSite=Lax/i);
    boss = { id, name };
    bossCookie = done.cookie;
    expect((await adminPool().query("SELECT 1 FROM sessions WHERE user_id = $1", [id])).rowCount).toBe(1);
    expect((await listUsers())[0].lastLoginAt).toBeInstanceOf(Date);
  });

  it("refuses a wrong password and an unknown address alike", async () => {
    const [{ email }] = await listUsers();
    const wrong = await logIn(email, "not the password");
    const unknown = await logIn("nobody@example.com");
    expect([wrong.status, wrong.code, wrong.cookie]).toEqual([401, unknown.code, ""]);
    expect((await activity(5)).map((e) => e.action)).toContain("login_failed");
  });

  it("stops after five tries from one address", async () => {
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await call("sign-in/email", { email: "nobody@example.com", password: "guess guess" }, { from: "203.0.113.9" })).status);
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429, 429]);
  });

  it("has no sign-up and no other door into the library", async () => {
    for (const path of ["sign-up/email", "request-password-reset", "update-user", "change-password", "change-email", "delete-user"]) {
      expect((await call(path, { email: "x@example.com", password: PASSWORD, name: "x" }, { cookie: bossCookie })).status, path).toBe(404);
    }
    await expect(getAuth()!.api.signUpEmail({ body: { email: "x@example.com", password: PASSWORD, name: "x" } })).rejects.toThrow();
  });

  it("ends with log out, on the server too", async () => {
    const { cookie } = await logIn("boss@example.com");
    as(cookie);
    expect((await viewer())?.role).toBe("admin");
    expect((await call("sign-out", {}, { cookie })).status).toBe(200);
    // The same cookie, kept by someone, is worth nothing now.
    expect(await getAuth()!.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
    expect((await activity(1))[0].action).toBe("logout");
  });
});

describe("one-time links", () => {
  it("set a password once", async () => {
    const id = await createUser(boss, { name: "New", email: "new@example.com", role: "supplier" });
    const token = tokenOf((await createLink(boss, id)).path);
    const [{ expires_at, identifier }] = (await adminPool().query("SELECT expires_at, identifier FROM one_time_links WHERE value = $1", [id])).rows;
    expect((expires_at - Date.now()) / 3_600_000).toBeCloseTo(48, 1);
    expect(identifier).not.toContain(token);
    expect((await linkOwner(token))?.email).toBe("new@example.com");
    expect((await call("reset-password", { token, newPassword: PASSWORD })).status).toBe(200);
    expect(await linkOwner(token)).toBeUndefined();
    expect((await call("reset-password", { token, newPassword: "another password" })).code).toBe("INVALID_TOKEN");
    expect((await logIn("new@example.com")).status).toBe(200);
  });

  it("stop working after 48 hours", async () => {
    const token = tokenOf((await createLink(boss, await idOf("new@example.com"))).path);
    await adminPool().query("UPDATE one_time_links SET expires_at = now() - interval '1 minute'");
    expect(await linkOwner(token)).toBeUndefined();
    expect((await call("reset-password", { token, newPassword: "another password" })).code).toBe("INVALID_TOKEN");
    expect((await logIn("new@example.com")).status).toBe(200);
  });

  it("are replaced by a newer one", async () => {
    const id = await idOf("new@example.com");
    const first = tokenOf((await createLink(boss, id)).path);
    await createLink(boss, id);
    expect(await linkOwner(first)).toBeUndefined();
  });

  it("sign the user out everywhere when used", async () => {
    const { cookie } = await logIn("new@example.com");
    const token = tokenOf((await createLink(boss, await idOf("new@example.com"))).path);
    expect((await call("reset-password", { token, newPassword: "a changed password" })).status).toBe(200);
    as(cookie);
    expect(await viewer()).toBeUndefined();
    expect((await logIn("new@example.com")).status).toBe(401);
    expect((await logIn("new@example.com", "a changed password")).status).toBe(200);
  });
});

describe("a blocked user", () => {
  it("is signed out, cannot log in, and loses open links", async () => {
    const { id, cookie } = await supplier("blocked@example.com");
    const token = tokenOf((await createLink(boss, id)).path);
    await setBlocked(boss, id, true);
    as(cookie);
    expect(await viewer()).toBeUndefined();
    expect(await sentTo(SupplierPage())).toBe("/login");
    const tried = await logIn("blocked@example.com");
    expect([tried.status, tried.code, tried.cookie]).toEqual([403, "USER_BLOCKED", ""]);
    expect((await call("reset-password", { token, newPassword: PASSWORD })).code).toBe("INVALID_TOKEN");
    await expect(createLink(boss, id)).rejects.toThrow("blocked");
    await setBlocked(boss, id, false);
    expect((await logIn("blocked@example.com")).status).toBe(200);
  });
});

describe("roles", () => {
  const pages = [
    () => AdminLayout({ children: null, params: Promise.resolve({}) }),
    () => AdminHome(),
    () => UsersPage(),
    () => ActivityPage({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }),
  ];

  it("keep a supplier out of every admin page", async () => {
    const { cookie } = await supplier("outside@example.com");
    as(cookie);
    for (const page of pages) expect(await sentTo(page())).toBe("/supplier");
    expect(await sentTo(SupplierPage())).toBeUndefined();
  });

  it("keep a supplier, and someone logged out, from every admin action", async () => {
    const { id, cookie } = await supplier("actor@example.com");
    const before = await listUsers();
    const lines = (await activity(100)).length;
    for (const [who, to] of [[cookie, "/supplier"], ["", "/login"], ["akrish.session_token=made.up", "/login"]]) {
      as(who);
      const tries = [
        () => addUser({}, form({ name: "Intruder", email: "intruder@example.com", role: "admin" })),
        () => makeLink({}, form({ id: boss.id })),
        () => changeBlock({}, form({ id: boss.id, block: "true" })),
        () => changeRole({}, form({ id, role: "admin" })),
        () => deleteUser({}, form({ id: boss.id })),
      ];
      for (const attempt of tries) expect(await sentTo(attempt())).toBe(to);
    }
    expect(await listUsers()).toEqual(before);
    expect((await activity(100)).length).toBe(lines);
  });

  it("send someone logged out to log in", async () => {
    as("");
    for (const page of [...pages, () => SupplierPage()]) expect(await sentTo(page())).toBe("/login");
  });

  it("let an admin act, and keep an admin off the supplier page", async () => {
    as(bossCookie);
    expect(await sentTo(SupplierPage())).toBe("/admin");
    const added = await addUser({}, form({ name: "Added", email: "added@example.com", role: "supplier" }));
    expect(added.link?.url).toMatch(/^http:\/\/localhost:3000\/set-password\?token=.+/);
    expect((await addUser({}, form({ name: "Added", email: "ADDED@example.com", role: "supplier" }))).error).toBeTruthy();
    expect((await deleteUser({}, form({ id: await idOf("added@example.com") }))).done).toBeTruthy();
  });

  it("apply a changed role at once", async () => {
    const { id, cookie } = await supplier("promoted@example.com");
    await setRole(boss, id, "admin");
    as(cookie);
    expect((await viewer())?.role).toBe("admin");
    await setRole(boss, id, "supplier");
    expect(await sentTo(AdminHome())).toBe("/supplier");
  });
});

describe("the last active admin", () => {
  const stillThere = async () => expect((await listUsers()).find((u) => u.id === boss.id)).toMatchObject({ role: "admin", status: "active" });

  it("cannot be blocked, removed or made a supplier", async () => {
    await expect(setBlocked(boss, boss.id, true)).rejects.toThrow("last-admin");
    await expect(removeUser(boss, boss.id)).rejects.toThrow("last-admin");
    await expect(setRole(boss, boss.id, "supplier")).rejects.toThrow("last-admin");
    as(bossCookie);
    expect((await changeBlock({}, form({ id: boss.id, block: "true" }))).error).toBeTruthy();
    await stillThere();
    expect((await viewer())?.role).toBe("admin");
  });

  it("is not replaced by one who has no password or is blocked", async () => {
    const id = await createUser(boss, { name: "Second", email: "admin2@example.com", role: "admin" });
    await expect(setBlocked(boss, boss.id, true)).rejects.toThrow("last-admin");
    const token = tokenOf((await createLink(boss, id)).path);
    await call("reset-password", { token, newPassword: PASSWORD });
    await setBlocked(boss, id, true);
    await expect(removeUser(boss, boss.id)).rejects.toThrow("last-admin");
    await setBlocked(boss, id, false);
  });

  it.runIf(REAL)("stays when two admins remove each other at the same moment", async () => {
    const id = await idOf("admin2@example.com");
    const both = await Promise.allSettled([setRole(boss, id, "supplier"), setRole({ id, name: "Second" }, boss.id, "supplier")]);
    expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await listUsers()).filter((u) => u.role === "admin" && u.hasPassword).length).toBe(1);
  });
});
