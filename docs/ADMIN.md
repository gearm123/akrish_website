# Users, login and the admin panel

Login, sessions and attempt limits are [Better Auth](https://better-auth.com)
(`lib/admin/auth.ts`). Users are in the Netlify Database; the public site never reads them.

| Page | Who |
| --- | --- |
| `/login` | anyone |
| `/admin`, `/admin/users`, `/admin/activity` | admins |
| `/supplier` | suppliers |

## The two ready users
`admin` (admin) and `supplier` (supplier). Their passwords are the settings `ADMIN_PASSWORD` and
`SUPPLIER_PASSWORD`, and each user is made at the first log-in attempt. After that the database
counts: changing a setting does nothing, and a removed user stays removed.

## On your computer
1. `.env.local` needs `NETLIFY_DB_URL`, `BETTER_AUTH_SECRET` and the two passwords (`.env.example`).
2. Run `start_local.bat`, or `npm run db` and `npm run dev` in two windows. A new migration needs
   `npm run db` restarted.
3. Open http://localhost:3000/login.

Users added and passwords changed here stay on this computer.

## On Netlify
Before the deploy, set `BETTER_AUTH_SECRET` (32 characters or more), `ADMIN_PASSWORD` and
`SUPPLIER_PASSWORD` for functions, with the same passwords as here. Without the secret nobody can
log in.

## Rules
- No sign-up. An admin adds a user with a username and a password, and can change any password.
- Blocking a user, or a new password, ends all their sessions. A session lasts 14 days.
- There is always an active admin: the last one cannot be blocked, removed or made
  a supplier.
- Attempts from one address: 5 log-ins in 5 minutes.
- Every private page and every action checks the role on the server (`lib/admin/session.ts`).
  A new page or action must call `requireRole` itself.

## Tests
`npm test` runs them on the local database, which gives all connections one session: what two
requests do at the same moment is skipped there. To run it too, set `TEST_DATABASE_URL` to an
empty Postgres.

`users`, `accounts` (password hashes), `sessions`, `verifications`, `rate_limits` and `activity_log`
come from migrations `0003` and `0004`; `ready_users` records which ready users were made.
