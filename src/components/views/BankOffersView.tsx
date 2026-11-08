"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { usePathname, useSearchParams } from "next/navigation";
import type { Bank, CardFilter, FeedFilters, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { DealExplorer } from "../DealExplorer";

/**
 * Bank offers page: the same explorer as the brand pages, with quick chips for
 * Credit / Debit cards and each bank. ?bank=hnb&card=debit pre-selects them
 * (old /bank/{slug} links and the footer use this), and the URL follows the chips.
 */
export function BankOffersView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const pathname = usePathname();
  const { needsLogin } = useApp();
  const params = useSearchParams();
  const [filters, setFilters] = useState<FeedFilters>(() => {
    const bank = params.get("bank");
    const card = params.get("card");
    return {
      ...EMPTY_FILTERS,
      banks: banks.some((b) => b.slug === bank) ? [bank!] : [],
      card: card === "credit" || card === "debit" ? (card as CardFilter) : "all",
      mine: params.get("mine") === "1",
    };
  });

  const change = (f: FeedFilters) => {
    setFilters(f);
    const q = new URLSearchParams();
    if (f.banks.length === 1) q.set("bank", f.banks[0]);
    if (f.card !== "all") q.set("card", f.card);
    if (f.mine) q.set("mine", "1");
    window.history.replaceState(null, "", q.size ? `${pathname}?${q}` : pathname);
  };

  // "My cards" needs an account: drop a ?mine=1 from an old link once we know nobody is signed in.
  useEffect(() => {
    if (needsLogin && filters.mine) change({ ...filters, mine: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsLogin]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <DealExplorer offers={offers} brands={[]} banks={banks} filters={filters} onChange={change} bankChips />
    </div>
  );
}
