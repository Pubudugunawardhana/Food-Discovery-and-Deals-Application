// Domain types — mirror supabase/schema.sql (feed_collections view shape).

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

export type CoverTheme = "sunset" | "chilli" | "mango" | "night";

export type Lang = "en" | "si" | "both";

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

export interface Offer {
  id: string;
  position: number;
  title_en: string;
  title_si: string | null;
  description_en: string | null;
  description_si: string | null;
  deal_type: DealType;
  original_price: number | null;
  offer_price: number | null;
  discount_percent: number | null;
  promo_code: string | null;
  /** Empty string = render the built-in designed flyer (prototype / no upload yet). */
  flyer_image_url: string;
  terms: string | null;
  valid_from: string;
  expires_at: string | null;
  like_count: number;
  save_count: number;
  comment_count: number;
  share_count: number;
  brand: Brand;
  banks: OfferBank[];
}

export interface DailyCollection {
  id: string;
  collection_date: string; // YYYY-MM-DD (Asia/Colombo)
  title_en: string;
  title_si: string | null;
  cover_image_url: string | null;
  cover_theme: CoverTheme;
  view_count: number;
  offers: Offer[];
}

export type PriceBucket = "all" | "under-1000" | "1000-3000" | "3000-6000" | "6000-plus";

export interface FeedFilters {
  query: string;
  brands: string[]; // brand slugs
  dealTypes: DealType[];
  banks: string[]; // bank slugs
  price: PriceBucket;
}

export const EMPTY_FILTERS: FeedFilters = { query: "", brands: [], dealTypes: [], banks: [], price: "all" };
