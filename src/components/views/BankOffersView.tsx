"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CreditCard, ExternalLink, Landmark, Wallet } from "lucide-react";
import type { Bank, CardFilter, FeedFilters, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { BANK_SOURCE, SOURCES, bankCode } from "@/lib/catalog";
import { cardMatches } from "@/lib/filters";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { DealExplorer } from "../DealExplorer";

const CARDS: CardFilter[] = ["all", "credit", "debit"];

/**
 * Bank offers page body: bank tiles + a credit / debit switch on top of the
 * normal deal explorer. Both choices live in the URL (?bank=hnb&card=debit),
 * so a filtered view can be shared and old /bank/{slug} links land on the right tile.
 */
export function BankOffersView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const { lang } = useApp();
  const si = lang === "si";
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const bank = banks.some((b) => b.slug === params.get("bank")) ? params.get("bank") : null;
  const card = (CARDS as string[]).includes(params.get("card") ?? "") ? (params.get("card") as CardFilter) : "all";
  const [filters, setFilters] = useState<FeedFilters>(EMPTY_FILTERS);

  const go = (next: { bank?: string | null; card?: CardFilter }) => {
    const q = new URLSearchParams();
    const b = next.bank !== undefined ? next.bank : bank;
    const c = next.card ?? card;
    if (b) q.set("bank", b);
    if (c !== "all") q.set("card", c);
    router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  // Counts follow the card switch, so "HNB 5" means 5 HNB offers for debit cards.
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const o of offers) {
      if (cardMatches(o, card)) c.all++;
      for (const b of banks) if (cardMatches(o, card, b.slug)) c[b.slug] = (c[b.slug] ?? 0) + 1;
    }
    return c;
  }, [offers, banks, card]);
  const cardCounts = useMemo(
    () => Object.fromEntries(CARDS.map((k) => [k, offers.filter((o) => cardMatches(o, k, bank)).length])),
    [offers, bank],
  );
  const shown = offers.filter((o) => cardMatches(o, card, bank));
  const current = banks.find((b) => b.slug === bank);
  const source = current ? SOURCES[BANK_SOURCE[current.slug]] : null;

  const tiles = [
    { slug: null, label: si ? "සියල්ල" : "All banks", code: "", color: "#E3262F" },
    ...banks
      .map((b) => ({ slug: b.slug, label: b.short_name, code: bankCode(b), color: b.brand_color }))
      .sort((a, b) => (counts[b.slug] ?? 0) - (counts[a.slug] ?? 0)),
  ];
  const cardLabels: Record<CardFilter, { label: string; short: string; icon: React.ReactNode }> = {
    all: { label: si ? "සියලු කාඩ්පත්" : "All cards", short: si ? "සියල්ල" : "All", icon: <Wallet className="h-4 w-4" /> },
    credit: { label: si ? "ණය කාඩ්පත්" : "Credit cards", short: si ? "ණය" : "Credit", icon: <CreditCard className="h-4 w-4" /> },
    debit: { label: si ? "හර කාඩ්පත්" : "Debit cards", short: si ? "හර" : "Debit", icon: <Landmark className="h-4 w-4" /> },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="relative z-10 -mt-8 rounded-3xl bg-white p-2 shadow-card ring-1 ring-cocoa/5 sm:p-3">
        {/* Credit / debit switch */}
        <div role="radiogroup" aria-label={si ? "කාඩ්පත් වර්ගය" : "Card type"} className="grid grid-cols-3 gap-1 rounded-2xl bg-cream-200 p-1">
          {CARDS.map((k) => {
            const on = card === k;
            return (
              <button
                key={k}
                role="radio"
                aria-checked={on}
                aria-label={`${cardLabels[k].label} (${cardCounts[k]})`}
                onClick={() => go({ card: k })}
                className={cn(
                  "flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition sm:text-sm",
                  on ? "bg-deal-red text-white shadow-badge" : "text-cocoa-700 hover:bg-white/70",
                )}
              >
                <span className="hidden sm:inline">{cardLabels[k].icon}</span>
                <span className="truncate sm:hidden">{cardLabels[k].short}</span>
                <span className="hidden truncate sm:inline">{cardLabels[k].label}</span>
                <span className={cn("rounded-full px-1.5 text-[10px] font-bold", on ? "bg-white/25" : "bg-white text-cocoa-500")}>{cardCounts[k]}</span>
              </button>
            );
          })}
        </div>

        {/* Bank tiles */}
        <div
          role="tablist"
          aria-label={si ? "බැංකුව තෝරන්න" : "Choose a bank"}
          className="no-scrollbar -mx-2 mt-2 flex gap-1.5 overflow-x-auto px-2 pb-0.5 sm:mx-0 sm:mt-3 sm:grid sm:grid-cols-4 sm:gap-2 sm:overflow-visible sm:px-0 lg:grid-cols-8"
        >
          {tiles.map((t) => {
            const on = t.slug === bank;
            const n = counts[t.slug ?? "all"] ?? 0;
            return (
              <button
                key={t.slug ?? "all"}
                role="tab"
                aria-selected={on}
                aria-label={`${t.label} (${n})`}
                onClick={() => go({ bank: t.slug })}
                disabled={!n && !on}
                className={cn(
                  "relative flex w-[5.25rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1.5 py-2.5 text-center transition active:scale-[0.97] disabled:opacity-40 sm:w-auto",
                  on ? "bg-cocoa text-white shadow-lift" : "text-cocoa hover:bg-cream-200",
                )}
              >
                <span
                  className={cn("grid h-10 w-10 place-items-center rounded-xl text-[10px] font-black leading-none text-white", on && "ring-2 ring-white/70")}
                  style={{ background: t.color }}
                >
                  {t.slug ? t.code : <CreditCard className="h-5 w-5" />}
                </span>
                <span className="w-full truncate text-xs font-extrabold">{t.label}</span>
                <span className={cn("absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold", on ? "bg-white/20" : "bg-cream-200 text-cocoa-500")}>
                  {n}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {current && source && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-cocoa-500 hover:text-deal-red"
        >
          {current.name_en} · {si ? `${source.site} හි සියලු දීමනා` : `all promotions on ${source.site}`} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      <DealExplorer offers={shown} brands={[]} banks={[]} filters={filters} onChange={setFilters} showCardFilter={false} />
    </div>
  );
}
