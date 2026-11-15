import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { brandSlugFor, isStoreSlug, cardTypeFrom, detectDealType, parsePercent, parseValidTill } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.combank.lk/rewards-promotions";

/**
 * ComBank's promotions page is server-rendered. Food offers live under #food-restaurants;
 * from #supermarket we keep only card offers at the supermarkets we list (Keells, Cargills).
 */
export function parseComBank(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  $("#food-restaurants a.reward, #supermarket a.reward").each((_, el) => {
    const a = $(el);
    const store = a.closest("#supermarket").length > 0;
    const href = a.attr("href");
    const title = a.find("h3").first().text().replace(/\s+/g, " ").trim();
    if (!href || !title) return;
    const tag = a.find(".offer-tag").text().replace(/\s+/g, " ").trim();
    const valid = a.find(".valid-date").text().replace(/\s+/g, " ").trim();
    const image = a.find(".reward-image").attr("style")?.match(/url\(['"]?([^'")]+)['"]?\)/)?.[1] ?? null;
    const pct = parsePercent(tag) ?? parsePercent(title);
    const merchant = title.match(/\bat\s+(.+?)\s+with\s+combank/i)?.[1]?.replace(/^(the|your favourite)\s+/i, "") ?? null;
    const cardType = cardTypeFrom(title);
    const brandSlug = brandSlugFor(merchant ?? title);
    if (store && !isStoreSlug(brandSlug)) return;
    out.push({
      externalId: href.split("/").filter(Boolean).pop()!,
      title,
      description: [tag, valid].filter(Boolean).join(" · ") || null,
      dealType: detectDealType(`${tag} ${title}`, { bank: true }),
      offerPrice: null,
      originalPrice: null,
      discountPercent: pct,
      promoCode: null,
      imageUrl: image,
      sourceUrl: href,
      terms: valid || null,
      validFrom: null,
      expiresAt: parseValidTill(valid),
      brandSlug,
      merchantName: merchant && !/^restaurant/i.test(merchant) ? merchant : null,
      banks: [{ bankSlug: "commercial", cardType, discountPercent: pct }],
    });
  });
  return out;
}

export const comBank: Adapter = {
  slug: "combank",
  kind: "bank",
  url: URL_,
  fixture: "combank.html",
  parseFixture: parseComBank,
  // GitHub's (US) servers get "403 Forbidden" from this bank; it works from Sri Lanka.
  softFail: "Commercial Bank blocks GitHub's servers (HTTP 403); its offers are kept and it works from a Sri Lankan connection.",
  scrape: async () => parseComBank(await fetchText(URL_)),
};
