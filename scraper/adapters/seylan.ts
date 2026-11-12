import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { bankOffer, cardTypeFrom, clean, slugOf, tidyTitle } from "../lib/parse";
import { fetchText } from "../lib/http";

const URL_ = "https://www.seylan.lk/promotions/cards/dining";
const MAX_PAGES = 10;

/** Seylan's dining category is server-rendered, 6 offers per page (?page=2 …). */
export function parseSeylan(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();
  $(".promotion-item").each((_, el) => {
    const item = $(el);
    const url = item.find("a.new-promotion-btn").attr("href");
    const merchant = clean(item.find(".new-promotion-title").first().text());
    if (!url || !merchant || seen.has(url)) return;
    seen.add(url);
    const text = clean(item.find(".new-promotion-dis").first().text()).replace(/\.{3}$/, "");
    const valid = clean(item.find(".new-promotion-date").first().text());
    const tidy = merchant === merchant.toUpperCase() ? merchant.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : merchant;
    out.push(
      bankOffer({
        id: slugOf(url),
        bank: "seylan",
        title: text ? `${tidyTitle(text.replace(/\s+(for|with)\s+(all\s+)?(your\s+)?seylan.*$/i, ""))} at ${tidy}` : tidy,
        merchant: tidy,
        text,
        image: item.find("img.new-promotion-img").attr("src") ?? null,
        url,
        valid: valid || null,
        cardType: cardTypeFrom(text),
      }),
    );
  });
  return out;
}

/** Highest page number linked from the pagination. */
function lastPage(html: string) {
  const nums = [...html.matchAll(/promotions\/cards\/dining\?page=(\d+)/g)].map((m) => Number(m[1]));
  return Math.min(MAX_PAGES, Math.max(1, ...nums));
}

export const seylan: Adapter = {
  slug: "seylan",
  kind: "bank",
  url: URL_,
  fixture: "seylan.html",
  parseFixture: parseSeylan,
  scrape: async () => {
    const first = await fetchText(URL_);
    const pages = [first];
    for (let p = 2; p <= lastPage(first); p++) pages.push(await fetchText(`${URL_}?page=${p}`));
    return parseSeylan(pages.join("\n"));
  },
};
