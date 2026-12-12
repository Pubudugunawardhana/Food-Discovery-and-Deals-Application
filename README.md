<div align="center">

# 🦒 Offer Giraffe

**Every food deal in Sri Lanka, in one place.**

Restaurant offers, supermarket promotions and bank card discounts, collected automatically from the official websites every hour.

📱 **Android app:** [offer-giraffe-app](https://github.com/Pubudugunawardhana/offer-giraffe-app) (source code) · [Download the APK](https://github.com/Pubudugunawardhana/offer-giraffe-releases/releases/latest)

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Playwright](https://img.shields.io/badge/Scraper-Playwright%20%2B%20cheerio-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev)
[![Collect offers](https://img.shields.io/badge/GitHub%20Actions-every%2030%20min-2088FF?logo=githubactions&logoColor=white)](.github/workflows/scrape.yml)

[Features](#-features) · [Sources](#-where-the-offers-come-from) · [Quick start](#-quick-start) · [Deploy](#-going-live) · [Admin](#-admin-panel) · [Project layout](#-project-layout)

</div>

---

## ✨ Features

| | |
|---|---|
| 🍗 **Restaurants** | KFC, Pizza Hut and Domino's deals, with the most popular offers per restaurant on the home page |
| 🛒 **Supermarkets** | Every promoted item at Keells, Cargills Food City, Lanka Sathosa and Glomark, by category, with % / Rs. off and biggest-discount sort |
| 💳 **Bank card offers** | Dining offers from **7 banks**, split into credit and debit, filterable by bank and by place (restaurants, cafés, bars, hotels…) |
| 🔄 **Always fresh** | Scraper runs every hour. New deals appear on their own, and deals gone for 2 runs are retired |
| 🪪 **My cards** | Tick the cards in your wallet; matching deals get a **✓ Your card** badge and their own filter |
| ❤️ **Saved deals** | Save with the heart; select many and remove them at once (with undo) |
| 👤 **Accounts** | Email sign-up, log in, forgot / reset password, profile (name, password, delete account) |
| 🛠️ **Admin panel** | Source health, hide / pin / add Sinhala titles, tabs for Restaurants · Supermarkets · Bank offers |
| 🌗 **Nice to use** | Light / dark theme, English / සිංහල, phone-first layout, WhatsApp sharing, back-to-top |
| 🔗 **Honest** | Every deal links back to the official site to order. Prices show the normal price struck through and the saving |

## 🗺️ How it works

```mermaid
flowchart LR
    A[Official websites<br/>restaurants · supermarkets · banks] -->|every hour<br/>GitHub Actions| B[Scraper<br/>Playwright + cheerio]
    B -->|upsert offers| C[(Supabase<br/>Postgres + RLS)]
    B -->|POST /api/revalidate| D[Next.js site<br/>on Vercel]
    C --> D
    D --> E[Visitors]
    F[Editors] -->|/admin| D
```

No database yet? The scraper can write to `src/data/snapshot.json` instead, and the site runs from that file.

## 🔎 Where the offers come from

<details open>
<summary><b>Restaurants and supermarkets</b></summary>

| Source | Page | How we read it |
|---|---|---|
| KFC | `kfc.lk/menu/promotions` | Server-rendered HTML → cheerio |
| Pizza Hut | `pizzahut.lk` | Real Chrome loads the site; we read its own `/api/home/promo` response |
| Domino's | `pizzaonline.dominoslk.com/offers` | Real Chrome; the site's `aggregateOffers` response (coupon codes, T&Cs) |
| Keells | `keellssuper.com/keells-promotions` | Real Chrome; the site's own promotions JSON (every promoted item) |
| Cargills Food City | `cargillsonline.com` | Real Chrome; the "Deals of the Month" JSON |
| Lanka Sathosa | `lankasathosa.org/prices` | Server-rendered HTML: *Promotions* and *Price Off* tabs. The site is http-only and slow, so pictures are copied into our Supabase Storage (`offer-images` bucket) |
| Glomark | `glomark.lk/deal-page` | Server-rendered *Best Deals* page (~14 MB, ~690 items). Aisles come from the item names |

Supermarkets change their promotions weekly, so they are checked **every 3 hours**, not every hour. KFC is checked **twice a day** (12:00 and 18:00 Sri Lanka time), because its new offers appear before noon.

</details>

<details open>
<summary><b>Bank card offers (dining)</b></summary>

| Bank | Page | How we read it |
|---|---|---|
| HNB | Card promotions | Public JSON API, filtered to restaurants and dining |
| Commercial Bank | `combank.lk/rewards-promotions` | HTML, *Food & Restaurants* section |
| BOC | `boc.lk/personal-banking/card-offers/dining` | HTML |
| People's Bank | `peoplesbank.lk/promotion-category/restaurants` | HTML, separate credit and debit lists |
| Seylan | `seylan.lk/promotions/cards/dining` | HTML, all pages |
| Nations Trust | `nationstrust.com/promotions` | HTML, *dining* tiles |
| NDB | `ndbbank.com/cards/card-offers/restaurants-pubs` | HTML |

**Not included:** Sampath (refuses non-browser requests) and DFCC (no readable offers feed). They will be added if they publish a readable offers page.

</details>

### Scraper rules

- Respects `robots.txt` and identifies itself as **`OfferGiraffeBot`**. Sources run one by one, with timeouts and a single retry.
- **0 offers from a source counts as a failure.** Existing offers are kept and the GitHub run turns red, which emails you.
- An offer is marked expired only after it is **missing for 2 runs in a row**. If it comes back, it is revived.
- Editor changes (Sinhala title, hidden, pinned) are never overwritten.
- Bank offers at our restaurants (e.g. *HNB: 50% off @ Pizza Hut*) also appear on that restaurant's page.

## 🚀 Quick start

**Needs:** Node.js 20+ and Google Chrome (for the Playwright sources).

```bash
git clone https://github.com/Pubudugunawardhana/Food-Discovery-and-Deals-Application.git
cd Food-Discovery-and-Deals-Application
npm install
npm run dev        # → http://localhost:3000
```

With no configuration, the site runs on `src/data/snapshot.json` (real offers from the last scrape). Accounts and the admin panel switch on once Supabase is configured.

### Environment variables

Copy `.env.example` to `.env.local` (git-ignored) and fill in what you need:

| Variable | Where | What it's for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | site | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | site | Public (anon / publishable) key. Older projects: `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `NEXT_PUBLIC_SITE_URL` | site | Public URL of the site |
| `NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN` | site | Optional. Domain for username login (`admin` → `admin@offergiraffe.lk`) |
| `REVALIDATE_SECRET` | site + scraper | Shared secret for `POST /api/revalidate` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | scraper only | Writes offers. **Never** expose to the browser or put in Vercel |
| `SITE_URL` | scraper only | Where to send the revalidate call |
| `DATABASE_URL` | your machine only | For `npm run db:migrate` |

> [!WARNING]
> The service-role key bypasses Row Level Security. Keep it only in GitHub Actions secrets (and your own `.env.local` if you scrape locally).

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run typecheck` | TypeScript check |
| `npm run test:unit` | Unit tests for filters, sorting, popularity and formatting |
| `npm run scrape:test` | Parser tests against saved pages in `scraper/fixtures/` |
| `npm run scrape -- --dry-run` | Fetch the live sites and print what was found; writes nothing |
| `npm run scrape -- --only kfc,hnb` | Run only some sources |
| `npm run scrape` | Live sites → Supabase |
| `npm run scrape:snapshot` | Live sites → `src/data/snapshot.json` |
| `npm run db:migrate` | Apply pending SQL migrations using `DATABASE_URL` |

## 🌐 Going live

<details>
<summary><b>Option A: no database (simplest)</b></summary>

1. Import the repo on **Vercel**.
2. Scheduled workflows only run on the default branch, so merge into it.
3. The **Collect offers** workflow ([`.github/workflows/scrape.yml`](.github/workflows/scrape.yml)) runs every hour. When deals change it commits `src/data/snapshot.json`, and Vercel redeploys.

</details>

<details open>
<summary><b>Option B: Supabase (accounts, admin, instant updates)</b></summary>

1. **Database:** in the Supabase SQL editor, run [`supabase/setup.sql`](supabase/setup.sql). It holds the whole schema plus migrations 002–009 and is safe to run again. Or run `npm run db:migrate`.
2. **Auth:** in Supabase → Authentication → URL configuration, set the Site URL and redirect URLs to your domain.
3. **Vercel:** add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` and `REVALIDATE_SECRET`.
4. **GitHub → Settings → Secrets and variables → Actions:**
   - Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATE_SECRET`
   - Variable: `SITE_URL` (e.g. `https://your-site.vercel.app`)
5. **Admin account:** create the user in Supabase Auth (tick *Auto Confirm*), then:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'admin@offergiraffe.lk');
   ```
6. **First run:** Actions → *Collect offers* → **Run workflow**.

</details>

## 🛠️ Admin panel

- **One login for everyone.** Editors sign in on the normal **`/login`** page. Opening `/admin` takes you there with an *Admin sign in* form, and you can type just your username (`admin`).
- Only accounts whose `profiles.role` is **editor** or **admin** get in. This is checked in `src/middleware.ts` and enforced again by Row Level Security on every write.
- The panel has source health (last run, errors), the offers list with tabs and source tiles, search, Live / Hidden / Expired, and hide, pin and Sinhala title controls.
- Editors also see an **Admin panel** link in the account menu.
- On `localhost` (`npm run dev` only) there is a read-only shortcut into the panel. It never exists in a production build.

## 🧭 Pages

| Route | What's there |
|---|---|
| `/` | Hero with live count and search, category tiles, one row per restaurant, supermarket strip, most popular bank offers |
| `/brand/[slug]` | A restaurant or supermarket: all its deals, filters, sort (`/brand/kfc`, `/brand/keells`, `/brand/sathosa`, `/brand/glomark`…) |
| `/bank-offers` | Every bank card offer: bank tiles, credit / debit, browse by place (`?bank=hnb&card=debit`) |
| `/deal/[id]` | Big image, price and saving, promo code, eligible cards, expiry, T&Cs, link to order, WhatsApp share |
| `/app` | Android app download: APK button (always the newest release from [offer-giraffe-releases](https://github.com/Pubudugunawardhana/offer-giraffe-releases)), QR code for desktop, install steps, screenshots. Android phones also see a small closable "Get the app" bar |
| `/my-cards` · `/saved` | Your cards and saved deals (needs an account when Supabase is on) |
| `/login` · `/reset-password` · `/profile` | Accounts |
| `/admin` | Editor dashboard |

## 📁 Project layout

```
scraper/
  adapters/          one file per source (kfc, pizzahut, dominos, keells, cargills, sathosa, glomark, hnb, combank, boc, …)
  lib/               parsing helpers, robots.txt + HTTP, shared Chrome
  fixtures/          saved real responses for offline parser tests
  run.ts             runs adapters → Supabase or snapshot
src/
  app/(site)/        public pages
  app/admin/         admin dashboard
  app/api/revalidate called by the scraper after each run
  components/        DealExplorer, DealCard, SiteHeader, SiteFooter, AccountMenu…
  lib/               catalog, filters + popularity, store (user state), Supabase clients
  middleware.ts      session refresh + /admin guard
  data/snapshot.json offers for no-database mode
supabase/            schema.sql, migrations/002–009, setup.sql (all in one)
tests/unit/          unit tests
docs/TEST_PLAN.md    full test plan
```

**When a site changes its layout:** the run fails and the admin panel shows the error. Save a fresh response into `scraper/fixtures/`, fix that adapter in `scraper/adapters/`, then run `npm run scrape:test`.

## 🤝 Fair use

Offer Giraffe works as a directory. It shows each offer's title, price and image, and sends visitors to the official site to order. It respects `robots.txt` and checks each site at most once an hour (supermarkets every 3 hours, KFC twice a day). If a brand or bank asks us to stop, disable that source in the `sources` table or remove it from `scraper/adapters/index.ts`.

<div align="center">
<sub>Made in Sri Lanka 🇱🇰 · Not affiliated with any brand or bank. Always confirm prices and terms on the official site.</sub>
</div>
