"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CreditCard, ExternalLink } from "lucide-react";
import type { Bank, FeedFilters, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { BANK_SOURCE, SOURCES } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { DealExplorer } from "../DealExplorer";

/**
 * Bank offers page body: big bank filter tabs (All / HNB / ComBank) on top of
 * the normal deal explorer. The chosen bank is kept in the URL (?bank=hnb) so it
 * can be shared and old /bank/{slug} links land on the right tab.
 */
export function BankOffersView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const { lang } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const fromUrl = params.get("bank");
  const bank = banks.some((b) => b.slug === fromUrl) ? fromUrl : null;
  const [filters, setFilters] = useState<FeedFilters>(EMPTY_FILTERS);

  const pick = (slug: string | null) => router.replace(slug ? `${pathname}?bank=${slug}` : pathname, { scroll: false });

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of offers) for (const b of o.banks) c[b.slug] = (c[b.slug] ?? 0) + 1;
    return c;
  }, [offers]);
  const shown = bank ? offers.filter((o) => o.banks.some((b) => b.slug === bank)) : offers;
  const current = banks.find((b) => b.slug === bank);
  const source = current ? SOURCES[BANK_SOURCE[current.slug]] : null;

  const tabs = [
    { slug: null, label: lang === "si" ? "සියලු බැංකු" : "All banks", sub: banks.map((b) => b.short_name).join(" · "), color: "#E3262F", count: offers.length },
    ...banks.map((b) => ({ slug: b.slug, label: b.short_name, sub: b.name_en, color: b.brand_color, count: counts[b.slug] ?? 0 })),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="relative z-10 -mt-8 rounded-3xl bg-white p-2 shadow-card ring-1 ring-cocoa/5">
        <div role="tablist" aria-label={lang === "si" ? "බැංකුව තෝරන්න" : "Choose a bank"} className="grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map((t) => {
            const on = t.slug === bank;
            return (
              <button
                key={t.slug ?? "all"}
                role="tab"
                aria-selected={on}
                aria-label={`${t.label} · ${t.sub} (${t.count})`}
                onClick={() => pick(t.slug)}
                className={cn(
                  "relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-2 py-2.5 text-center transition active:scale-[0.98] sm:flex-row sm:gap-3 sm:px-3 sm:text-left",
                  on ? "bg-deal-red text-white shadow-badge" : "text-cocoa hover:bg-cream-200",
                )}
              >
                <span
                  className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[10px] font-black text-white", on && "ring-2 ring-white/70")}
                  style={{ background: t.color }}
                >
                  {t.slug ? t.label.slice(0, 4) : <CreditCard className="h-5 w-5" />}
                </span>
                <span className="w-full min-w-0 sm:flex-1">
                  <span className="block truncate text-sm font-extrabold">{t.label}</span>
                  <span className={cn("hidden truncate text-[11px] font-semibold sm:block", on ? "text-white/80" : "text-cocoa-500")}>{t.sub}</span>
                </span>
                <span className={cn("absolute right-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:static sm:px-2 sm:text-[11px]", on ? "bg-white/20" : "bg-cream-200 text-cocoa-500")}>{t.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {source && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-cocoa-500 hover:text-deal-red"
        >
          {lang === "si" ? `${source.site} හි සියලු දීමනා` : `All promotions on ${source.site}`} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      <DealExplorer offers={shown} brands={[]} banks={[]} filters={filters} onChange={setFilters} />
    </div>
  );
}
