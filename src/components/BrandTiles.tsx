"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Bank, Brand, Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { UI, one } from "@/lib/i18n";

const EMOJI: Record<string, string> = { kfc: "🍗", "pizza-hut": "🍕", dominos: "🛵", keells: "🛒", cargills: "🛍️", sathosa: "🧺", glomark: "🛍️" };

/** Home shortcuts: every restaurant, every supermarket, then bank offers. */
export function BrandTiles({
  brands,
  banks,
  offers,
  stores = [],
}: {
  brands: Brand[];
  banks: Bank[];
  offers: Offer[];
  /** Supermarkets and their offer counts (their offers are not in `offers`). */
  stores?: { store: Brand; count: number }[];
}) {
  const { lang } = useApp();
  const tiles = [
    ...brands.map((b) => ({
      href: `/brand/${b.slug}`,
      name: b.name_en,
      sub: lang === "si" ? b.name_si : null,
      color: b.brand_color,
      emoji: EMOJI[b.slug],
      count: offers.filter((o) => o.brand?.slug === b.slug).length,
      kind: lang === "si" ? "අවන්හල" : "Restaurant",
    })),
    ...stores.map(({ store: b, count }) => ({
      href: `/brand/${b.slug}`,
      name: b.name_en,
      sub: lang === "si" ? b.name_si : null,
      color: b.brand_color,
      emoji: EMOJI[b.slug] ?? "🛒",
      count,
      kind: lang === "si" ? "සුපර්මාර්කට්" : "Supermarket",
    })),
    {
      href: "/bank-offers",
      name: lang === "si" ? "බැංකු දීමනා" : "Bank offers",
      sub: lang === "si" ? `බැංකු ${banks.length}ක්` : `${banks.length} banks · credit & debit`,
      color: "#3B2314",
      emoji: "💳",
      count: offers.filter((o) => o.banks.length > 0).length,
      kind: lang === "si" ? "බැංකු කාඩ්පත්" : "Card offers",
    },
  ];

  return (
    <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 sm:px-6">
      <h2 className="sr-only">{one(UI.browseBrands, lang)}</h2>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6 sm:px-0">
        {tiles.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="group relative w-40 shrink-0 snap-start overflow-hidden rounded-2xl p-4 text-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-auto"
            style={{ background: `linear-gradient(140deg, ${t.color}, ${t.color}cc 55%, #24140a)` }}
          >
            <span className="absolute -bottom-3 -right-2 text-6xl opacity-90 transition duration-300 group-hover:scale-110 group-hover:-rotate-6">{t.emoji}</span>
            <div className="text-[10px] font-bold uppercase tracking-widest opacity-80">{t.kind}</div>
            <div className="mt-1 font-display text-xl leading-tight">{t.name}</div>
            {t.sub && <div className="truncate text-[11px] opacity-80">{t.sub}</div>}
            <div className="mt-6 flex items-center gap-1 text-xs font-bold">
              <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">
                {t.count} {lang === "si" ? "දීමනා" : t.count === 1 ? "deal" : "deals"}
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
