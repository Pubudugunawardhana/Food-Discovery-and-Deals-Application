import type { Adapter, ScrapedOffer } from "../lib/types";
import { captureJsonAll } from "../lib/http";
import { keellsCategory } from "../lib/categories";

const SITE = "https://www.keellssuper.com";
/** Promotions page; its "View All Keells Deals" list loads 20 items per batch as you scroll. */
const PROMOS = `${SITE}/keells-promotions`;
/** Safety net only: Keells lists every promoted item (a few hundred to ~1,000). */
const MAX_ITEMS = 3000;

interface KItem {
  itemID: number;
  itemCode: string;
  name: string;
  longDescription: string | null;
  amount: number; // normal price
  imageUrl: string | null;
  isPromotionApplied: boolean;
  promotionDiscountValue: number; // rupees off per unit
  uom: string | null;
  departmentCode?: string | null;
  subDepartmentCode?: string | null;
}
interface KPromo {
  itemID: number;
  isNexusDeal: boolean;
  discountPercentage: number;
  isPercentagePromotion: boolean;
  discountValue: number;
}
interface KBatch {
  result: { itemDetailsList?: KItem[] | null; promotionItemDetailsList?: KPromo[] | null } | null;
}


/**
 * keellssuper.com is a client-side app: the page signs in as a guest and loads
 * "Keells Deals" from its own API in batches, so we scroll the real page and
 * read those responses (see captureJsonAll).
 */
export function parseKeells(input: string | KBatch[]): ScrapedOffer[] {
  const batches: KBatch[] = typeof input === "string" ? JSON.parse(input) : input;
  const promos = new Map<number, KPromo>();
  const items = new Map<number, KItem>();
  for (const b of batches) {
    for (const p of b.result?.promotionItemDetailsList ?? []) promos.set(p.itemID, p);
    for (const i of b.result?.itemDetailsList ?? []) items.set(i.itemID, i);
  }

  const offers: ScrapedOffer[] = [];
  for (const i of items.values()) {
    const promo = promos.get(i.itemID);
    const off = i.promotionDiscountValue > 0 ? i.promotionDiscountValue : promo && !promo.isPercentagePromotion ? promo.discountValue : 0;
    if (!i.isPromotionApplied || !(i.amount > 0) || !(off > 0) || off >= i.amount) continue;
    const price = Math.round(i.amount - off); // the site shows whole rupees (475 − 71.96 → Rs 403.00)
    const pct = promo?.isPercentagePromotion && promo.discountPercentage > 0 ? Math.round(promo.discountPercentage) : Math.round((off / i.amount) * 100);
    const nexus = !!promo?.isNexusDeal;
    const name = i.name.replace(/<\(>&<\)>/g, "&").replace(/\s+/g, " ").trim(); // site escapes "&" as "<(>&<)>"
    offers.push({
      externalId: `keells-${i.itemCode}`,
      title: name,
      description: nexus ? "Keells Nexus member price" : null,
      dealType: pct > 0 && promo?.isPercentagePromotion ? "percentage_off" : "flat_off",
      offerPrice: price,
      originalPrice: i.amount,
      discountPercent: pct > 0 ? pct : null,
      promoCode: null,
      imageUrl: i.imageUrl || null,
      sourceUrl: `${SITE}/productDetail?itemcode=${encodeURIComponent(i.itemCode)}`,
      terms: nexus ? "For Keells Nexus members. Price per unit; while stocks last." : "Price per unit; while stocks last.",
      validFrom: null,
      expiresAt: null,
      brandSlug: "keells",
      merchantName: null,
      banks: [],
      category: keellsCategory(i.departmentCode, i.subDepartmentCode, name),
    });
  }
  // Biggest discounts first (the cap is only a safety net).
  return offers.sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)).slice(0, MAX_ITEMS);
}

export const keells: Adapter = {
  slug: "keells",
  kind: "brand",
  url: PROMOS,
  fixture: "keells.json",
  parseFixture: parseKeells,
  minIntervalMinutes: 180,
  scrape: async () =>
    parseKeells(
      await captureJsonAll<KBatch>(PROMOS, /zebraliveback\.keellssuper\.com\/2\.0\/Web\/GetItemDetails\?/, {
        scroll: true,
        // Scroll to the end of the list (a short batch), nudging the page if a batch is slow.
        maxResponses: 300,
        idleMs: 10_000,
        timeoutMs: 180_000,
        // Batches hold 20 items; a shorter one is the end of the list.
        isLast: (b) => {
          const n = b.result?.itemDetailsList?.length;
          return n != null && n > 0 && n < 20;
        },
        // The full list only loads when you arrive from the promotions page, as a visitor does.
        prepare: async (page) => {
          const viewAll = page.getByText("View All Keells Deals").first();
          // The site is sometimes slow to start; reload once before giving up.
          try {
            await viewAll.waitFor({ timeout: 60_000 });
          } catch {
            await page.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
            await viewAll.waitFor({ timeout: 90_000 });
          }
          await viewAll.click();
        },
      }),
    ),
};
