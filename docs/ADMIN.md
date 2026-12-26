# Users, login and the admin panel

Login, sessions, password links and attempt limits are [Better Auth](https://better-auth.com)
(`lib/admin/auth.ts`). Users are in the Netlify Database; the public site never reads them.

| Page | Who |
| --- | --- |
| `/login` | anyone |
| `/set-password?token=…` | the holder of a one-time link |
| `/admin`, `/admin/users`, `/admin/activity` | admins |
| `/supplier` | suppliers |
| `/admin/setup` | only while there is no admin, with `ADMIN_SETUP_CODE` |

## On your computer
1. `.env.local` needs `NETLIFY_DB_URL`, `BETTER_AUTH_SECRET` and `ADMIN_SETUP_CODE` (`.env.example`).
2. `npm run db` and leave it running.
3. In a second window, `npm run dev`.
4. Open http://localhost:3000/admin/setup and type the code from `.env.local`.

Users made here stay on this computer.

## On Netlify
Set `BETTER_AUTH_SECRET` (32 characters or more) and `ADMIN_SETUP_CODE` (16 or more), for
functions, before or right after the deploy. Without the secret nobody can log in. Once the first
admin exists the setup page is gone, and the code can be deleted.

## Rules
- No sign-up. An admin adds a user and copies a link: 48 hours, one use, the newest one only.
- Blocking a user, or a new password, ends all their sessions. A session lasts 14 days.
- There is always an active admin with a password: the last one cannot be blocked, removed or made
  a supplier.
- Attempts from one address: 5 log-ins in 5 minutes, 5 setups in 15.
- Every private page and every action checks the role on the server (`lib/admin/session.ts`).
  A new page or action must call `requireRole` itself.

## Tests
`npm test` runs them on the local database, which gives all connections one session: what two
requests do at the same moment is skipped there. To run it too, set `TEST_DATABASE_URL` to an
empty Postgres.

`users`, `accounts` (password hashes), `sessions`, `one_time_links`, `rate_limits` and
`activity_log` come from `netlify/database/migrations/0003_create_admin_tables.sql`.
