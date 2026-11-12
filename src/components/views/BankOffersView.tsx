"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import { usePathname, useSearchParams } from "next/navigation";
import type { Bank, CardFilter, FeedFilters, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { DealExplorer } from "../DealExplorer";

/**
 * Bank offers page: the same explorer as the brand pages, with quick chips for
 * Credit / Debit cards and each bank. ?bank=hnb&card=debit (or ?bank=hnb,ntb) pre-selects them
 * (old /bank/{slug} links and the footer use this), and the URL follows the chips.
 */
export function BankOffersView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const pathname = usePathname();
  const { needsLogin } = useApp();
  const params = useSearchParams();
  const fromUrl = () => {
    const wanted = (params.get("bank") ?? "").split(",");
    const card = params.get("card");
    return {
      banks: banks.filter((b) => wanted.includes(b.slug)).map((b) => b.slug),
      card: card === "credit" || card === "debit" ? (card as CardFilter) : ("all" as CardFilter),
      mine: params.get("mine") === "1",
    };
  };
  const [filters, setFilters] = useState<FeedFilters>(() => ({ ...EMPTY_FILTERS, ...fromUrl() }));

  // Follow links that change the query while we are already here (e.g. the header Bank offers menu).
  const urlKey = params.toString();
  const written = useRef(urlKey); // the query this page last wrote itself
  useEffect(() => {
    if (urlKey === written.current) return;
    written.current = urlKey;
    const u = fromUrl();
    setFilters((f) =>
      f.banks.join() === u.banks.join() && f.card === u.card && f.mine === u.mine ? f : { ...f, ...u },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  const change = (f: FeedFilters) => {
    setFilters(f);
    const q = new URLSearchParams();
    if (f.banks.length) q.set("bank", f.banks.join(","));
    if (f.card !== "all") q.set("card", f.card);
    if (f.mine) q.set("mine", "1");
    written.current = q.toString();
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
