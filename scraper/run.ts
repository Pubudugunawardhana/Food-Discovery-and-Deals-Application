/**
 * Offer Giraffe scraper.
 *
 *   npm run scrape                     live sites → Supabase (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 *   npm run scrape -- --dry-run        live sites → print only, nothing written
 *   npm run scrape -- --fixtures       saved fixtures instead of live sites
 *   npm run scrape -- --out <file>     also write a FeedData JSON snapshot (demo mode data)
 *   npm run scrape -- --only kfc,hnb   run some sources only
 *   npm run scrape -- --skip boc,ntb   leave some sources out (or SKIP_SOURCES=boc,ntb)
 *   npm run scrape -- --force          ignore minIntervalMinutes / checkHours (supermarkets: every 3 h, KFC: 12:00 and 18:00)
 *   npm run scrape -- --no-notify      save offers but send no push notifications
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ADAPTERS } from "./adapters";
import { closeBrowser } from "./lib/http";
import { mirrorImages } from "./lib/mirror";
import { notifyNewOffers, type NewOffer } from "./lib/notify";
import { isSlotDue } from "./lib/schedule";
import { toOffer } from "./lib/toOffer";
import { PartialScrape, SiteUnavailable, type Adapter, type ScrapedOffer } from "./lib/types";
import { BANKS, BRANDS, SOURCES } from "../src/lib/catalog";
import type { FeedData, Offer, SourceStatus } from "../src/lib/types";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const DRY = flag("--dry-run");
const FIXTURES = flag("--fixtures");
const OUT = opt("--out");
const ONLY = opt("--only")?.split(",");
// Sources to leave out (e.g. the ones checked from a Sri Lankan computer instead): --skip a,b or SKIP_SOURCES.
const SKIP = (opt("--skip") ?? process.env.SKIP_SOURCES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FORCE = flag("--force");
const NOTIFY = !flag("--no-notify");

interface Result {
  adapter: Adapter;
  offers: ScrapedOffer[];
  error: string | null;
  ms: number;
  /** Only part of the source could be read: what failed (shown as a ⚠️ warning). */
  warning?: string;
  /** With `warning`: earlier offers to keep although they weren't seen this time. */
  keep?: (externalId: string) => boolean;
  /** The shop's site itself was down or empty (SiteUnavailable): warn only. */
  siteDown?: boolean;
}

async function collect(a: Adapter): Promise<Result> {
  const t0 = Date.now();
  let warning: string | undefined;
  let keep: Result["keep"];
  try {
    let raw: ScrapedOffer[];
    try {
      raw = FIXTURES ? a.parseFixture(readFileSync(join(__dirname, "fixtures", a.fixture), "utf8")) : await a.scrape();
    } catch (e) {
      if (!(e instanceof PartialScrape)) throw e;
      ({ offers: raw, keep } = e);
      warning = e.message;
    }
    // Drop offers whose end date has already passed.
    const offers = raw.filter((o) => !o.expiresAt || new Date(o.expiresAt).getTime() > Date.now());
    // Zero offers almost always means the page changed or we were blocked —
    // report it as a failure so nothing gets expired by mistake.
    if (offers.length === 0) throw new Error("0 offers found — the page layout may have changed or the request was blocked");
    return { adapter: a, offers, error: null, ms: Date.now() - t0, warning, keep };
  } catch (e) {
    return { adapter: a, offers: [], error: e instanceof Error ? e.message : String(e), ms: Date.now() - t0, siteDown: e instanceof SiteUnavailable };
  }
}

/** A source that worked within this long only warns when one check fails (sites have bad moments). */
const GRACE_HOURS = 24;

async function main() {
  let lastGood = new Map<string, number>();
  const recent = await recentlyChecked();
  const adapters = ADAPTERS.filter((a) => (!ONLY || ONLY.includes(a.slug)) && !SKIP.includes(a.slug) && !recent.has(a.slug));
  if (recent.size) console.log(`skipped (not due yet): ${[...recent].join(", ")}`);
  const results: Result[] = [];
  // Sequential: gentle on the sites and on the shared browser.
  for (const a of adapters) {
    const r = await collect(a);
    results.push(r);
    console.log(
      `${r.error ? "✖" : r.warning ? "⚠" : "✔"} ${a.slug.padEnd(10)} ${String(r.offers.length).padStart(3)} offers  ${r.ms}ms${r.error ? `  ${r.error}` : r.warning ? `  (partial: ${r.warning})` : ""}`,
    );
    if (DRY || FIXTURES) for (const o of r.offers) console.log(`    · ${o.title}${o.offerPrice ? `  Rs. ${o.offerPrice}` : ""}${o.discountPercent ? `  ${o.discountPercent}%` : ""}`);
  }
  await closeBrowser();

  if (OUT) writeSnapshot(results, OUT);

  if (!DRY && !FIXTURES) {
    const { url, key } = supabaseEnv();
    if (!url || !key) {
      if (!OUT) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or use --dry-run / --out.");
    } else {
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const fresh: NewOffer[] = [];
      for (const r of results) fresh.push(...(await syncSource(sb, r)));
      await revalidate();
      if (NOTIFY) await notifyNewOffers(sb, fresh);
      lastGood = await lastSuccess(sb, results.filter((r) => r.error).map((r) => r.adapter.slug));
    }
  }

  // Known-flaky sources only warn (⚠️ in the GitHub run); any other failure turns the run red.
  // A failure also only warns while the source still worked within GRACE_HOURS: the run
  // goes red (→ email) only when something has stayed broken for a day.
  const recentlyOk = (r: (typeof results)[number]) => Date.now() - (lastGood.get(r.adapter.slug) ?? 0) < GRACE_HOURS * 3_600_000;
  const isSoft = (r: (typeof results)[number]) => !!r.error && (!!r.adapter.softFail || !!r.siteDown || recentlyOk(r));
  const soft = results.filter(isSoft);
  const partial = results.filter((r) => !r.error && r.warning);
  for (const r of [...soft, ...partial]) {
    const msg = r.error
      ? `${r.adapter.slug}: not updated this time (${r.error}); previous offers kept. ${r.adapter.softFail ?? (r.siteDown ? "The shop's own website has the problem; it is tried again next run." : `It worked within the last ${GRACE_HOURS} h, so it's simply tried again next run.`)}`
      : `${r.adapter.slug}: partly updated (${r.offers.length} offers). ${r.warning} The rest were kept from earlier runs.`;
    console.warn(`\n⚠️  ${msg}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=${r.adapter.slug} skipped::${msg}`);
  }
  const failed = results.filter((r) => r.error && !isSoft(r));
  if (failed.length) {
    console.error(`\n${failed.length} source(s) failed: ${failed.map((f) => f.adapter.slug).join(", ")}`);
    process.exitCode = 1; // makes the GitHub Action red → email to the repo owner
  }
}

/** Write offers in the site's FeedData shape (used by demo mode). */
function writeSnapshot(results: Result[], file: string) {
  const now = new Date().toISOString();
  let previous: FeedData | null = null;
  try {
    previous = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    /* first snapshot */
  }
  const offers: Offer[] = [];
  const sources: SourceStatus[] = [];
  for (const a of ADAPTERS) {
    const r = results.find((x) => x.adapter.slug === a.slug);
    const prevSource = previous?.sources.find((x) => x.slug === a.slug);
    if (!r) {
      // Not run this time (--only): keep what we had.
      if (prevSource) sources.push(prevSource);
      offers.push(...(previous?.offers.filter((o) => o.source === a.slug) ?? []));
      continue;
    }
    const s = SOURCES[r.adapter.slug];
    sources.push({
      slug: r.adapter.slug,
      name: s.name,
      kind: s.kind,
      url: s.url,
      last_success_at: r.error ? (prevSource?.last_success_at ?? null) : now,
      last_error: r.error,
    });
    // A failed source keeps its previous offers instead of disappearing.
    const list = r.error
      ? (previous?.offers.filter((o) => o.source === r.adapter.slug) ?? [])
      : r.offers.map((o) => {
          const offer = toOffer(r.adapter.slug, r.adapter.kind, o, BRANDS, BANKS, now);
          const prev = previous?.offers.find((p) => p.id === offer.id);
          return prev ? { ...offer, first_seen_at: prev.first_seen_at } : offer;
        });
    // Partly read (e.g. Domino's banners but not its coupons): keep the unread part from last time.
    if (!r.error && r.keep) {
      const ids = new Set(list.map((o) => o.id));
      const kept = (previous?.offers ?? []).filter((o) => o.source === r.adapter.slug && !ids.has(o.id) && r.keep!(o.id.slice(r.adapter.slug.length + 1)));
      list.push(...kept);
    }
    offers.push(...list);
  }
  // Only rewrite the file when the deals themselves changed, so the scheduled
  // workflow commits (and the site redeploys) only when there is something new.
  if (previous && signature(previous.offers) === signature(offers) && sameHealth(previous.sources, sources)) {
    console.log(`\nSnapshot unchanged (${offers.length} offers) — ${file} left as is`);
    return;
  }
  const data: FeedData = { offers, sources, updatedAt: now, demo: true };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 1) + "\n");
  console.log(`\nSnapshot: ${offers.length} offers → ${file}`);
}

/** What visitors see of the offers, ignoring timestamps. */
function signature(offers: Offer[]) {
  return JSON.stringify(
    offers
      .map((o) => [o.id, o.title_en, o.description_en, o.offer_price, o.discount_percent, o.promo_code, o.image_url, o.expires_at, o.banks.map((b) => b.slug)])
      .sort(),
  );
}

/** Same set of failing / working sources. */
function sameHealth(a: SourceStatus[], b: SourceStatus[]) {
  const h = (list: SourceStatus[]) => JSON.stringify(list.map((s) => [s.slug, Boolean(s.last_error)]));
  return h(a) === h(b);
}

/** When each of these sources last worked (ms since epoch). */
async function lastSuccess(sb: SupabaseClient, slugs: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!slugs.length) return out;
  const { data } = await sb.from("sources").select("slug, last_success_at").in("slug", slugs);
  for (const s of data ?? []) if (s.last_success_at) out.set(s.slug, new Date(s.last_success_at).getTime());
  return out;
}

/**
 * Sources that aren't due on this run, so an hourly schedule checks e.g. supermarkets
 * only every few hours (minIntervalMinutes) and KFC at fixed times (checkHours).
 */
async function recentlyChecked(): Promise<Set<string>> {
  const skip = new Set<string>();
  const { url, key } = supabaseEnv();
  const slow = ADAPTERS.filter((a) => a.minIntervalMinutes || a.checkHours);
  if (DRY || FIXTURES || FORCE || !url || !key || !slow.length) return skip;
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data } = await sb.from("sources").select("slug, last_run_at, last_success_at").in("slug", slow.map((a) => a.slug));
  for (const a of slow) {
    const row = data?.find((s) => s.slug === a.slug);
    if (a.checkHours) {
      if (row && !isSlotDue(a.checkHours, row.last_run_at)) skip.add(a.slug);
      continue;
    }
    const last = row?.last_success_at;
    // 20 minutes of slack: last_success_at is written a few minutes into a run, so without
    // it a 3-hour source would only be picked up by the 4th hourly run after.
    if (last && Date.now() - new Date(last).getTime() < (a.minIntervalMinutes! - 20) * 60_000) skip.add(a.slug);
  }
  return skip;
}

/** Saves one source's offers. Returns the bank card offers that are new this run (for push notifications). */
async function syncSource(sb: SupabaseClient, r: Result): Promise<NewOffer[]> {
  const slug = r.adapter.slug;
  const fresh: NewOffer[] = [];
  const { data: source, error: srcErr } = await sb.from("sources").select("id, is_enabled").eq("slug", slug).single();
  if (srcErr || !source) {
    console.error(`[${slug}] no sources row — run supabase/migrations/002_scraped_offers.sql`);
    return fresh;
  }
  if (!source.is_enabled) {
    console.log(`[${slug}] disabled in sources table, skipped`);
    return fresh;
  }

  const startedAt = new Date().toISOString();
  const run = { source_id: source.id, started_at: startedAt, found: r.offers.length, inserted: 0, updated: 0, expired: 0, error: r.error };

  if (!r.error) {
    try {
      const [{ data: brands }, { data: banks }, { data: existing }] = await Promise.all([
        sb.from("brands").select("id, slug"),
        sb.from("banks").select("id, slug"),
        sb.from("offers").select("external_id").eq("source_id", source.id),
      ]);
      if (r.adapter.mirrorImages) {
        try {
          const m = await mirrorImages(sb, slug, r.offers);
          console.log(`[${slug}] images: ${m.reused} already copied, ${m.copied} copied now, ${m.failed} failed, ${m.left} left for next run`);
        } catch (e) {
          // Pictures stay on the original site's URLs; the offers are still saved.
          console.warn(`[${slug}] images not copied: ${e instanceof Error ? e.message : e}`);
        }
      }
      const brandId = new Map((brands ?? []).map((b) => [b.slug, b.id]));
      const bankId = new Map((banks ?? []).map((b) => [b.slug, b.id]));
      const known = new Set((existing ?? []).map((e) => e.external_id));

      // Columns editors can change (title_si, status, is_pinned) are not sent,
      // so the scraper never overwrites manual edits.
      const rows = r.offers.map((o) => ({
        source_id: source.id,
        external_id: o.externalId,
        brand_id: o.brandSlug ? (brandId.get(o.brandSlug) ?? null) : null,
        merchant_name: o.merchantName,
        title_en: o.title,
        description_en: o.description,
        deal_type: o.dealType,
        original_price: o.originalPrice,
        offer_price: o.offerPrice,
        discount_percent: o.discountPercent,
        promo_code: o.promoCode,
        image_url: o.imageUrl,
        source_url: o.sourceUrl,
        terms: o.terms,
        expires_at: o.expiresAt,
        last_seen_at: startedAt,
        missed_runs: 0,
        // Only supermarket adapters send it (needs migration 007).
        ...(o.category !== undefined ? { item_category: o.category } : {}),
      }));
      const { data: saved, error } = await sb
        .from("offers")
        .upsert(rows, { onConflict: "source_id,external_id" })
        .select("id, external_id");
      if (error) throw error;

      const idFor = new Map((saved ?? []).map((s) => [s.external_id, s.id]));
      const bankRows = r.offers.flatMap((o) =>
        o.banks.flatMap((b) =>
          bankId.has(b.bankSlug) && idFor.has(o.externalId)
            ? [{ offer_id: idFor.get(o.externalId), bank_id: bankId.get(b.bankSlug), card_type: b.cardType, discount_percent: b.discountPercent }]
            : [],
        ),
      );
      if (bankRows.length) {
        const { error: bErr } = await sb.from("offer_banks").upsert(bankRows, { onConflict: "offer_id,bank_id" });
        if (bErr) throw bErr;
      }

      const { data: expired, error: mErr } = await sb.rpc("mark_missing_offers", {
        p_source_id: source.id,
        // Partly read: the unread part counts as seen, so it isn't expired.
        p_seen: [...r.offers.map((o) => o.externalId), ...(r.keep ? [...known].filter((id) => r.keep!(id)) : [])],
      });
      if (mErr) throw mErr;

      run.inserted = r.offers.filter((o) => !known.has(o.externalId)).length;
      // New card offers, for push notifications. Not on a source's very first run
      // (everything would be "new" and every user would get a flood).
      if (known.size > 0) {
        for (const o of r.offers) {
          const id = idFor.get(o.externalId);
          const banks = o.banks.filter((b) => bankId.has(b.bankSlug)).map((b) => ({ slug: b.bankSlug, card_type: b.cardType }));
          if (id && banks.length && !known.has(o.externalId)) fresh.push({ id, title: o.title, merchant: o.merchantName, banks });
        }
      }
      run.updated = r.offers.length - run.inserted;
      run.expired = expired ?? 0;
    } catch (e) {
      run.error = e instanceof Error ? e.message : JSON.stringify(e);
      r.error = run.error;
    }
  }

  const finishedAt = new Date().toISOString();
  await sb.from("scrape_runs").insert({ ...run, finished_at: finishedAt });
  await sb
    .from("sources")
    .update(run.error ? { last_run_at: finishedAt, last_error: run.error } : { last_run_at: finishedAt, last_success_at: finishedAt, last_error: null })
    .eq("id", source.id);
  console.log(`[${slug}] db: +${run.inserted} new, ${run.updated} updated, ${run.expired} expired${run.error ? `, error: ${run.error}` : ""}`);
  return run.error ? [] : fresh;
}

/**
 * Secrets pasted into GitHub often carry extra bits: spaces, "quotes", or the
 * whole `NAME=value` line from .env.local. Clean those up.
 */
function cleanEnv(name: string): string {
  let v = (process.env[name] ?? "").trim();
  const eq = v.match(/^[A-Z_]+=(.*)$/s);
  if (eq) v = eq[1].trim();
  return v.replace(/^(['"])(.*)\1$/s, "$2").trim();
}

const isHttpUrl = (v: string) => {
  try {
    return ["https:", "http:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

/** Supabase URL + service key, checked so a bad secret gives a clear message (the values are never printed). */
function supabaseEnv(): { url: string; key: string } {
  const url = (cleanEnv("SUPABASE_URL") || cleanEnv("NEXT_PUBLIC_SUPABASE_URL")).replace(/\/+$/, "");
  const key = cleanEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (url && !isHttpUrl(url)) {
    throw new Error(
      "SUPABASE_URL doesn't look like a Supabase project URL. It should be exactly https://<project-ref>.supabase.co " +
        `(got ${url.length} characters${url.startsWith("http") ? "" : ", not starting with https://"}). Fix the GitHub secret and run again.`,
    );
  }
  return { url, key };
}

/** Ask the website to rebuild its pages now instead of waiting for the cache. */
async function revalidate() {
  const site = cleanEnv("SITE_URL");
  const secret = cleanEnv("REVALIDATE_SECRET");
  if (!site || !secret) return console.log("SITE_URL / REVALIDATE_SECRET not set — pages refresh on their 30 min cache instead.");
  try {
    const res = await fetch(`${site.replace(/\/$/, "")}/api/revalidate`, {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      signal: AbortSignal.timeout(20_000),
    });
    console.log(`revalidate: HTTP ${res.status}`);
  } catch (e) {
    console.warn("revalidate failed:", (e as Error).message);
  }
}

main().catch(async (e) => {
  console.error(e);
  await closeBrowser();
  process.exit(1);
});
