import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { fetchText } from "../lib/http";
import { nameCategory } from "../lib/categories";

const SITE = "https://glomark.lk";
const URL_ = `${SITE}/deal-page`;

const money = (s: string | undefined) => {
  const n = Number((s ?? "").replace(/rs\.?|,|\s/gi, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
// Some names come double-encoded from their CMS ("â€“" for "–").
const tidy = (s: string | undefined) =>
  (s ?? "")
    .replace(/â€“|â€”/g, "–")
    .replace(/â€™|â€˜/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/**
 * glomark.lk/deal-page ("Best Deals") is server-rendered HTML: product cards
 * grouped under "25% OFF", "10% OFF", "5% OFF"… Each card has a red % badge,
 * the deal price (.clr-txt) and the normal price struck through (.promo-price).
 * Products repeat across the page, so the product id (/p/<id>) dedupes them.
 */
export function parseGlomark(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();

  $(".product-box").each((_, box) => {
    const card = $(box);
    const href = card.find('a[href*="/p/"]').first().attr("href") ?? "";
    const num = href.match(/\/p\/(\d+)/)?.[1];
    if (!num) return;
    const id = `glomark-${num}`;
    if (seen.has(id)) return;

    const name = tidy(card.find(".product-title").first().text()) || tidy(card.find("img").first().attr("alt")?.replace(/\s*-\s*in Sri Lanka$/i, ""));
    const now = money(card.find(".price .clr-txt").first().text());
    const was = money(card.find(".price .promo-price").first().text());
    if (!name || !now || !was || !(was > now)) return;
    seen.add(id);

    const fromPrices = ((was - now) / was) * 100;
    // The % badge sits next to the card, inside the same .item.
    const badge = card.closest(".item").find(".topleft-discount-rate").first().text().match(/(\d+(?:\.\d+)?)\s*%/)?.[1];
    const stated = badge ? Number(badge) : null;
    // If the badge and the prices disagree, trust the % and don't show a wrong price.
    const pricesWrong = stated !== null && Math.abs(fromPrices - stated) > 5;
    const pct = Math.round(stated ?? fromPrices);
    const img = card.find("img").first().attr("src");

    out.push({
      externalId: id,
      title: name,
      description: null,
      dealType: "percentage_off",
      offerPrice: pricesWrong ? null : now,
      originalPrice: pricesWrong ? null : was,
      discountPercent: pct > 0 ? pct : null,
      promoCode: null,
      imageUrl: img ? new URL(img, `${SITE}/`).href : null,
      sourceUrl: new URL(href, `${SITE}/`).href,
      terms: "Glomark price; online and in-store availability may differ.",
      validFrom: null,
      expiresAt: null,
      brandSlug: "glomark",
      merchantName: null,
      category: nameCategory(name),
      banks: [],
    });
  });
  return out;
}

/** The page is large (~14 MB): allow time, and only trust a complete page. */
async function fetchWholePage(): Promise<string> {
  const html = await fetchText(URL_, { headers: { Accept: "text/html" } }, 120_000);
  if (!/<\/html>\s*$/i.test(html)) throw new Error(`glomark.lk page cut off at ${Math.round(html.length / 1024)} KB; nothing saved this time`);
  return html;
}

export const glomark: Adapter = {
  slug: "glomark",
  kind: "brand",
  url: URL_,
  fixture: "glomark.html",
  parseFixture: parseGlomark,
  // Supermarket deals change weekly at most.
  minIntervalMinutes: 360,
  softFail: "Glomark's deal page is very large and sometimes times out; it is tried again on the next run.",
  scrape: async () => parseGlomark(await fetchWholePage()),
};
