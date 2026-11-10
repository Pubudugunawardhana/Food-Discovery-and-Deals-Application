# Offer Giraffe — Test Plan

**Product:** Offer Giraffe, a Sri Lankan food & supermarket deals site (Next.js 15 App Router, Tailwind, Supabase auth + Postgres with RLS, Playwright/cheerio scraper on a GitHub Actions cron, hosted on Vercel).
**Scope:** public site, user accounts, admin dashboard, scraper, database, revalidation API.
**Out of scope:** payments (the site sells nothing), the official store/bank sites themselves.

### What is under test

| Area | Pieces |
|---|---|
| Public pages | `/` (hero, tiles, supermarket strip, feed), `/brand/[slug]` (KFC, Pizza Hut, Domino's, Keells, Cargills), `/bank-offers`, `/deal/[id]`, `/saved` |
| Account | `/login` (sign in / sign up / forgot), `/reset-password`, `/profile` (name, password, delete account), `/my-cards`, account panel (avatar menu), log-out confirm |
| Header | Restaurants ▾, Supermarkets ▾, Bank offers ▾ menus, language EN/සිං, dark mode |
| Filters | search, quick chips (1+1, % Off, Buckets, Credit/Debit, bank chips, Rs. off), category row (supermarkets), sort menu, filter sheet (price, card) |
| Admin | `/login?next=/admin` (same login as users), `/admin` (editor/admin role only) |
| Backend | Supabase tables + RLS, `live_offers` view, `delete_my_account()` RPC, `POST /api/revalidate`, `npm run db:migrate` |
| Scraper | 12 adapters (3 restaurants, 7 banks, 2 supermarkets), `scraper/run.ts` upsert / expiry / 6 h skip, GitHub cron |

### Test environments

| Env | URL | Data | Use |
|---|---|---|---|
| Local | `http://localhost:3000` | Live Supabase project | Developer + automated tests |
| Preview | Vercel preview URL per PR | Live Supabase project | Alpha testing, smoke tests |
| Production | Vercel production URL | Live Supabase project | Beta testing, post-deploy smoke |

> There is one Supabase project. Destructive tests (delete account, admin edits) must use throwaway users such as `qa-delete-01@example.com`, never real accounts or `testuser@gmail.com`.

---

## PART 1 — Testing levels

### 1. Unit testing

**Framework:** Node's built-in `node:test` + `node:assert`, run through `tsx`. The scraper already uses it, so nothing new to install. Use **Vitest + React Testing Library** later if you want component tests (DealCard, ConfirmDialog).

**Already in the repo**
- `npm run test:unit`: `tests/unit/lib.test.ts`, 16 tests for filters, sorting and formatting (all pass).
- `npm run scrape:test`: `scraper/tests/adapters.test.ts`, 24 tests for every scraper parser and the supermarket categories (all pass).

**Key units that need tests**

| Module | Function | Why it matters |
|---|---|---|
| `src/lib/filters.ts` | `offerMatches`, `cardMatches`, `usableWith`, `sortOffers`, `isFiltering`, `featuredOffers` | Every list on the site goes through these |
| `src/lib/format.ts` | `formatLKR`, `expiryLabel`, `timeAgo`, `isNew` | Prices and "Ends in 3 days" shown on every card |
| `src/lib/offerText.ts` | `headline` | Card headline ("25% OFF", "1+1") |
| `scraper/lib/parse.ts` | `parsePercent`, `parsePrice`, `parseValidTill`, `cardTypeFrom`, `brandSlugFor`, `detectDealType` | Wrong parsing = wrong prices on the site |
| `scraper/lib/categories.ts` | `keellsCategory`, `cargillsCategory` | Supermarket aisles |
| `scraper/adapters/*.ts` | `parseX(fixture)` | Each official site's format |

**Sample tests (AAA pattern).** These are in `tests/unit/lib.test.ts`:

```ts
test("UT-10 sort by discount: biggest first, 1+1 counts as 50%", () => {
  // Arrange
  const list = [
    offer({ id: "a", discount_percent: 10 }),
    offer({ id: "b", discount_percent: null, deal_type: "bogo" }),
    offer({ id: "c", discount_percent: 30 }),
  ];
  // Act
  const ids = sortOffers(list, "discount").map((o) => o.id);
  // Assert
  assert.deepEqual(ids, ["b", "c", "a"]);
  assert.deepEqual(list.map((o) => o.id), ["a", "b", "c"], "input array is not mutated");
});

test("UT-06 'My cards': credit-only offer is not usable with a debit card", () => {
  // Arrange
  const o = offer({ banks: [bank("hnb", "credit")] });
  // Act
  const withDebit = usableWith(o, [{ bank: "hnb", card: "debit" }]);
  const withCredit = usableWith(o, [{ bank: "hnb", card: "credit" }]);
  // Assert
  assert.equal(withDebit, false);
  assert.equal(withCredit, true);
});
```

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| UT-01 | Search matches all words, any case | `offerMatches(o, {query})` | title "Hot & Crispy Bucket for 4"; queries "crispy BUCKET", "crispy pizza" | true / false | High |
| UT-02 | Search aliases | query "combank" on a Commercial Bank offer | bank slug `commercial` | true | Medium |
| UT-03 | Special characters in search | blank, `<script>…`, `' OR 1=1 --` | — | blank = all; others no match, no crash | High |
| UT-04 | credit_debit matches both card filters | `cardMatches(o,"credit")`, `("debit")` | HNB credit_debit | true, true | High |
| UT-05 | Offer without a bank vs card filter | `cardMatches(o,"credit")` | banks [] | false | High |
| UT-06 | My cards matching | `usableWith` | HNB credit offer; HNB debit / credit / none | false / true / false | High |
| UT-07 | Price bucket boundaries | `offerMatches` with price buckets | 999, 1000, null | under-1000 ✔ for 999, ✘ for 1000; 1000-3000 ✔ for 1000; null ✘ | High |
| UT-08 | Supermarket aisle filter | `offerMatches` with `category` | snacks item, bank card offer, uncategorised item | snacks ✔; card offer in no aisle; uncategorised → "other" | Medium |
| UT-09 | isFiltering | empty / category / spaces-only query | — | false / true / false | Medium |
| UT-10 | Sort by discount | `sortOffers(list,"discount")` | 10%, bogo, 30% | bogo, 30, 10; input not mutated | High |
| UT-11 | Sort by price | `sortOffers(list,"price")` | null, 500, 100 | 100, 500, null | Medium |
| UT-12 | Pinned first | `sortOffers(list,"newest")` | old pinned + new | pinned first | Medium |
| UT-13 | formatLKR | — | 5390, 0, null | "Rs. 5,390", "Rs. 0", "" | Medium |
| UT-14 | formatCount | — | 999, 1000, 1200, 2.5M | "999", "1K", "1.2K", "2.5M" | Low |
| UT-15 | expiryLabel | fixed `now` | past, +3 h, +3 days, null | "Expired", "Ends in 3h", "Ends in 3 days", null | High |
| UT-16 | timeAgo | fixed `now` | null, −30 s, −12 min, −1 day, future | "—", "just now", "12 min ago", "1 day ago", "just now" | Low |
| UT-17 | parsePercent / parsePrice | — | "Up to 25% Off", "Rs. 1,990.00", "LKR 2,500" | 25, 1990, 2500 | High |
| UT-18 | parseValidTill | — | "Valid till 31st December 2026", "till 27th Nov" | ISO end of day, Colombo time | High |
| UT-19 | brandSlugFor | — | "KFC Kollupitiya", "Pizza Hut", "John Keells Hotels", "Cargills Food City" | kfc, pizza-hut, null, cargills | High |
| UT-20 | Each adapter parses its fixture | `adapter.parseFixture(fixture)` | `scraper/fixtures/*` | non-empty list; title, URL, price/percent present | High |
| UT-21 | Keells / Cargills categories | `keellsCategory`, `cargillsCategory` | B/B0H tea, H2A baby cream, unknown code + "Chicken Sausage" | drinks, baby, meat | Medium |

### 2. Integration testing

**Module interactions**

```
Official sites ──► Scraper adapters ──► run.ts ──► Supabase (offers, offer_banks, sources)
                                            └──► POST /api/revalidate ──► Next.js cache
Browser ──► Next.js pages (server) ──► live_offers view (RLS)
Browser ──► Supabase Auth (sign in/up/reset) ──► profiles, user_bookmarks, my_cards
Browser ──► rpc delete_my_account()      Admin UI ──► offers / sources (staff RLS)
```

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| IT-01 | Scraper → DB insert | `npm run scrape -- --only kfc` | live KFC site | `db: +N new`; rows visible in `live_offers` | High |
| IT-02 | Re-run creates no duplicates | run IT-01 twice | same | 2nd run `+0 new, N updated` | High |
| IT-03 | Offer gone from source → expires | remove an item from a fixture-based dry run / wait until a promo ends | — | after the missed-run threshold the offer leaves `live_offers` | High |
| IT-04 | Supermarket 6 h skip | run keells twice, 2nd without `--force` | — | "skipped (checked recently): keells" | Medium |
| IT-05 | Source site down | run with network blocked for one adapter | — | that adapter ✖ with error, others still saved; `sources.last_error` set | High |
| IT-06 | Source changes HTML/JSON | parse an altered fixture | delete a key field | adapter returns 0 / throws; nothing deleted from DB | High |
| IT-07 | Revalidate API, correct secret | `POST /api/revalidate` with header | `x-revalidate-secret: <secret>` | 200 `{ok:true}`; new offers show without waiting 30 min | High |
| IT-08 | Revalidate API, wrong/no secret | same, wrong header / none / GET | `abc` | 401 / 405, cache not cleared | High |
| IT-09 | Page ↔ live_offers paging | load `/` with > 1000 live offers | current ~1150 rows | every offer counted (home total = DB count) | High |
| IT-10 | Supabase unreachable | stop network to Supabase / wrong URL in env | — | site falls back to `snapshot.json`, no crash | High |
| IT-11 | Sign-up → profile row | sign up new user | `qa-01@example.com` | `profiles` row created; display name shown in panel | High |
| IT-12 | Save deal ↔ user_bookmarks | sign in, ♥ a deal, reload, open `/saved` | — | bookmark row exists; deal listed on `/saved` | High |
| IT-13 | My cards ↔ profiles.my_cards | pick HNB credit on `/my-cards`, reload | — | choice persists; "My cards" chip count matches | High |
| IT-14 | Delete account RPC | `/profile` → Delete → type DELETE | throwaway user | auth user + profile + bookmarks gone; signed out to `/` | High |
| IT-15 | Password change | `/profile` → old + new password | correct / wrong old password | success / "current password is wrong"; new password works at next login | High |
| IT-16 | Admin edit ↔ RLS | as editor, pin an offer in `/admin` | editor account | `is_pinned` saved; pinned deal first on `/` | Medium |
| IT-17 | db:migrate | add a no-op migration 008, run | — | runs once, recorded in `ops.schema_migrations`; 2nd run "up to date" | Medium |
| IT-18 | Failing migration rolls back | migration with a syntax error | — | error shown, nothing applied, not recorded | Medium |
| IT-19 | Images from official CDNs | open pages with Keells/Cargills/HNB cards | — | images load through next/image; a broken image URL shows the fallback, not a broken icon | Medium |

### 3. System testing (end-to-end)

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| ST-01 | Visitor finds a KFC deal | open `/` → Restaurants ▾ → KFC → open a deal → "Order on KFC.lk" | — | KFC page lists only KFC + bank offers at KFC; button opens official URL in new tab | High |
| ST-02 | Shopper browses Keells by aisle | Supermarkets ▾ → Keells → "Biscuits & snacks" → sort Biggest discount | — | only snack items, biggest % first; count matches tile | High |
| ST-03 | Card holder finds their offers | Bank offers ▾ → HNB → Credit cards chip | — | only HNB credit (or credit & debit) offers | High |
| ST-04 | New user full journey | sign up → confirm email → sign in → My cards → save 2 deals → log out → log in → Saved | `qa-02@example.com` | cards and saved deals kept across sessions | High |
| ST-05 | Forgot password | Login → Forgot → email link → set new password → sign in | `qa-02@example.com` | reset works; old password rejected | High |
| ST-06 | Sinhala visitor | switch to සිං, browse home, filter, open deal | — | all UI labels in Sinhala; no layout overflow | Medium |
| ST-07 | Dark mode visitor | toggle dark mode, reload, browse | — | setting remembered; text readable everywhere | Medium |
| ST-08 | Mobile visitor | 390×844, browse home, swipe tiles, open filter sheet | iPhone 12 size | no horizontal page scroll; sheet usable | High |
| ST-09 | Scheduled scrape updates the site | GitHub Actions → run "scrape" | — | run green; new offers visible on production within minutes | High |
| ST-10 | Editor moderates | admin login → hide an offer | editor | offer disappears from public site after revalidate | Medium |
| ST-11 | Deleted user cannot sign in | ST-04 user → delete account → sign in again | — | "Wrong email or password" | High |
| ST-12 | Shared deal link | copy `/deal/<id>` → open in private window | — | page renders with title, image, official link; OG preview correct | Medium |

### 4. User acceptance testing (UAT)

#### Alpha testing (internal, on the Vercel preview)

Testers: you + 2–3 friends/family, one Sinhala-first reader, one Android and one iPhone user.

- [ ] Every header menu opens, closes (click outside, Esc) and every link works
- [ ] Home: hero, 6 tiles, supermarket strip, restaurant feed, bank section all load
- [ ] KFC / Pizza Hut / Domino's / Keells / Cargills pages: counts match tiles
- [ ] Deal prices and % match the official site for 10 random deals (5 restaurants, 5 supermarket)
- [ ] "Order on…" / "KeellsSuper.com" buttons open the right product page
- [ ] Bank offers: every bank chip filters correctly; Credit / Debit chips correct
- [ ] Search finds: "bucket", "1+1", "combank", "biscuit", "shampoo", a Sinhala word
- [ ] Sign up, email confirm, sign in, forgot password, change name, change password, delete account (throwaway user)
- [ ] Save / unsave deals; Saved page; My cards page
- [ ] Sinhala and English text: no mixed / missing translations, no cut-off text
- [ ] Dark mode on every page
- [ ] Phone: tap targets easy, nothing overlaps the sticky header, filter sheet scrolls
- [ ] Admin: non-staff account is refused; editor can pin/hide
- [ ] Note every confusing label or step (not just bugs)

Exit criteria: no open Critical/High bugs; Medium bugs have a fix date.

#### Beta testing (real users, production)

| Item | Plan |
|---|---|
| Who | 30–50 users: Facebook deal groups, friends, university groups; mix of Colombo / outstation, Android / iPhone, Sinhala / English |
| Length | 2 weeks |
| What they do | Use it normally; tasks in week 1: "find a deal for tonight's dinner", "find a Keells discount on something you buy weekly", "check offers for your bank card" |
| Feedback | Google Form linked in the footer ("Report a problem / Suggest") with: page URL, what happened, screenshot upload, device, 1–5 rating; plus a 5-question survey at the end of week 2 |
| Measure | Vercel Analytics: visitors, pages/visit, bounce rate, top pages; clicks on "Order on…" (outbound); sign-ups and % who save a deal; search terms with 0 results; Core Web Vitals (LCP, INP, CLS) on real devices; scraper success rate per source (`sources.last_error`) |
| Success targets | ≥ 70 % rate it 4–5; < 5 % of sessions hit an error; ≥ 15 % of visitors click through to an official site; no deal price reported wrong more than once per week |
| Wrong-deal reports | Treat a wrong price as High severity: fix the parser or hide the offer within 24 h |

---

## PART 2 — Testing types

### 5. Functional testing

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| FT-01 | Search (positive) | type in search | "bucket" | only matching deals; count updates | High |
| FT-02 | Search (no results) | type nonsense | "zzzzqq" | "No deals match" message + Clear all | Medium |
| FT-03 | Search (special chars) | type | `<b>x</b>`, `%`, `'`, emoji 🍕, Sinhala "බකට්" | no crash; text shown literally, never as HTML | High |
| FT-04 | Search (max length) | paste a long string | 5,000 characters | no freeze; no results; page responsive | Low |
| FT-05 | Quick chips combine | tap % Off + a bank chip | — | results satisfy both; "Clear all" resets | High |
| FT-06 | Sort menu | choose each sort | Newest / Biggest discount / Lowest price | order changes correctly; menu closes | Medium |
| FT-07 | Filter sheet price buckets | open sheet → each price | — | boundaries as UT-07; badge shows count of advanced filters | Medium |
| FT-08 | Supermarket category row | tap aisle, tap again | Keells | filter on / off; counts match results | Medium |
| FT-09 | Debit chip, store with none | Keells → Debit cards | — | "No debit card offers at this store right now" | Low |
| FT-10 | Bank offers URL | open `/bank-offers?bank=hnb,ntb` | — | HNB + NTB preselected; menu "All bank offers" resets | Medium |
| FT-11 | Deal page | open `/deal/<valid id>` | — | title, price, expiry, terms, banks, official link | High |
| FT-12 | Deal page, bad id | open `/deal/abc` and an expired id | — | 404 page, not a crash | Medium |
| FT-13 | Unknown brand | open `/brand/xyz` | — | 404 | Low |
| FT-14 | Sign up (positive) | email + password + confirm | `qa-03@example.com`, `Str0ngPass!` | "check your email" notice | High |
| FT-15 | Sign up (negative) | short / mismatched / invalid email / existing email | `abc`, `pass1234`≠`pass1235`, `qa@`, testuser | button disabled or clear error for each | High |
| FT-16 | Sign in (negative) | wrong password; empty fields | — | "Wrong email or password"; button disabled when empty | High |
| FT-17 | Change name | `/profile` → name | "", "   ", 100 chars, `<script>` | empty refused; long name handled; script shown as text | Medium |
| FT-18 | Change password | `/profile` | wrong current; new < 8; new = old; confirm mismatch | each refused with a clear message | High |
| FT-19 | Delete account | type wrong word, then DELETE | "delete", "DELETE" | button enabled only for exact "DELETE" | High |
| FT-20 | Log out confirm | panel → Log out → Cancel / Log out | — | Cancel keeps session; Log out signs out, panel closes | Medium |
| FT-21 | Saved deals signed out | ♥ while signed out | — | asks to sign in; after sign-in returns to the page | Medium |
| FT-22 | Language toggle | EN ↔ සිං on every page | — | all labels switch; choice remembered | Medium |
| FT-23 | Expired offers hidden | offer with `expires_at` in the past | DB row | not on any page | High |
| FT-24 | Header menus | open each, click outside, Esc, navigate | — | close every time; active menu highlighted on its pages | Low |

### 6. Usability testing

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| UX-01 | First-time understanding | show home to a new user for 10 s, ask "what is this site?" | 5 people | 4/5 answer "food / supermarket deals in Sri Lanka" | High |
| UX-02 | Find a deal in < 30 s | "find a Keells discount on biscuits" | 5 people | ≥ 4 succeed in < 30 s | High |
| UX-03 | Error messages | trigger each form error | FT-15–FT-19 data | message says what's wrong and how to fix it, in both languages | Medium |
| UX-04 | Mobile layout | 360, 390, 412 px widths, every page | — | no horizontal scroll, text ≥ 14 px, tap targets ≥ 44 px | High |
| UX-05 | Keyboard only | Tab through header, menus, chips, cards, forms, dialogs | — | visible focus ring; Enter/Space activate; Esc closes menus & dialogs; focus returns after dialog | High |
| UX-06 | Screen reader | NVDA (Windows) / TalkBack on home and login | — | menus announced as expanded/collapsed; chips announce pressed state; images have alt | Medium |
| UX-07 | Colour contrast | Lighthouse / axe on home, brand, login, light + dark | — | no contrast failures (WCAG AA 4.5:1 for text) | Medium |
| UX-08 | Alt text | axe scan | — | every product/deal image has meaningful alt; decorative emoji hidden | Medium |
| UX-09 | Sinhala readability | read every Sinhala label | Sinhala-first tester | natural wording, no English leftovers, no clipped glyphs | Medium |
| UX-10 | Long names | Cargills / bank offer with long titles | "Cargills Food City", 120-char title | truncates cleanly, full text on deal page | Low |
| UX-11 | Empty states | no saved deals, no cards, no results | — | friendly message + next step link | Low |

### 7. Security testing

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| SEC-01 | **Open redirect after login** | open `/login?next=/%5Cexample.com`, sign in | testuser | stays on the site. Fixed: `safeNext()` rejects `/\` (BUG-001) | High |
| SEC-02 | **Open redirect, admin login** | open `/login?next=https://example.com` (or old `/admin/login?next=…`), sign in as editor | editor | stays on site. Fixed: separate admin login removed, `/admin/login` redirects to `/login` (BUG-002) | High |
| SEC-03 | XSS in search / name | enter `<img src=x onerror=alert(1)>` in search, profile name | — | rendered as text; no alert | High |
| SEC-04 | XSS from scraped data | fixture with `<script>` in a title, run parser + render | — | shown as text (React escapes); no `dangerouslySetInnerHTML` on scraped fields | High |
| SEC-05 | SQL injection | search `' OR 1=1 --`; `/deal/' OR 1=1 --`; REST filter params | — | no extra data; Supabase uses parameterised queries; 404 for bad id | High |
| SEC-06 | RLS: anon cannot write | with the public key: `insert`/`update`/`delete` on `offers`, `brands`, `sources` | publishable key | all refused (401/403/0 rows) | High |
| SEC-07 | RLS: user reads only own data | user A queries `user_bookmarks`, `profiles` of user B | two test users | only own rows returned | High |
| SEC-08 | RLS: no self-promotion | user updates own `profiles.role` to `admin` | — | refused by policy | High |
| SEC-09 | Normal user → admin | sign in as normal user, open `/admin` | testuser | redirected to `/login?next=/admin&reason=forbidden`, "isn't an editor" message | High |
| SEC-10 | delete_my_account only deletes self | call RPC as user A | — | only A deleted; anon call refused | High |
| SEC-11 | Revalidate API | no / wrong secret, GET | — | 401 / 405 | Medium |
| SEC-12 | Secrets not exposed | view page source & JS bundles; search for `service_role`, `DATABASE_URL`, `sb_secret` | — | none present; only `NEXT_PUBLIC_*` values | High |
| SEC-13 | Weak passwords | sign up with `1234567`, `password` | — | < 8 refused; consider enabling Supabase "leaked password protection" | Medium |
| SEC-14 | Brute force sign-in | 20 wrong passwords quickly | — | Supabase rate limit kicks in (429 / error message) | Medium |
| SEC-15 | Session handling | log out, press Back, reload `/profile` | — | redirected to login; cookie cleared | High |
| SEC-16 | Session in two tabs | log out in tab 1, act in tab 2 | — | tab 2 actions fail gracefully and ask to sign in | Low |
| SEC-17 | HTTPS & headers | `curl -I` production | — | HTTPS only, HSTS (Vercel); add `X-Frame-Options`/CSP `frame-ancestors` (check) | Medium |
| SEC-18 | CSRF | auth uses Supabase JWT in cookies + `SameSite=Lax`; try a cross-site form POST to `/api/revalidate` | — | refused (secret header required) | Low |
| SEC-19 | Dependency audit | `npm audit --omit=dev` | — | no High/Critical in production deps | Medium |
| SEC-20 | Scraper honesty | check UA string and robots.txt use | — | identifies as OfferGiraffeBot; robots.txt respected; no bot-check bypass | Medium |

### 8. Performance testing

**Tools:** **k6** (load / stress / spike / soak scripts), **Lighthouse** + PageSpeed Insights (page speed, Core Web Vitals), **Vercel Analytics / Speed Insights** (real users), Supabase dashboard (query time, connections). JMeter works too, but k6 scripts are simpler to keep in the repo.

**Target metrics**

| Metric | Target |
|---|---|
| Home / brand page response (cached, p95) | < 500 ms |
| Lighthouse Performance (mobile) | ≥ 80 |
| LCP / INP / CLS (real users, p75) | < 2.5 s / < 200 ms / < 0.1 |
| Error rate under expected load | < 1 % |
| Throughput | ≥ 50 requests/s without errors (well above expected launch traffic) |
| Home HTML + JS transfer | watch it: ~1,150 offers are sent to the browser; keep the first load < 1 MB compressed |

| Test Case ID | Test Scenario | Test Steps | Test Data | Expected Result | Priority |
|---|---|---|---|---|---|
| PT-01 | Load | k6: ramp 0 → 50 virtual users over 5 min, hold 10 min, on `/`, `/brand/keells`, `/bank-offers` | — | p95 < 500 ms, errors < 1 % | High |
| PT-02 | Stress | ramp 50 → 500 VUs in steps of 50 every 2 min | — | find the step where p95 > 2 s or errors > 5 %; after ramp-down the site recovers within 1 min | Medium |
| PT-03 | Spike | 10 VUs → 300 VUs in 10 s (a viral Facebook post), hold 2 min, drop | — | no 5xx storm; cached pages keep serving; recovery < 1 min | High |
| PT-04 | Endurance (soak) | 30 VUs for 4 h while the cron scrapes every 30 min | — | no rising response times; no rising errors; Supabase connections stable | Medium |
| PT-05 | Page speed | Lighthouse mobile on home, Keells, deal page | — | targets above; list heavy images / JS | High |
| PT-06 | Large list rendering | Keells page with 610 deals on a mid-range Android | — | scroll smooth; filter tap responds < 200 ms | Medium |
| PT-07 | Scraper duration | time `npm run scrape` full run | — | all sources < 10 min (GitHub job limit 15 min) | Medium |

Note: load-test **only your own deployment** (a Vercel preview is best) and keep runs short. Never point load tests at the official KFC/Keells/bank sites.

### 9. Smoke testing (every new build, ~10 minutes)

| # | Check | Pass |
|---|---|---|
| SM-01 | `npm run test:unit` and `npm run scrape:test` pass | ☐ |
| SM-02 | `npm run build` succeeds (no type / lint errors) | ☐ |
| SM-03 | Home loads; hero, 6 tiles, supermarket strip, feed visible | ☐ |
| SM-04 | Each header menu opens and one link in each works | ☐ |
| SM-05 | KFC and Keells pages show deals with images and prices | ☐ |
| SM-06 | Bank offers page loads; one bank chip filters | ☐ |
| SM-07 | Search "bucket" returns results | ☐ |
| SM-08 | One deal page opens; official link works | ☐ |
| SM-09 | Sign in as test user; panel opens; Saved page loads | ☐ |
| SM-10 | Log out with confirm works | ☐ |
| SM-11 | EN ↔ සිං and dark mode toggle | ☐ |
| SM-12 | Mobile width (390 px) home has no horizontal scroll | ☐ |
| SM-13 | Browser console has no red errors on home | ☐ |
| SM-14 | `/admin` redirects a signed-out visitor to `/login?next=/admin` | ☐ |
| SM-15 | Latest GitHub "scrape" run is green | ☐ |

If any fails → stop, log a bug, don't continue testing that build.

### 10. Regression testing

Run after every bug fix, enhancement or new feature. **A = automate first**, B = automate next, M = keep manual.

| ID | Test | Covers | Automate |
|---|---|---|---|
| RG-01 | Unit tests (`test:unit`) | filters, sort, format | A (done) |
| RG-02 | Scraper parser tests (`scrape:test`) | all 12 adapters, categories | A (done; runs in CI before every scrape) |
| RG-03 | Smoke SM-03…SM-08 as Playwright E2E | core browsing | A |
| RG-04 | Login / logout / redirect (incl. SEC-01, SEC-02) | auth | A |
| RG-05 | Filters: chips, category row, sort, sheet | FT-05…FT-10 | A |
| RG-06 | Saved deals + My cards persist | IT-12, IT-13 | B |
| RG-07 | Profile: name, password, delete (throwaway user) | FT-17…FT-19, IT-14 | B |
| RG-08 | RLS checks with the public key | SEC-06…SEC-08, SEC-10 | B (small Node script) |
| RG-09 | Lighthouse budget (perf ≥ 80, a11y ≥ 90) | PT-05, UX-07 | B (Lighthouse CI) |
| RG-10 | Visual check light/dark, 390 / 1280 px | layout | B (Playwright screenshots) |
| RG-11 | Sinhala wording review | UX-09 | M |
| RG-12 | Price accuracy vs official site (10 deals) | data quality | M |

**Which to run when**

| Change | Run |
|---|---|
| Scraper / adapter change | RG-02, then a `--dry-run` of that source, RG-12 for that source |
| Filter / list UI change | RG-01, RG-05, RG-10 |
| Auth / profile change | RG-04, RG-06, RG-07, RG-08 |
| Database migration | IT-17, RG-08, smoke |
| Any release | Smoke + all "A" tests |

---

## Defects found while preparing this plan

| ID | Title | Severity | Status |
|---|---|---|---|
| BUG-001 | Login `next` parameter allows redirect to another site (`/\example.com`) | High | **Fixed** (`src/lib/authHelpers.ts` `safeNext`) |
| BUG-002 | Admin login uses `next` with no check (`?next=https://…`) | High | **Fixed**: admins use `/login`; `/admin/login` is a redirect |
| BUG-003 | `/api/revalidate` compares the secret with `!==` (not constant-time) | Low | Code review; low real-world risk |

**BUG-001 details**
- **Steps:** 1) Open `http://localhost:3000/login?next=/%5Cexample.com` 2) Sign in with a valid account.
- **Expected:** land on `/` (or another page on this site).
- **Actual:** browser goes to `https://example.com/`. The check only blocks `//`, but browsers treat `/\` the same as `//`.
- **Fix:** accept `next` only if `new URL(next, location.origin).origin === location.origin`; use the same helper in admin login.

---

## Recommended testing order / schedule

| Week | Activity |
|---|---|
| Every commit | Unit + scraper tests (auto), smoke on local |
| Week 1 | Fix BUG-001/002 → Security tests SEC-01…SEC-12 → Integration tests IT-01…IT-19 |
| Week 1–2 | Functional (FT) + System (ST) on Vercel preview; write Playwright E2E for RG-03…RG-05 |
| Week 2 | Usability + accessibility (UX), Lighthouse; Alpha testing with checklist; fix High/Critical |
| Week 3 | Performance (PT-01, PT-03, PT-05 first) on preview; smoke on production after deploy |
| Week 3–5 | Beta (2 weeks) with feedback form + analytics; weekly regression (A tests) |
| Before launch | Final pre-launch checklist below |

Order inside each build: **Smoke → Regression (automated) → New-feature functional → Exploratory**.

## Bug report template

```
Bug ID:            BUG-___
Title:             <short, specific: "Keells category count wrong after search">
Reported by/date:  ____ / ____-__-__
Environment:       Local / Preview / Production · URL: ____
Device & browser:  e.g. Samsung A14 · Chrome 131 · Android 14 · 390×844 · Dark mode on/off · Language EN/SI
Signed in as:      none / normal user / editor (never paste passwords)

Steps to reproduce:
  1.
  2.
  3.

Expected result:
Actual result:

Severity:   Critical (site down, data loss, security hole)
            High (main feature broken, wrong prices, login broken)
            Medium (feature partly works, workaround exists)
            Low (cosmetic, typo)
Priority:   P1 fix now / P2 this week / P3 later
Frequency:  Always / Sometimes (x of y tries) / Once
Screenshot / video: <attach>   Console errors: <paste>
Related test case:  e.g. SEC-01
Status:     New → In progress → Fixed → Verified → Closed
```

## Final pre-launch checklist

**Code & data**
- [ ] All unit + scraper tests pass; `npm run build` passes
- [ ] BUG-001 and BUG-002 fixed and re-tested (SEC-01, SEC-02)
- [ ] No open Critical/High bugs
- [ ] PR #1 merged to `main`; production deploy from `main`
- [ ] `npm run db:migrate -- --status` shows every migration applied

**Configuration & secrets**
- [ ] Vercel env: only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`
- [ ] **Not** in Vercel: `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
- [ ] GitHub secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATE_SECRET`; variable `SITE_URL`
- [ ] Supabase Auth: Site URL + redirect URLs set to the production domain; email templates checked
- [ ] Supabase: leaked-password protection / rate limits reviewed
- [ ] `.env.local` not committed (`git check-ignore .env.local`)

**Content & accounts**
- [ ] `testuser@gmail.com` and all `qa-*` / `delete-test-*` users deleted
- [ ] Your admin account has role `admin`; nobody else does
- [ ] 10 random deals' prices match the official sites
- [ ] Footer: "prices from official sites, check before ordering" note; contact / report link works

**Operations**
- [ ] GitHub "scrape" workflow ran green on `main`; revalidate call returns 200
- [ ] Every source in `/admin` shows a recent success, no errors
- [ ] Vercel Analytics + Speed Insights on
- [ ] Lighthouse mobile ≥ 80 performance, ≥ 90 accessibility on home
- [ ] Smoke test SM-01…SM-15 passes on production
- [ ] Custom domain + HTTPS working (if used); `robots.txt` / sitemap OK; `/admin` is `noindex`
