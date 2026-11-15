import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { bankOffer, cardTypeFrom, clean } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.boc.lk/personal-banking/card-offers/dining";

/** BOC's dining card offers page is server-rendered (`a.product` tiles). */
export function parseBoc(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();
  $("a.product[href*='/card-offers/dining/']").each((_, el) => {
    const a = $(el);
    const url = a.attr("href")!;
    const merchant = clean(a.find("h4").first().text());
    if (!merchant || seen.has(url)) return;
    seen.add(url);
    const badge = clean(a.find(".offer").text()).replace(/\*/g, "");
    const lines = a.find(".description p").map((_, p) => clean($(p).text())).get().filter(Boolean);
    const main = lines.find((l) => /%|off|free/i.test(l)) ?? lines[0] ?? "";
    const valid = clean(a.find(".highligh-box td").last().text());
    out.push(
      bankOffer({
        // ".../dining/mama-roma-cafe-restaurant/product" → "mama-roma-cafe-restaurant"
        id: url.split("/").slice(-2, -1)[0],
        bank: "boc",
        title: `${badge ? badge.replace(/^up to/i, "Up to") : main} at ${merchant}`,
        merchant,
        text: lines.join(" · "),
        image: a.find("img.offer-logo").attr("src") ?? null,
        url,
        valid,
        cardType: cardTypeFrom(lines.join(" ")),
      }),
    );
  });
  return out;
}

export const boc: Adapter = {
  slug: "boc",
  kind: "bank",
  url: URL_,
  fixture: "boc.html",
  parseFixture: parseBoc,
  // GitHub's (US) servers get "403 Forbidden" from this bank; it works from Sri Lanka.
  softFail: "Bank of Ceylon blocks GitHub's servers (HTTP 403); its offers are kept and it works from a Sri Lankan connection.",
  scrape: async () => parseBoc(await fetchText(URL_)),
};
