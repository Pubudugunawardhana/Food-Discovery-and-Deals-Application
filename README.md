# 🦒 Offer Giraffe: Sri Lanka food deals in one place

A deals website that collects current food offers from **KFC, Pizza Hut and Domino's Sri Lanka**, plus **HNB and Commercial Bank** restaurant card offers, so visitors don't have to check each site. A scraper checks the official websites **every 30 minutes**: new offers appear automatically, and offers that disappear are retired. Every deal links back to the official site to order.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Framer Motion · Supabase (Postgres, Auth) · Playwright + cheerio scraper · GitHub Actions

## Quick start

```bash
npm install
npm run dev            # http://localhost:3000
```

Without any configuration, the site runs on `src/data/snapshot.json`, which holds real offers collected by the scraper. To refresh it from the live sites:

```bash
npm run scrape:snapshot   # needs Google Chrome installed (used for Pizza Hut and Domino's)
```

## How offers are collected

| Source | What we read | How |
|---|---|---|
| KFC | `kfc.lk/menu/promotions` | Server-rendered HTML → cheerio |
| Pizza Hut | `pizzahut.lk` home promotions | Real Chrome loads the site; we read its own `/api/home/promo` response |
| Domino's | `pizzaonline.dominoslk.com/offers` | Real Chrome; we read the site's `aggregateOffers` response (coupon codes and T&Cs) |
| HNB | Card promotions | Public JSON API, filtered to restaurants and dining (no supermarkets or instalment plans) |
| Commercial Bank | `combank.lk/rewards-promotions` | Server-rendered HTML, `Food & Restaurants` section |

Rules the scraper follows (`scraper/run.ts`):
- It checks `robots.txt` and identifies itself as `OfferGiraffeBot`. It runs sources one by one, with timeouts and a single retry.
- **0 offers from a source counts as a failure.** That source's existing offers are kept, and the GitHub run turns red, which emails you.
- An offer is only marked expired after it is **missing for 2 runs in a row**. If it comes back, it is revived.
- Editor changes (Sinhala title, hidden, pinned) are never overwritten by the scraper.
- Bank offers at our brands (e.g. *HNB: 50% off @ Pizza Hut*) also show up on that brand's page.

```bash
npm run scrape:test              # parser tests against saved pages in scraper/fixtures
npm run scrape -- --dry-run      # fetch live sites, print what was found, write nothing
npm run scrape -- --only kfc,hnb # just some sources
npm run scrape                   # live sites → Supabase
```

**When a site changes its layout:** the run fails, and the admin shows the error. Save a fresh copy of the page into `scraper/fixtures/`, adjust that adapter in `scraper/adapters/`, then run `npm run scrape:test`.

## Going live

### Option A: no database (simplest)
1. Push to GitHub, then import the repo on **Vercel**.
2. Merge into `main`. GitHub only runs scheduled workflows on the default branch.
3. The **Collect offers** workflow (`.github/workflows/scrape.yml`) runs every 30 minutes. When deals change, it commits `src/data/snapshot.json`, and Vercel redeploys.

### Option B: Supabase (admin dashboard, instant updates)
1. In the Supabase SQL editor, run `supabase/schema.sql` and then `supabase/migrations/002_scraped_offers.sql`.
2. Copy `.env.example` to `.env.local` and set the `NEXT_PUBLIC_SUPABASE_*` values and `REVALIDATE_SECRET`. Set the same values in Vercel.
3. In GitHub, go to **Settings → Secrets and variables → Actions**:
   - Add the secrets `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `REVALIDATE_SECRET`.
   - Add the variable `SITE_URL`, e.g. `https://your-site.vercel.app`.
4. Create your user in Supabase Auth, then make it an admin:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
5. In **Actions → Collect offers → Run workflow**, run it once by hand.

The admin dashboard is at **`/admin`**. It shows the health of each source, plus the offers list with hide, pin to top and add-Sinhala-title controls.

## Website

- **`/`**: hero with live-deal count and "updated X min ago", rotating hot deals, brand and bank tiles, search, quick filters (1+1, % off, buckets, card offers, brand, bank), sort, and price filter.
- **`/brand/kfc` · `/brand/pizza-hut` · `/brand/dominos`** and **`/bank-offers`** (one page for all bank card offers, with HNB / ComBank filter tabs; old `/bank/{slug}` links redirect there)
- **`/deal/[id]`**: big image, price, promo code with copy, which cards it works with, expiry, T&Cs, **"Get this deal on KFC.lk"**, WhatsApp share (with a preview image).
- **`/saved`**: deals saved with the heart button (stored in the browser).
- The EN / සිං language toggle is in the header.

Images come from the official sites. For known hosts they are fetched once by our server through the Next.js image optimizer, then cached and served as WebP. Some brand CDNs block browsers directly, so this keeps images working. If an image still fails, the card shows a designed placeholder.

## Project layout

```
scraper/adapters/       one file per source (kfc, pizzahut, dominos, hnb, combank)
scraper/lib/            parsing helpers, robots.txt + HTTP, shared Chrome
scraper/run.ts          runs adapters → Supabase or snapshot
scraper/fixtures/       saved real pages for offline tests
supabase/               schema.sql + migrations/002_scraped_offers.sql
src/app/(site)/         public pages
src/app/admin/          dashboard + login (guarded by src/middleware.ts)
src/app/api/revalidate  called by the scraper after each run
src/components/         Hero, BrandTiles, DealExplorer, DealCard, DealVisual…
src/data/snapshot.json  offers for no-database mode
```

## Fair use

The site works as a directory: it shows each offer's title, price and image, and sends visitors to the official site to order. It respects `robots.txt` and checks each site only once every 30 minutes. If a brand or bank asks you to stop, disable that source in the `sources` table, or remove it from `scraper/adapters/index.ts`.
