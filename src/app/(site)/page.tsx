import { HomeView } from "@/components/views/HomeView";
import { getFeedData } from "@/lib/data";
import { BANKS, RESTAURANTS, SUPERMARKETS, isSupermarketOffer } from "@/lib/catalog";
import { sortOffers } from "@/lib/filters";

// Pages are rebuilt at most every 30 min; the scraper also triggers /api/revalidate after each run.
export const revalidate = 1800;

export default async function HomePage() {
  const data = await getFeedData();
  // The main feed is restaurant food deals; supermarket promotions get their own strip.
  const market = data.offers.filter(isSupermarketOffer);
  const restaurants = { ...data, offers: data.offers.filter((o) => !isSupermarketOffer(o)) };
  const stores = SUPERMARKETS.map((s) => ({ store: s, count: market.filter((o) => o.brand?.slug === s.slug).length }));
  return (
    <HomeView
      data={restaurants}
      brands={RESTAURANTS}
      banks={BANKS}
      market={{ top: sortOffers(market, "discount").slice(0, 12), stores, total: market.length }}
    />
  );
}
