import * as cheerio from "cheerio";
import type { CardType } from "../../src/lib/types";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { bankOffer, clean, slugOf } from "../lib/parse";
import { fetchText } from "../lib/http";

const BASE = "https://www.peoplesbank.lk/promotion-category/restaurants/";
/** People's Bank keeps separate restaurant lists for credit and debit cards. */
const LISTS: { cardType: CardType; url: string }[] = [
  { cardType: "credit", url: `${BASE}?cardType=credit_card` },
  { cardType: "debit", url: `${BASE}?cardType=debit_card` },
];

export function parsePeoplesPage(html: string, cardType: CardType): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  $("#offersGrid .offer-card, .promotions-grid .offer-card").each((_, el) => {
    const card = $(el);
    const url = card.find(".offer-image a[href], a[href*='/promotion/']").first().attr("href");
    if (!url) return;
    const merchant = clean(card.find(".promo-short").text());
    // "Colombo Steak House – 30% off – Credit"
    const full = clean(card.find(".calendar-btn").attr("data-title") ?? card.find("img").attr("alt"));
    const badge = clean(card.find(".discount-badge").text());
    const deal = full.split(/\s+[–-]\s+/).find((p) => /%|off|free|\d/i.test(p) && p !== merchant) ?? (badge ? `${badge} off` : "");
    const title = deal && merchant ? `${deal.replace(/^./, (c) => c.toUpperCase())} at ${merchant}` : full || merchant;
    if (!title) return;
    const valid = clean(card.find(".valid-date").text());
    const note = clean(card.find(".merchant-name").text().replace(/\.\.\.\s*See more/i, ""));
    out.push(
      bankOffer({
        id: slugOf(url),
        bank: "peoples",
        title,
        merchant,
        text: [note, valid].filter(Boolean).join(" · "),
        image: card.find(".offer-image img").attr("src") ?? null,
        url,
        valid,
        cardType,
      }),
    );
  });
  return out;
}

/** Fixture: `{ "credit": "<html>", "debit": "<html>" }` */
export function parsePeoples(raw: string): ScrapedOffer[] {
  const pages = JSON.parse(raw) as Record<string, string>;
  return LISTS.flatMap((l) => (pages[l.cardType] ? parsePeoplesPage(pages[l.cardType], l.cardType) : []));
}

export const peoples: Adapter = {
  slug: "peoples",
  kind: "bank",
  url: `${BASE}?cardType=credit_card`,
  fixture: "peoples.json",
  parseFixture: parsePeoples,
  scrape: async () => {
    const out: ScrapedOffer[] = [];
    for (const l of LISTS) out.push(...parsePeoplesPage(await fetchText(l.url), l.cardType));
    return out;
  },
};
