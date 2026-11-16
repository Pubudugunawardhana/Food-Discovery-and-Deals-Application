import type { CardType, DealType } from "../../src/lib/types";

/** "+  Rs. 3,990" / "LKR 3699" / "3990.0000" → 3990 */
export function parsePrice(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = String(text).replace(/,/g, "").match(/(?:rs\.?|lkr)?\s*(\d+(?:\.\d+)?)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** First "NN%" in the text → NN */
export function parsePercent(text: string | null | undefined): number | null {
  const m = text?.match(/(\d{1,2}(?:\.\d+)?)\s*%/);
  if (!m) return null;
  const n = Math.round(Number(m[1]));
  return n > 0 && n <= 100 ? n : null;
}

/** Classify an offer from its wording into the app's DealType. */
export function detectDealType(text: string, opts: { bank?: boolean } = {}): DealType {
  const t = text.toLowerCase();
  if (/\b(buy\s*(1|one)\b.*\bget\s*(1|one)\b.*free|bogo|1\s*\+\s*1|b1g1)/.test(t)) return "bogo";
  if (/free\s+delivery|delivery\s+free/.test(t)) return "free_delivery";
  if (/\bbucket\b|family|feast|party/.test(t) && !/%/.test(t)) return "bucket";
  if (/\bget\b.*\bfree\b|\bfree\b/.test(t)) return "free_item";
  if (opts.bank) return "card_offer";
  if (/%/.test(t)) return "percentage_off";
  if (/(rs\.?|lkr)\s*[\d,]+\s*off|[\d,]+\s*off\b/.test(t)) return "flat_off";
  if (/combo|meal|\+/.test(t)) return "combo";
  return "combo";
}

/** "… for Credit & Debit Cards" → credit_debit. `fallback` when the text names neither. */
export function cardTypeFrom(text: string, fallback: CardType = "credit_debit"): CardType {
  const t = text.toLowerCase();
  const credit = /credit/.test(t);
  const debit = /debit/.test(t);
  if (credit && debit) return "credit_debit";
  if (debit) return "debit";
  if (credit) return "credit";
  return fallback;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

/**
 * Last date in phrases like "Offer valid till 30th November 2026" or
 * "every Friday from 30th October to 25th December 2026" → end of that day, Sri Lanka time.
 */
export function parseValidTill(text: string | null | undefined): string | null {
  if (!text) return null;
  // "31st December 2026" and "December 31, 2026"
  const re =
    /(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*,?\s*(\d{4})?|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b,?\s*(\d{4})?/gi;
  let last: { d: number; m: number; y: number | null } | null = null;
  for (const m of text.matchAll(re)) {
    last = m[1]
      ? { d: Number(m[1]), m: MONTHS[m[2].slice(0, 3).toLowerCase()], y: m[3] ? Number(m[3]) : null }
      : { d: Number(m[5]), m: MONTHS[m[4].slice(0, 3).toLowerCase()], y: m[6] ? Number(m[6]) : null };
  }
  if (!last) return null;
  const year = last.y ?? new Date().getFullYear();
  return isoEndOfDay(`${year}-${pad(last.m)}-${pad(last.d)}`);
}

/** "2026-11-27" → "2026-11-27T23:59:00+05:30" */
export function isoEndOfDay(ymd: string | null | undefined): string | null {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}/.test(ymd)) return null;
  return `${ymd.slice(0, 10)}T23:59:00+05:30`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "6PCS H&C BUCKET+ZESTY HALF CHICKEN" → "6 Pcs H&C Bucket + Zesty Half Chicken" */
export function tidyTitle(raw: string): string {
  const s = raw.replace(/\s+/g, " ").replace(/\s*\+\s*/g, " + ").trim();
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .replace(/(\d+)\s*pcs?\b/g, "$1 Pcs")
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\bH&c\b/g, "H&C")
    .replace(/\bKfc\b/g, "KFC");
}

export function stripHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  const t = html
    .replace(/<(br|\/p|\/li)\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*/g, "\n")
    .trim();
  return t || null;
}

/** Collapse whitespace (including &nbsp;) into single spaces. */
export function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

/** Last path segment of a URL, used as a stable external id. */
export function slugOf(url: string): string {
  return url.split("?")[0].split("/").filter(Boolean).pop() ?? url;
}

/** A bank card offer with the fields every bank adapter fills the same way. */
export function bankOffer(o: {
  id: string;
  bank: string;
  title: string;
  merchant: string | null;
  text: string;
  image: string | null;
  url: string;
  valid: string | null;
  cardType: CardType;
  terms?: string | null;
}) {
  const pct = parsePercent(o.title) ?? parsePercent(o.text);
  return {
    externalId: o.id,
    title: o.title,
    description: o.text || null,
    dealType: detectDealType(`${o.title} ${o.text}`, { bank: true }),
    offerPrice: null,
    originalPrice: null,
    discountPercent: pct,
    promoCode: null,
    imageUrl: o.image,
    sourceUrl: o.url,
    terms: o.terms ?? o.valid ?? null,
    validFrom: null,
    expiresAt: parseValidTill(o.valid),
    brandSlug: brandSlugFor(`${o.merchant ?? ""} ${o.title}`),
    merchantName: o.merchant || null,
    banks: [{ bankSlug: o.bank, cardType: o.cardType, discountPercent: pct }],
  };
}

/** Map a merchant name to one of our brand slugs, if it is one. */
export function brandSlugFor(merchant: string): string | null {
  const m = merchant.toLowerCase();
  if (/\bkfc\b/.test(m)) return "kfc";
  if (/pizza\s*hut/.test(m)) return "pizza-hut";
  if (/domino/.test(m)) return "dominos";
  if (/keells/.test(m) && !/john\s+keells/.test(m)) return "keells"; // not John Keells hotels
  if (/cargills|food\s*city/.test(m)) return "cargills";
  if (/sathosa/.test(m)) return "sathosa";
  if (/glomark/.test(m)) return "glomark";
  return null;
}

/** Supermarkets we list; bank card offers there are kept for their store pages. */
export const isStoreSlug = (slug: string | null) => slug === "keells" || slug === "cargills" || slug === "sathosa" || slug === "glomark";
