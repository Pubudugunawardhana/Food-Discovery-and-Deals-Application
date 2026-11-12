import * as cheerio from "cheerio";
import type { Adapter, ScrapedOffer } from "../lib/types";
import { USER_AGENT, assertAllowed } from "../lib/http";
import { sathosaCategory } from "../lib/categories";

// The site only serves plain http (there is no https version).
const SITE = "http://www.lankasathosa.org";
// Names are in English on the default page (?lang=en only sets a cookie and redirects here).
const URL_ = `${SITE}/prices`;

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

    const fromPrices = ((was - now) / was) * 100;
    const savedText = card.find(".text-primary").first().text().match(/([\d.]+)\s*%/)?.[1];
    const stated = savedText ? Number(savedText) : null;
    // Their typos happen (e.g. "Rs. 3,140 → Rs. 2.00, Save 30 %"). When the prices
    // don't agree with the stated %, show only the % rather than a wrong price.
    const pricesWrong = stated !== null && Math.abs(fromPrices - stated) > 5;
    const pct = Math.round(stated ?? fromPrices);
    out.push({
      externalId: id,
      title: name,
      description: tab.toLowerCase() === "promotions" ? "Best price at Lanka Sathosa" : null,
      dealType: "percentage_off",
      offerPrice: pricesWrong ? null : now,
      originalPrice: pricesWrong ? null : was,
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

/**
 * The server is very slow (the 320 KB page can take a minute or more) and
 * sometimes cuts the page off mid-way: only a complete page is trusted. At most
 * 4 minutes in total, so a slow day never holds up the whole GitHub run.
 */
async function fetchWholePage(): Promise<string> {
  await assertAllowed(URL_);
  const deadline = Date.now() + 4 * 60_000;
  let why = "";
  for (let attempt = 1; Date.now() < deadline - 10_000; attempt++) {
    try {
      const res = await fetch(URL_, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
        signal: AbortSignal.timeout(Math.min(150_000, deadline - Date.now())),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (/<\/html>\s*$/i.test(html)) return html;
      why = `page cut off at ${Math.round(html.length / 1024)} KB`;
    } catch (e) {
      why = e instanceof Error ? e.message : String(e);
    }
    console.log(`    sathosa: attempt ${attempt} failed (${why}), trying again…`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`lankasathosa.org didn't send the full page within 4 min (${why}); nothing saved this time`);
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
