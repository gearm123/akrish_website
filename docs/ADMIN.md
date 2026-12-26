# Users, login and the admin panel

Login, sessions and attempt limits are [Better Auth](https://better-auth.com)
(`lib/admin/auth.ts`). Users are in the Netlify Database; the public site never reads them.

| Page | Who |
| --- | --- |
| `/login` | anyone |
| `/admin` and everything under it | admins |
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

## Products, categories and pictures
- Screens: `/admin/products` and `/admin/catalog` (categories, brands, models).
- Each save goes through `lib/admin/changes.ts`: one transaction, a check that the site can still be
  built, a log entry with the rows as they were, then publishing. The last change of each item can be
  undone, from its screen or the activity log.
- A photo of up to 20MB can be chosen. Netlify takes 6MB a request, so the browser first shrinks a
  large one (`components/panel/upload.ts`).
- Uploads become WebP, 2000px and about 150 KB at most (`lib/admin/picture.ts`), stored in the Netlify
  Blobs store `site-media` (`.content/media/` off Netlify) and served from `/media/`. Replaced and
  deleted files are kept, so that undo works.
- A new product gets a catalog number from 10000 up, and its address from the English name.
- An admin who is logged in sees "עריכה" buttons on the public site (`components/EditLink.tsx`), shown
  by a marker cookie in the browser; pages are the same for everyone.

## The other screens
`/admin/home` (the home page), `/admin/pages` (guides, questions, custom design, order terms, the texts
of the vehicle pages, and every other wording, by search) and `/admin/settings` (contact details, social
links, announcement, menu order, Google's text).

- A screen is fields and lists defined in `lib/admin/screens/`; one editor and one save action serve all,
  through `changes.ts` as above. Only what a screen shows can be written by it.
- Formatted text is bold, lists and links, stored as markup (`lib/rich.ts`), never as HTML.
- A new phone or address on the settings screen also replaces the old one inside texts.
- The top of the home page takes a picture, or an MP4/WebM up to 3.8MB.
- Not editable here: photo credits, the pictures with text used when a page is shared
  (`npm run og-images`), the photos on the guide cards, the word "Israel" in the English address, and
  the chat bot's answers.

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
