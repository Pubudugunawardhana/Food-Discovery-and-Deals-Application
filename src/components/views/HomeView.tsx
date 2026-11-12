"use client";

import { useMemo, useState } from "react";
import type { Bank, Brand, FeedData, FeedFilters } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { featuredOffers } from "@/lib/filters";
import { Hero } from "../Hero";
import { BrandTiles } from "../BrandTiles";
import { DealExplorer } from "../DealExplorer";
import { SupermarketStrip, type MarketSummary } from "../SupermarketStrip";

export function HomeView({ data, brands, banks, market }: { data: FeedData; brands: Brand[]; banks: Bank[]; market: MarketSummary }) {
  const [filters, setFilters] = useState<FeedFilters>(EMPTY_FILTERS);
  const featured = useMemo(() => featuredOffers(data.offers), [data.offers]);

  return (
    <>
      <Hero
        featured={featured}
        total={data.offers.length + market.total}
        updatedAt={data.updatedAt}
        query={filters.query}
        onQuery={(query) => setFilters((f) => ({ ...f, query }))}
      />
      <BrandTiles brands={brands} banks={banks} offers={data.offers} stores={market.stores} />
      <SupermarketStrip market={market} sources={data.sources} />
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <DealExplorer offers={data.offers} brands={brands} banks={banks} filters={filters} onChange={setFilters} sectioned toolbar={false} sources={data.sources} />
      </div>
    </>
  );
}
