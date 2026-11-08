import "server-only";
import type { Bank, Brand, DailyCollection } from "./types";
import { BANKS, BRANDS, buildMockCollections } from "./mockData";
import { getServerSupabase } from "./supabase/server";
import { todayInColombo } from "./format";

/** Published daily collections (newest first) with nested offers, brands and banks. */
export async function getFeed(limit = 60): Promise<DailyCollection[]> {
  const supabase = await getServerSupabase();
  if (!supabase) return buildMockCollections(todayInColombo());

  const { data, error } = await supabase
    .from("feed_collections")
    .select("*")
    .order("collection_date", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[getFeed] falling back to mock data:", error.message);
    return buildMockCollections(todayInColombo());
  }
  return (data ?? []).map((row) => ({
    ...row,
    offers: (row.offers ?? []).map((o: DailyCollection["offers"][number]) => ({
      ...o,
      original_price: o.original_price == null ? null : Number(o.original_price),
      offer_price: o.offer_price == null ? null : Number(o.offer_price),
    })),
  })) as DailyCollection[];
}

export async function getCatalog(): Promise<{ brands: Brand[]; banks: Bank[] }> {
  const supabase = await getServerSupabase();
  if (!supabase) return { brands: BRANDS, banks: BANKS };
  const [brands, banks] = await Promise.all([
    supabase.from("brands").select("id, slug, name_en, name_si, category, logo_url, brand_color").eq("is_active", true).order("name_en"),
    supabase.from("banks").select("id, slug, name_en, name_si, short_name, brand_color").eq("is_active", true).order("name_en"),
  ]);
  return {
    brands: (brands.data as Brand[] | null) ?? BRANDS,
    banks: (banks.data as Bank[] | null) ?? BANKS,
  };
}
