import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { bankOffer, cardTypeFrom, clean, slugOf } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.ndbbank.com/cards/card-offers/restaurants-pubs";

/** NDB's "Restaurants & Pubs" offers page is server-rendered. */
export function parseNdb(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();
  $("a[href*='/offer-details/']").each((_, el) => {
    const a = $(el);
    const card = a.find(".offer-card");
    const href = a.attr("href");
    const title = clean(card.find("h5").text());
    if (!href || !title || seen.has(href)) return;
    seen.add(href);
    const url = new URL(href, "https://www.ndbbank.com").toString();
    const merchant = clean(card.find("p.card-title").first().text());
    const cards = clean(card.find("p.text-muted").first().text());
    const valid = clean(card.find(".offer-date").text());
    out.push(
      bankOffer({
        id: slugOf(url),
        bank: "ndb",
        title: merchant ? `${title} at ${merchant}` : title,
        merchant,
        text: [cards, valid].filter(Boolean).join(" · "),
        image: card.find("img.card-img-top").first().attr("src")?.trim() ?? null,
        url,
        valid,
        cardType: cardTypeFrom(`${cards} ${title}`),
      }),
    );
  });
  return out;
}

export const ndb: Adapter = {
  slug: "ndb",
  kind: "bank",
  url: URL_,
  fixture: "ndb.html",
  parseFixture: parseNdb,
  scrape: async () => parseNdb(await fetchText(URL_)),
};
