"use client";

import Link from "next/link";
import { ArrowRight, ShoppingCart } from "lucide-react";
import type { Brand, Offer, SourceStatus } from "@/lib/types";
import { Freshness, SUPERMARKET_SOURCES } from "./Freshness";
import { useApp } from "@/lib/store";
import { DealCard } from "./DealCard";

export interface MarketSummary {
  top: Offer[];
  stores: { store: Brand; count: number }[];
  total: number;
}

/** Home page strip: biggest supermarket discounts, with links to each store's page. */
export function SupermarketStrip({ market, sources = [] }: { market: MarketSummary; sources?: SourceStatus[] }) {
  const { lang } = useApp();
  const si = lang === "si";
  if (!market.total) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#0B8B44] text-white shadow-badge">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl tracking-tight text-cocoa">{si ? "සුපර්මාර්කට් දීමනා" : "Supermarket deals"}</h2>
            <p className="text-sm text-cocoa-500">
              {si ? `ලොකුම වට්ටම් · දීමනා ${market.total}ක්` : `Biggest discounts right now · ${market.total} offers`}
            </p>
            <Freshness sources={sources} only={SUPERMARKET_SOURCES} className="mt-1" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {market.stores.map(({ store, count }) => (
            <Link
              key={store.slug}
              href={`/brand/${store.slug}`}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-extrabold text-white shadow-sm transition hover:brightness-110"
              style={{ background: store.brand_color }}
            >
              {store.name_en} · {count}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
        </div>
      </div>

      <div className="no-scrollbar -mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {market.top.map((o, i) => (
          <div key={o.id} className="w-[230px] shrink-0 snap-start sm:w-[270px]">
            <DealCard offer={o} index={i} vertical />
          </div>
        ))}
      </div>
    </section>
  );
}
