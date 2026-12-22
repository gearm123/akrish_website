# AKRISH

Bilingual storefront for vehicle graphic kits: Hebrew (RTL, no URL prefix) and English (`/en`).
Next.js (App Router), React, Tailwind CSS. Deployed on Netlify.

- Setup: `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`.
- Checks: `npm run lint`, `npm test`, `npm run build`.
- Builds fail without `NEXT_PUBLIC_SITE_URL` (canonicals and sitemap use it). Set it on Netlify too.
- `NEXT_PUBLIC_SITE_LIVE=true` allows indexing; keep it `false` until launch.
- Catalog: seed files in `data/`, read only through `lib/catalog.ts`. Prices and images are placeholders.
- Listing filters, sort and page live in the URL (`lib/listing.ts`), 24 kits per page.
- Videos and social links: `data/site-media.ts`, empty entries are hidden once the site is live.
- Text: `dictionaries/he.ts` and `en.ts`. Hebrew is required; missing English makes that page noindex.
- Shipping: `lib/shipping/` (UPS, server only, off unless `UPS_ENABLED=true`). No page uses it yet. No database, cart or admin yet.
- `AGENTS.md`: read the bundled Next.js docs before changing code.
