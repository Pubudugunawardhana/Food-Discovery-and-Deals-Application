# 🦒 Offer Giraffe — Food Discovery & Deals (Sri Lanka)

A TikTok/Instagram-style discovery feed for **daily food deals, restaurant promotions and bank card discounts** in Sri Lanka, with bilingual **English / සිංහල** UI.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Framer Motion · Lucide · Supabase (Postgres, Auth, Storage)

## Features

| | |
|---|---|
| **Date-grouped grid feed** | 3-column profile grid (4–5 columns on desktop) of daily collections, each with an auto-generated mascot date cover, weekday in EN + සිංහල, deal count and view count. |
| **Full-screen offer carousel** | TikTok photo-mode viewer: swipe ←/→ between flyers, swipe ↓ to close, progress bars, keyboard (←/→/Esc), desktop arrows, deep links (`/?c=2026-11-08&o=<offerId>`), browser Back closes the viewer. |
| **Search & filters** | Search box with aliases (`1+1`, `combank`, `amex`, Sinhala text), quick pills, and a filter sheet for brand, deal type (BOGO, bucket, combo…), price range and payment partner (HNB, ComBank, Sampath…). |
| **Engagement rail** | Like, Save/Bookmark, Comments sheet, Share (WhatsApp, TikTok, copy link, native share). Saved offers get their own tab. |
| **Admin CMS** (`/admin`) | Create a daily collection, drag-and-drop several flyers, tag brand/banks/card type, set prices/expiry/promo codes, reorder, and auto-generate the cover (`/api/cover` SVG). |
| **Language toggle** | EN · සිං · EN+සිං, persisted per visitor. |

## Quick start

```bash
npm install
npm run dev     # http://localhost:3000
```

Without Supabase env vars the app runs in **demo mode** on realistic mock data (`src/lib/mockData.ts`), e.g. the **KFC BOGO Hot & Crispy Bucket — Rs. 5,390** tagged with HNB and Commercial Bank. Likes, saves and comments persist in `localStorage`, and `/admin` is open and prints the payload it would write instead of publishing.

## Connect Supabase

1. Create a project, then run **`supabase/schema.sql`** in the SQL editor. It creates the tables, triggers, RLS policies and the `flyers` storage bucket, and seeds brands and banks.
2. Copy `.env.example` → `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Sign up a user (Supabase Auth → Users), then promote that user:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
4. Sign in at `/admin/login` and publish your first day.

### Database schema (`supabase/schema.sql`)

| Table | Purpose |
|---|---|
| `brands` | Restaurants (KFC, Pizza Hut…): EN/SI names, category, colour, logo |
| `banks` | Payment partners (HNB, Commercial Bank…): EN/SI names, short name, colour |
| `daily_collections` | One grid post per date: titles, cover image/theme, view count, published flag |
| `offers` | Individual flyers: deal type, prices (LKR), discount, promo code, flyer URL, validity, counters |
| `offer_banks` | Offer ↔ bank many-to-many, with card type (credit/debit) and % |
| `user_bookmarks`, `offer_likes`, `offer_comments` | Engagement; triggers keep the counters on `offers` up to date |
| `profiles` | Role (`user` / `editor` / `admin`) for CMS access |

Also included: the `feed_collections` view (one query returns the whole feed as nested JSON), the `increment_collection_views` and `increment_offer_shares` RPCs, and trigram search over offer text.

## Project layout

```
supabase/schema.sql           Postgres schema, RLS, storage, seeds
src/app/page.tsx              Home feed (server: fetches Supabase or mock)
src/app/admin/                CMS + login (guarded by src/middleware.ts)
src/app/api/cover/route.ts    Auto-generated date cover (SVG)
src/components/               Feed, CollectionGrid, OfferCarousel, OfferFlyer,
                              SearchFilterBar, EngagementBar, Share/Comments sheets
src/lib/                      types, mock data, filters, i18n, Supabase clients, publish
```

## Branding

Set `NEXT_PUBLIC_BRAND_NAME` and `NEXT_PUBLIC_BRAND_HANDLE` to rename the app. The mascot is an original SVG in `src/components/Mascot.tsx`. Brand and bank names in the mock data are descriptive only; no third-party logos are bundled.
