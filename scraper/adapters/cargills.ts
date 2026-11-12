import type { Adapter, ScrapedOffer } from "../lib/types";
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

export const cargills: Adapter = {
  slug: "cargills",
  kind: "brand",
  url: SITE,
  fixture: "cargills.json",
  parseFixture: parseCargills,
  minIntervalMinutes: 360,
  scrape: async () =>
    parseCargills(
      await captureJsonAll<CItem[]>(SITE + "/", /cargillsonline\.com\/Web\/GetMenuCategoryItemsPagingV3/, {
        prepare: async (page) => {
          const link = page.locator('a[href*="/Product/Deals-of-the-Month"]').first();
          await link.waitFor({ state: "attached", timeout: 60_000 });
          const href = await link.getAttribute("href");
          if (!href) throw new Error("Deals of the Month link not found on cargillsonline.com");
          await page.goto(new URL(href, SITE).toString(), { waitUntil: "domcontentloaded", timeout: 90_000 });
        },
      }),
    ),
};
