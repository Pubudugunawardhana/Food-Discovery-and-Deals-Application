import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { bankOffer, brandSlugFor, cardTypeFrom, clean, isStoreSlug, slugOf } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.nationstrust.com/promotions";

/**
 * Nations Trust lists every promotion on one server-rendered page; the category is a
 * class on each tile (`grid-item dining`). Supermarket tiles are kept only for Keells / Cargills. The tile title is short ("25% Savings"),
 * so the merchant is added to it. Card type is only spelled out on the detail page;
 * when the tile doesn't name it we assume credit (NTB dining offers are Amex /
 * Mastercard credit card offers, sometimes with a smaller debit discount).
 */
export function parseNtb(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();
  $(".grid-item.dining, .grid-item.supermarket").each((_, el) => {
    const tile = $(el);
    const url = tile.find("a[href]").attr("href");
    const merchant = clean(tile.find("h6").text());
    const deal = clean(tile.find("h5").text());
    if (!url || !deal || seen.has(url)) return;
    // Supermarket tiles: only card offers at the stores we list (Keells, Cargills).
    if (tile.hasClass("supermarket") && !isStoreSlug(brandSlugFor(merchant))) return;
    seen.add(url);
    const valid = clean(tile.find("small").text());
    const title = merchant ? `${deal.replace(/^./, (c) => c.toUpperCase())} at ${merchant}` : deal;
    out.push(
      bankOffer({
        id: slugOf(url),
        bank: "ntb",
        title,
        merchant,
        text: valid,
        image: tile.find("img").attr("src") ?? null,
        url,
        valid,
        cardType: cardTypeFrom(deal, "credit"),
      }),
    );
  });
  return out;
}

export const ntb: Adapter = {
  slug: "ntb",
  kind: "bank",
  url: URL_,
  fixture: "ntb.html",
  parseFixture: parseNtb,
  // GitHub's (US) servers get "403 Forbidden" from this bank; it works from Sri Lanka.
  softFail: "Nations Trust Bank blocks GitHub's servers (HTTP 403); its offers are kept and it works from a Sri Lankan connection.",
  scrape: async () => parseNtb(await fetchText(URL_)),
};
