"use client";

import { useState } from "react";
import type { Bank, Brand, FeedFilters, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { DealExplorer } from "../DealExplorer";

/** Brand / bank page: the explorer pre-scoped to one brand's or bank's offers. */
export function ListingView({ offers, brands, banks, market = false }: { offers: Offer[]; brands: Brand[]; banks: Bank[]; market?: boolean }) {
  const [filters, setFilters] = useState<FeedFilters>(EMPTY_FILTERS);
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <DealExplorer offers={offers} brands={brands} banks={banks} filters={filters} onChange={setFilters} market={market} />
    </div>
  );
}
