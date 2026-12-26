# AKRISH

Bilingual storefront for vehicle graphic kits: Hebrew (RTL, no URL prefix) and English (`/en`).
Next.js (App Router), React, Tailwind CSS. Deployed on Netlify.

- Setup: `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`.
  On Windows, double-click `start_local.bat` to start the local database and dev server and open the site.
- Checks: `npm run lint`, `npm test`, `npm run build`. `npm test` also opens the main pages in Chrome or Edge and fails if one is wider than the screen; it uses the running dev server, or starts one.
- Builds fail without `NEXT_PUBLIC_SITE_URL` (canonicals and sitemap use it). Set it on Netlify too.
- `NEXT_PUBLIC_SITE_LIVE=true` allows indexing; keep it `false` until launch. While it is `false`, search engines are turned away in ways the chat bot does not read: `noindex` for bingbot and yandex by name, and for Google `unavailable_after` with a past date, so the chat bot can still read the pages.
- Pictures: show them with `components/VersionedImage` (or `lib/asset` for a plain `<img>`), which adds the file's content hash as `?v=`. A replaced file gets a new address at the next build; a running `npm run dev` needs a restart.
- Content database, publishing and caching: `docs/DATABASE.md`. Once it is filled, editing `data/` no longer changes the site.
- Catalog: seed files in `data/`, read only through `lib/catalog.ts`. Kits marked `isSample` have made-up pictures.
- Products: put the CRM export at `media-source/catalog/akrish-products.json` and run `npm run import-products`; it writes `data/products.json`
  without original names, descriptions, hold reasons or held products. A new vehicle name needs a line in `data/product-models.ts`.
- Models: `data/vehicles.ts`. A model's years come only from its sets and factory-match sets (`yearFrom`/`yearTo`), and only when all of them have years. Sets sold with and without doors are paired in `data/doors.json`. A model with no product and no text of its own is noindex and out of the sitemap; models without kits are out of the menu.
- Product addresses: `/kits/<name>-<catalog number>`. `data/kit-slugs.json` pins the published ones and `next.config.ts` redirects the old `/kits/<code>` to them.
- Page text of brand pages, the other category pages and the top models: `data/page-text.ts`. Prices and years in it are placeholders filled from the catalog.
- Demo kit pictures (SAMPLE-001 and -002) are drawn offline by `python scripts/demo-kits/render.py`.
- Real kits: put finished pictures in `media-source/kits/<model>/<designCode>_<colour>_<full|partial>.jpg` (one design code is
  one kit), or flat artwork in `media-source/kits/<model>/<color>/<designCode>.jpg` and `media-source/installed/<model>/`,
  run `npm run import-kits` to see what would happen, then `npm run import-kits -- --write`. Commit `data/imported-kits.json`
  and `public/images/`. New kits get style `regular` and no price; edit the style in the JSON file.
  An installed photo with a design code in its name shows on that design only, others on every kit of the model.
- Listing filters (brand, model, year, colour, style), sort and page live in the URL (`lib/listing.ts`), 24 kits per page.
- Home page media: put files in `media-source/home/` and run `npm run home-media` (names are listed at the top of
  `scripts/home-media.mjs`; hero videos need ffmpeg). A video's crop, loop point
  and mirroring are in `CLIPS` in that script. Commit `data/home-media.json`, `public/images/home/` and `public/videos/`.
  A missing photo never hides a section: a placeholder shows until the site is live, then a plain block.
- Temporary photos until then: set `PEXELS_API_KEY` in `.env.local`, run `npm run temp-images -- search`, choose
  from the contact sheets in `media-source/pexels/` into `data/temp-picks.json`, then `npm run temp-images -- save`.
  Photos in `media-source/home/` take their place. The live build fails while a temporary one is in use.
- Videos and social links: `data/site-media.ts`, empty entries are hidden once the site is live.
- Home page vehicle tiles: `data/home-tiles.ts` (four tiles; other categories are listed in a line under them).
- Search wording: `data/seo-content.ts`; `npm run seo-check` (with the site running) lists repeats and wrong lengths, `npm run og-images` redraws the sharing cards.
- Text: `dictionaries/he.ts` and `en.ts`. Hebrew is required; missing English makes that page noindex.
- Shipping: `lib/shipping/` (UPS, server only, off unless `UPS_ENABLED=true`). No page uses it yet. No admin yet.
- `AGENTS.md`: read the bundled Next.js docs before changing code.

## Admin and supplier pages

`/login`, `/admin` and `/supplier` (users `admin` and `supplier`): see [docs/ADMIN.md](docs/ADMIN.md).
