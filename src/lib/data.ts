import "server-only";
import { cache } from "react";
import type { FeedData, Offer, SourceStatus } from "./types";
import { getServerSupabase } from "./supabase/server";
import snapshot from "../data/snapshot.json";

/** Offers collected by the scraper's last `npm run scrape:snapshot` (demo mode / fallback). */
function fromSnapshot(): FeedData {
  return snapshot as unknown as FeedData;
}

const num = (v: unknown) => (v == null ? null : Number(v));

/** All live offers + source health. Cached per request. */
export const getFeedData = cache(async (): Promise<FeedData> => {
  const supabase = await getServerSupabase();
  if (!supabase) return fromSnapshot();

  const [offers, sources] = await Promise.all([
    supabase.from("live_offers").select("*").limit(1000),
    supabase.from("sources").select("slug, name, kind, url, last_success_at, last_error").order("slug"),
  ]);
  if (offers.error || sources.error) {
    console.error("[getFeedData] falling back to snapshot:", offers.error?.message ?? sources.error?.message);
    return fromSnapshot();
  }

  const list = (offers.data ?? []).map((o) => ({
    ...o,
    original_price: num(o.original_price),
    offer_price: num(o.offer_price),
  })) as Offer[];
  const srcs = (sources.data ?? []) as SourceStatus[];
  const updatedAt = srcs.map((s) => s.last_success_at).filter(Boolean).sort().at(-1) ?? null;
  return { offers: list, sources: srcs, updatedAt, demo: false };
});

export async function getOffer(id: string): Promise<Offer | null> {
  const { offers } = await getFeedData();
  return offers.find((o) => o.id === id) ?? null;
}

