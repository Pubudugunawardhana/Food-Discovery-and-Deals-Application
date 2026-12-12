import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { detectDealType, parsePrice, tidyTitle } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.kfc.lk/menu/promotions";

/** kfc.lk renders promotions server-side: one `.itemContainer` per offer. */
export function parseKfc(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  $(".itemContainer").each((_, el) => {
    const item = $(el);
    const btn = item.find("[data-main-menu]").first();
    const id = btn.attr("data-main-menu");
    const rawTitle = btn.attr("data-main-menu-name") || item.find("img").attr("alt") || item.find(".menu-item-desc").attr("title");
    if (!id || !rawTitle) return;
    const title = tidyTitle(rawTitle);
    out.push({
      externalId: id,
      title,
      description: null,
      dealType: detectDealType(title),
      offerPrice: parsePrice(btn.attr("data-price")) ?? parsePrice(item.find(".price").first().text()),
      originalPrice: null,
      discountPercent: null,
      promoCode: null,
      imageUrl: item.find("img").attr("src") ?? null,
      sourceUrl: URL_,
      terms: null,
      validFrom: null,
      expiresAt: null,
      brandSlug: "kfc",
      merchantName: null,
      banks: [],
    });
  });
  return out;
}

export const kfc: Adapter = {
  slug: "kfc",
  kind: "brand",
  url: URL_,
  // Twice a day is enough: KFC's new offers appeared between about 10:00 and noon
  // (Nov 2026 scrape_runs). 12:00 catches those, 18:00 anything later.
  checkHours: [12, 18],
  fixture: "kfc.html",
  parseFixture: parseKfc,
  scrape: async () => parseKfc(await fetchText(URL_)),
};
