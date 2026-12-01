import { SiteUnavailable, type Adapter, type ScrapedOffer } from "../lib/types";
import { captureJsonAll } from "../lib/http";
import { parsePercent } from "../lib/parse";
import { cargillsCategory } from "../lib/categories";

const SITE = "https://cargillsonline.com";
const MAX_ITEMS = 400;

interface CItem {
  Id: number;
  SKUCODE: string;
  ItemName: string;
  WebImage: string | null;
  ItemImage: string | null;
  UnitSize: number | null;
  UOM: string | null;
  Price: string; // offer price, e.g. "360.00"
  Mrp: string; // normal price
  DiscountAmount: string | null; // "25.00%" or "Rs. 175.00"
  EnId: string;
  CategoryCode?: string | null;
}

const slug = (s: string) =>
  s
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * cargillsonline.com is an AngularJS app. Its "Deals of the Month" collection
 * returns every item in one response (GetMenuCategoryItemsPagingV3). The
 * collection's link carries ids that change, so we follow it from the home page.
 */
export function parseCargills(input: string | CItem[] | CItem[][]): ScrapedOffer[] {
  const raw = typeof input === "string" ? JSON.parse(input) : input;
  const list: CItem[] = Array.isArray(raw[0]) ? (raw as CItem[][]).flat() : (raw as CItem[]);
  const seen = new Set<string>();
  const offers: ScrapedOffer[] = [];
  for (const i of list) {
    const price = Number(i.Price);
    const mrp = Number(i.Mrp);
    if (!i.SKUCODE || seen.has(i.SKUCODE) || !(price > 0) || !(mrp > price)) continue;
    seen.add(i.SKUCODE);
    const pct = parsePercent(i.DiscountAmount) ?? Math.round(((mrp - price) / mrp) * 100);
    const size = i.UnitSize && i.UOM ? ` ${i.UnitSize}${i.UOM}` : "";
    const name = i.ItemName.trim();
    const img = i.WebImage || i.ItemImage;
    offers.push({
      externalId: `cargills-${i.SKUCODE}`,
      title: size && !name.toLowerCase().includes(size.trim().toLowerCase()) ? `${name}${size}` : name,
      description: null,
      dealType: /%/.test(i.DiscountAmount ?? "") ? "percentage_off" : "flat_off",
      offerPrice: price,
      originalPrice: mrp,
      discountPercent: pct > 0 ? Math.round(pct) : null,
      promoCode: null,
      imageUrl: img ? `${SITE}${encodeURI(img.startsWith("/") ? img : `/${img}`)}` : null,
      sourceUrl: `${SITE}/ProductDetails/Deals-of-the-Month/${slug(name)}?ID=${encodeURIComponent(i.EnId)}`,
      terms: "Cargills Online price; while stocks last.",
      validFrom: null,
      expiresAt: null,
      brandSlug: "cargills",
      category: cargillsCategory(i.CategoryCode, name),
      merchantName: null,
      banks: [],
    });
  }
  return offers.sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)).slice(0, MAX_ITEMS);
}

/** Category pages that aren't food or groceries (the site lists food deals). */
const SKIP_CATEGORIES = /Fashion|Auto-Care|Stationery|D%C3%A9cor|Décor|Decor|Party-Shop/i;

/** True for Cargills' "No Products Found" placeholder row. */
const isPlaceholder = (i: CItem) => !i.SKUCODE && !Number(i.Price);

/**
 * Reads the "Deals of the Month" collection when the home page links it. Cargills
 * removes it for a while when the month changes, so without it every grocery
 * category page is read instead and the items priced below normal are kept.
 */
async function scrapeCargills(): Promise<ScrapedOffer[]> {
  let via = "Deals of the Month";
  const pages = await captureJsonAll<CItem[]>(SITE + "/", /cargillsonline\.com\/Web\/GetMenuCategoryItemsPagingV3/, {
    timeoutMs: 60_000,
    prepare: async (page) => {
      const deals = page.locator('a[href*="/Product/Deals-of-the-Month"]').first();
      const found = await deals
        .waitFor({ state: "attached", timeout: 20_000 })
        .then(() => true)
        .catch(() => false);
      const href = found ? await deals.getAttribute("href") : null;
      if (href) {
        await page.goto(new URL(href, SITE).toString(), { waitUntil: "domcontentloaded", timeout: 90_000 });
        return;
      }
      via = "category pages";
      const links = await page.$$eval('a[href*="/Product/"][href*="IC="]', (as) => [
        ...new Set(as.map((a) => a.getAttribute("href") ?? "").filter((h) => h && !h.includes("{{"))),
      ]);
      const categories = links.filter((h) => !SKIP_CATEGORIES.test(h.replace(/\?.*/, "")));
      if (!categories.length) throw new SiteUnavailable("cargillsonline.com shows no categories right now");
      let opened = 0;
      const deadline = Date.now() + 5 * 60_000; // leave time for the other sources
      for (const [n, h] of categories.entries()) {
        // The first three all failing means the site is down: don't wait through the rest.
        if (Date.now() > deadline || (n === 3 && !opened)) break;
        // One page at a time, like a shopper: each page loads its whole list in one response.
        // A slow page is skipped rather than failing the whole store.
        const list = page.waitForResponse(/GetMenuCategoryItemsPagingV3/, { timeout: 30_000 }).catch(() => null);
        await page.goto(new URL(h, SITE).toString(), { waitUntil: "commit", timeout: 30_000 }).catch(() => null);
        if (await list) opened++;
        await page.waitForTimeout(1_000);
      }
      if (!opened) throw new SiteUnavailable("cargillsonline.com category pages didn't load");
    },
  });
  const items = pages.flat();
  const offers = parseCargills(items);
  if (!offers.length && items.every(isPlaceholder)) {
    throw new SiteUnavailable(`cargillsonline.com shows "No Products Found" on its ${via} right now`);
  }
  return offers;
}

export const cargills: Adapter = {
  slug: "cargills",
  kind: "brand",
  url: SITE,
  fixture: "cargills.json",
  parseFixture: parseCargills,
  minIntervalMinutes: 180,
  scrape: scrapeCargills,
};
