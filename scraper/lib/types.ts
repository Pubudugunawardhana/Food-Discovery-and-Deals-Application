import type { CardType, DealType, SourceSlug } from "../../src/lib/types";
import type { ItemCategory } from "../../src/lib/categories";

export type { SourceSlug };

/** One offer as read from an official site, before it is stored. */
export interface ScrapedOffer {
  /** Stable id from the source (menu id, coupon code, promo id, URL slug). */
  externalId: string;
  title: string;
  description: string | null;
  dealType: DealType;
  offerPrice: number | null;
  originalPrice: number | null;
  discountPercent: number | null;
  promoCode: string | null;
  imageUrl: string | null;
  /** Link to the offer on the official site ("Order on KFC.lk"). */
  sourceUrl: string;
  terms: string | null;
  validFrom: string | null; // ISO
  expiresAt: string | null; // ISO
  /** Brand slug when the offer is at one of our brands (also for bank offers at KFC etc.). */
  brandSlug: string | null;
  /** Restaurant name for bank offers at places outside our brand list. */
  merchantName: string | null;
  /** Bank card partners (bank sources always set this). */
  banks: { bankSlug: string; cardType: CardType; discountPercent: number | null }[];
  /** Supermarket aisle (Keells / Cargills items only). */
  category?: ItemCategory | null;
}

/**
 * Thrown by an adapter that reads from two places when only one worked (e.g.
 * Domino's banners came through but its coupons didn't). The offers it did get
 * are saved as usual; earlier offers for which `keep(externalId)` is true are
 * left alone instead of being counted as missing. The run only warns.
 */
export class PartialScrape extends Error {
  constructor(
    message: string,
    readonly offers: ScrapedOffer[],
    readonly keep: (externalId: string) => boolean,
  ) {
    super(message);
  }
}

/**
 * Thrown when the shop's own website is down or shows no products at all, so
 * there is nothing for us to fix. Earlier offers are kept and the run only warns.
 */
export class SiteUnavailable extends Error {}

export interface Adapter {
  slug: SourceSlug;
  kind: "brand" | "bank";
  /** Home page of the offers list, shown in the admin. */
  url: string;
  /** Live fetch from the official site. */
  scrape(): Promise<ScrapedOffer[]>;
  /** Parse a saved fixture (offline tests and demo snapshot). */
  parseFixture(raw: string): ScrapedOffer[];
  fixture: string;
  /** Check this source at most this often (default: every run). Supermarket promotions change weekly. */
  minIntervalMinutes?: number;
  /** Check only at these Sri Lankan hours (0–23), once each, even after a failure. */
  checkHours?: number[];
  /**
   * Known to fail from some places (e.g. GitHub's US servers). A failure is still
   * recorded (the admin shows the error, old offers are kept) but only warns,
   * so the run stays green. The text says why.
   */
  softFail?: string;
  /** Copy pictures into our Supabase Storage (the site's own image server is too slow / http-only). */
  mirrorImages?: boolean;
}
