// Domain types — mirror supabase/schema.sql + migrations/002 (live_offers view shape).

export type DealType =
  | "bogo"
  | "bucket"
  | "combo"
  | "percentage_off"
  | "flat_off"
  | "free_item"
  | "free_delivery"
  | "card_offer";

export type CardType = "credit" | "debit" | "credit_debit" | "prepaid" | "wallet";

export type BrandCategory =
  | "fast_food"
  | "pizza"
  | "cafe"
  | "bakery"
  | "restaurant"
  | "dessert"
  | "supermarket"
  | "delivery_app";

export type Lang = "en" | "si";

export type SourceSlug = "kfc" | "pizza-hut" | "dominos" | "hnb" | "combank" | "boc" | "peoples" | "seylan" | "ntb" | "ndb" | "keells" | "cargills" | "sathosa" | "glomark";

export interface Brand {
  id: string;
  slug: string;
  name_en: string;
  name_si: string | null;
  category: BrandCategory;
  logo_url: string | null;
  brand_color: string;
}

export interface Bank {
  id: string;
  slug: string;
  name_en: string;
  name_si: string | null;
  short_name: string;
  brand_color: string;
}

export interface OfferBank extends Bank {
  card_type: CardType;
  discount_percent: number | null;
}

/** One live deal, as returned by the `live_offers` view. */
export interface Offer {
  id: string;
  source: SourceSlug;
  source_kind: "brand" | "bank";
  title_en: string;
  title_si: string | null;
  description_en: string | null;
  description_si: string | null;
  deal_type: DealType;
  original_price: number | null;
  offer_price: number | null;
  discount_percent: number | null;
  promo_code: string | null;
  /** Hotlinked from the official site. */
  image_url: string | null;
  /** The offer on the official site ("Order on KFC.lk"). */
  source_url: string;
  terms: string | null;
  valid_from: string | null;
  expires_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  is_pinned: boolean;
  save_count: number;
  share_count: number;
  /** Restaurant for bank offers outside our brand list (e.g. "Hilton Colombo"). */
  merchant_name: string | null;
  /** Supermarket aisle (groceries, snacks…); null for restaurant and bank offers. */
  item_category?: string | null;
  brand: Brand | null;
  banks: OfferBank[];
}

export interface SourceStatus {
  slug: SourceSlug;
  name: string;
  kind: "brand" | "bank";
  url: string;
  last_success_at: string | null;
  last_error: string | null;
}

export interface FeedData {
  offers: Offer[];
  sources: SourceStatus[];
  /** Most recent successful scrape across all sources. */
  updatedAt: string | null;
  demo: boolean;
}

export type PriceBucket = "all" | "under-1000" | "1000-3000" | "3000-6000" | "6000-plus";

export interface FeedFilters {
  query: string;
  brands: string[]; // brand slugs
  dealTypes: DealType[];
  banks: string[]; // bank slugs
  price: PriceBucket;
  card: CardFilter;
  /** Supermarket aisle (an ITEM_CATEGORIES key). */
  category?: string | null;
  /** Only offers that work with the visitor's saved cards. */
  mine: boolean;
}

/** One of the visitor's own cards, e.g. { bank: "hnb", card: "debit" }. */
export interface MyCard {
  bank: string;
  card: "credit" | "debit";
}

/** Which kind of bank card the visitor has. "credit_debit" offers match both. */
export type CardFilter = "all" | "credit" | "debit";

export const EMPTY_FILTERS: FeedFilters = { query: "", brands: [], dealTypes: [], banks: [], price: "all", card: "all", mine: false, category: null };
