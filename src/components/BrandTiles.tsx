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
      {/* Phones: a 2-column grid, so every tile is visible without sideways swiping. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t, n) => (
          <Link
            key={t.href}
            href={t.href}
            className={`group relative min-w-0 overflow-hidden rounded-2xl p-3.5 text-white shadow-card transition duration-300 sm:p-4 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-lift ${
              n === tiles.length - 1 && tiles.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""
            }`}
            style={{ background: `linear-gradient(140deg, ${t.color}, ${t.color}cc 55%, #24140a)` }}
          >
            <span className="pointer-events-none absolute -bottom-3 -right-2 text-5xl opacity-90 transition duration-300 sm:text-6xl [@media(hover:hover)]:group-hover:-rotate-6 [@media(hover:hover)]:group-hover:scale-110">{t.emoji}</span>
            <div className="truncate text-[10px] font-bold uppercase tracking-widest opacity-80">{t.kind}</div>
            <div className="mt-1 truncate font-display text-lg leading-tight sm:overflow-visible sm:whitespace-normal sm:text-xl">{t.name}</div>
            {t.sub && <div className="truncate text-[11px] opacity-80">{t.sub}</div>}
            <div className="mt-4 flex items-center gap-1 text-xs font-bold sm:mt-6">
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
