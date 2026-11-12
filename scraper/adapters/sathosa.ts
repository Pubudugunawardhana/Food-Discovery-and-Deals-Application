import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { fetchText } from "../lib/http";
import { sathosaCategory } from "../lib/categories";

// The site only serves plain http (there is no https version).
const SITE = "http://www.lankasathosa.org";
const URL_ = `${SITE}/prices?lang=en`;

const money = (s: string | undefined) => {
  const n = Number((s ?? "").replace(/rs\.?|,|\s/gi, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const tidy = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/**
 * lankasathosa.org/prices is plain server-rendered HTML with two tabs:
 *  - "Promotions" (#promotions): BEST PRICE cards (normal price struck through, offer price)
 *  - "Price Off" (#priceoff): OFF % cards (normal price, offer price, "Save 10.00 %")
 * Each item's picture has a numeric file name, which is its stable id.
 */
export function parseSathosa(html: string): ScrapedOffer[] {
  const $ = cheerio.load(html);
  const out: ScrapedOffer[] = [];
  const seen = new Set<string>();

  $("#promotions img, #priceoff img").each((_, img) => {
    const src = $(img).attr("src") ?? "";
    const m = src.match(/uploads\/(promotions|priceoff)\/(\d+)\.\w+$/i);
    if (!m) return;
    const [, tab, num] = m;
    const id = `sathosa-${tab.toLowerCase()}-${num}`;
    if (seen.has(id)) return;

    // The card that holds this picture: its prices and name.
    const card = $(img).closest(".team-item, article");
    const was = money(card.find(".text-danger").first().text());
    const now = money(card.find(".text-success").first().text());
    const name = tidy(card.find("h5, h2").first().text()) || tidy($(img).attr("alt"));
    if (!name || !now || !was || !(was > now)) return;
    seen.add(id);

    const saved = card.find(".text-primary").first().text().match(/([\d.]+)\s*%/)?.[1];
    const pct = Math.round(saved ? Number(saved) : ((was - now) / was) * 100);
    out.push({
      externalId: id,
      title: name,
      description: tab.toLowerCase() === "promotions" ? "Best price at Lanka Sathosa" : null,
      dealType: "percentage_off",
      offerPrice: now,
      originalPrice: was,
      discountPercent: pct > 0 ? pct : null,
      promoCode: null,
      imageUrl: new URL(src, `${SITE}/`).href,
      sourceUrl: `${SITE}/prices`,
      terms: "Lanka Sathosa outlet price; while stocks last.",
      validFrom: null,
      expiresAt: null,
      brandSlug: "sathosa",
      merchantName: null,
      category: sathosaCategory(name),
      banks: [],
    });
  });
  return out;
}

/** The server is slow and sometimes cuts the page off mid-way: only trust a complete page. */
async function fetchWholePage(): Promise<string> {
  let last = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    last = await fetchText(URL_, {}, 90_000);
    if (/<\/html>\s*$/i.test(last)) return last;
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`page came back incomplete 3 times (${Math.round(last.length / 1024)} KB), nothing saved this time`);
}

export const sathosa: Adapter = {
  slug: "sathosa",
  kind: "brand",
  url: `${SITE}/prices`,
  fixture: "sathosa.html",
  parseFixture: parseSathosa,
  // Promotions change weekly at most.
  minIntervalMinutes: 360,
  // Their server is slow and often times out; a failed check keeps the old items and retries next run.
  softFail: "Lanka Sathosa's website is slow and sometimes times out; it is tried again on the next run.",
  // Its pictures are big, slow and http-only: keep our own https copies.
  mirrorImages: true,
  scrape: async () => parseSathosa(await fetchWholePage()),
};
