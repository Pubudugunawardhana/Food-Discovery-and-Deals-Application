import * as cheerio from "cheerio";
import { PartialScrape, type Adapter, type ScrapedOffer } from "../lib/types";
import { detectDealType, parsePercent, stripHtml } from "../lib/parse";
import { captureJson, fetchText } from "../lib/http";

const URL_ = "https://pizzaonline.dominoslk.com/offers";

interface DomCoupon {
  couponCode: string | null;
  description: string | null;
  metaData?: { name?: string | null; description?: string | null; bannerURL?: string[] | null };
  termsAndCondition?: { details?: string | null } | null;
  expiryTimer?: { endTime?: number | string | null } | null;
}
interface DomResponse {
  coupons: { category: string; data: DomCoupon[] }[];
}

/** Domino's LK runs on the Jubilant platform: its offers page calls `aggregateOffers`. */
export function parseDominos(json: string | DomResponse): ScrapedOffer[] {
  const res: DomResponse = typeof json === "string" ? JSON.parse(json) : json;
  const seen = new Set<string>();
  const out: ScrapedOffer[] = [];
  for (const group of res.coupons ?? []) {
    for (const c of group.data ?? []) {
      if (!c.couponCode || seen.has(c.couponCode)) continue;
      seen.add(c.couponCode);
      const name = (c.metaData?.name || c.couponCode).trim();
      const desc = (c.description || c.metaData?.description || "").trim();
      const text = `${name} ${desc}`;
      const terms = stripHtml(c.termsAndCondition?.details);
      const pct = parsePercent(text);
      const flat = /(\d[\d,]*)\s*off/i.test(text);
      const minSpend = terms?.match(/minimum of\s*(?:rs\.?|lkr)\s*([\d,]+)/i)?.[1];
      const end = c.expiryTimer?.endTime;
      out.push({
        externalId: c.couponCode,
        title: desc.length > name.length ? desc : name,
        description: minSpend ? `Min. order Rs. ${minSpend}` : desc && desc !== name ? name : null,
        dealType: pct ? "percentage_off" : flat ? "flat_off" : detectDealType(text),
        offerPrice: null,
        originalPrice: null,
        discountPercent: pct,
        promoCode: c.couponCode,
        imageUrl: c.metaData?.bannerURL?.[0] ?? null,
        sourceUrl: URL_,
        terms,
        validFrom: null,
        expiresAt: end ? new Date(end).toISOString() : null,
        brandSlug: "dominos",
        merchantName: null,
        banks: [],
      });
    }
  }
  return out;
}

const HOME = "https://pizzaonline.dominoslk.com/";
const BANNER_PREFIX = "banner-";

/** Words from an image file name: "Party_Pack_1_Resize_2025…png" → "Party Pack". */
function nameFromFile(url: string): string {
  const base = decodeURIComponent(url.split("/").pop() ?? "")
    .replace(/\.\w+$/, "")
    .replace(/(_+20\d{10,})+$/, "");
  return base
    .split(/_+/)
    .filter((w) => w && !/^(\d+x\d+|\d+|resize|top|home|banners?)$/i.test(w))
    .join(" ")
    .trim();
}

/**
 * The home page's picture banners (e.g. "3 Cheese Burst Rs. 1199"). They are in
 * the server-rendered HTML, so no browser is needed. The price is only in the
 * picture; the title comes from the menu section the banner opens.
 */
export function parseDominosBanners(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const readJson = (sel: string) => {
    try {
      return JSON.parse($(sel).first().attr("data-results") ?? "null");
    } catch {
      return null;
    }
  };
  // Menu section id → name ("84" → "3 Cheese"), from the "What are you craving for?" row.
  const sections = new Map<string, string>();
  for (const group of readJson("horizontal-banner-with-text") ?? [])
    for (const c of group?.data ?? []) for (const l of c.links ?? []) if (l.href && c.title) sections.set(String(l.href), String(c.title).trim());

  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();
  $("horizontal-banners").each((_, el) => {
    let list: { imageUrl?: string; links?: { action?: string; href?: string }[] }[] = [];
    try {
      list = JSON.parse($(el).attr("data-results") ?? "[]") ?? [];
    } catch {
      return;
    }
    for (const b of Array.isArray(list) ? list : []) {
      if (!b.imageUrl) continue;
      const href = b.links?.find((l) => l.action === "menu")?.href ?? "";
      const fileName = nameFromFile(b.imageUrl);
      // Stable id: Domino's re-uploads the same banner with a longer file name each time.
      const id = `${BANNER_PREFIX}${href || "x"}-${fileName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const name = sections.get(href) || fileName || "Pizza";
      out.push({
        externalId: id,
        title: `${name} deal`,
        description: "Price and details are on the picture. Tap through to order on Domino's.",
        dealType: detectDealType(name),
        offerPrice: null,
        originalPrice: null,
        discountPercent: null,
        promoCode: null,
        imageUrl: b.imageUrl,
        sourceUrl: HOME,
        terms: null,
        validFrom: null,
        expiresAt: null,
        brandSlug: "dominos",
        merchantName: null,
        banks: [],
      });
    }
  });
  return out;
}

/** Coupons (needs a real browser) + home banners (plain HTML). Either one may fail on its own. */
async function scrapeDominos(): Promise<ScrapedOffer[]> {
  const [coupons, banners] = await Promise.allSettled([
    captureJson<DomResponse>(URL_, /apis\.dominoslk\.com\/.*aggregateOffers/).then(parseDominos),
    fetchText(HOME).then(parseDominosBanners),
  ]);
  const ok = (r: PromiseSettledResult<ScrapedOffer[]>) => (r.status === "fulfilled" ? r.value : []);
  const why = (r: PromiseSettledResult<ScrapedOffer[]>) =>
    r.status === "rejected" ? (r.reason instanceof Error ? r.reason.message : String(r.reason)) : "0 found";
  const c = ok(coupons);
  const b = ok(banners);
  if (c.length && b.length) return [...c, ...b];
  if (!c.length && !b.length) throw new Error(`coupons: ${why(coupons)}; banners: ${why(banners)}`);
  // Only one half worked: save it, and keep the other half from earlier runs.
  if (!c.length) throw new PartialScrape(`Coupons not read (${why(coupons)}).`, b, (id) => !id.startsWith(BANNER_PREFIX));
  throw new PartialScrape(`Banners not read (${why(banners)}).`, c, (id) => id.startsWith(BANNER_PREFIX));
}

export const dominos: Adapter = {
  slug: "dominos",
  kind: "brand",
  url: URL_,
  fixture: "dominos-offers.json",
  parseFixture: parseDominos,
  // Works from Sri Lanka, but the site doesn't send its offers to GitHub's US runners.
  softFail: "Domino's doesn't send its offers to GitHub's (US) servers; it works from Sri Lanka.",
  scrape: scrapeDominos,
};
