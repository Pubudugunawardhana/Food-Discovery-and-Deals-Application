"use client";

import { useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowDownWideNarrow, CreditCard, ExternalLink, Landmark, SearchX, SlidersHorizontal, Wallet, X } from "lucide-react";
import type { Bank, CardFilter, Offer } from "@/lib/types";
import { BANK_SOURCE, SOURCES, bankCode } from "@/lib/catalog";
import { cardMatches, sortOffers } from "@/lib/filters";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { DealGrid } from "../DealCard";

const CARDS: CardFilter[] = ["all", "credit", "debit"];
const MIN_DISCOUNTS = [0, 20, 30, 50] as const;
type Sort = "discount" | "ending" | "newest";

/**
 * "Find an offer for your card": pick your bank, credit or debit, how big a
 * discount, or search a restaurant. Bank and card type live in the URL
 * (?bank=hnb&card=debit) so a view can be shared; old /bank/{slug} links land here.
 */
export function BankOffersView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const { lang } = useApp();
  const si = lang === "si";
  const pathname = usePathname();
  const params = useSearchParams();
  // State is the source of truth (fast clicks never read a stale URL); the URL just mirrors it.
  const [bank, setBank] = useState<string | null>(() => (banks.some((b) => b.slug === params.get("bank")) ? params.get("bank") : null));
  const [card, setCard] = useState<CardFilter>(() =>
    (CARDS as string[]).includes(params.get("card") ?? "") ? (params.get("card") as CardFilter) : "all",
  );
  const [minPct, setMinPct] = useState<number>(0);
  const [sort, setSort] = useState<Sort>("discount");

  const go = (next: { bank?: string | null; card?: CardFilter }) => {
    const b = next.bank !== undefined ? next.bank : bank;
    const c = next.card ?? card;
    setBank(b);
    setCard(c);
    const q = new URLSearchParams();
    if (b) q.set("bank", b);
    if (c !== "all") q.set("card", c);
    window.history.replaceState(null, "", q.size ? `${pathname}?${q}` : pathname);
  };
  const clearAll = () => {
    setMinPct(0);
    go({ bank: null, card: "all" });
  };

  // The discount applies first; the bank and card counts then show what each choice would give.
  const base = useMemo(
    () => offers.filter((o) => (o.discount_percent ?? 0) >= minPct),
    [offers, minPct],
  );
  const bankCounts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const o of base) {
      if (cardMatches(o, card)) c.all++;
      for (const b of banks) if (cardMatches(o, card, b.slug)) c[b.slug] = (c[b.slug] ?? 0) + 1;
    }
    return c;
  }, [base, banks, card]);
  const cardCounts = useMemo(() => Object.fromEntries(CARDS.map((k) => [k, base.filter((o) => cardMatches(o, k, bank)).length])), [base, bank]);

  const results = useMemo(() => {
    const list = base.filter((o) => cardMatches(o, card, bank));
    if (sort === "ending") {
      const t = (o: Offer) => (o.expires_at ? Date.parse(o.expires_at) : Infinity);
      return [...list].sort((a, b) => t(a) - t(b));
    }
    return sortOffers(list, sort);
  }, [base, card, bank, sort]);

  const current = banks.find((b) => b.slug === bank);
  const source = current ? SOURCES[BANK_SOURCE[current.slug]] : null;
  const sortedBanks = [...banks].sort((a, b) => (bankCounts[b.slug] ?? 0) - (bankCounts[a.slug] ?? 0));

  const T = {
    title: si ? "ඔබේ කාඩ්පතට දීමනාවක් සොයන්න" : "Find an offer for your card",
    hint: si ? "බැංකුව සහ කාඩ්පත් වර්ගය තෝරන්න" : "Pick your bank and card type — we'll show every restaurant deal you can use.",
    bank: si ? "ඔබේ බැංකුව" : "Your bank",
    cardType: si ? "කාඩ්පත් වර්ගය" : "Card type",
    discount: si ? "වට්ටම" : "Discount",
    allBanks: si ? "සියලු බැංකු" : "All banks",
    any: si ? "ඕනෑම" : "Any",
  };
  const cardLabel: Record<CardFilter, { label: string; icon: React.ReactNode }> = {
    all: { label: si ? "සියල්ල" : "All", icon: <Wallet className="h-4 w-4" /> },
    credit: { label: si ? "ණය කාඩ්" : "Credit", icon: <CreditCard className="h-4 w-4" /> },
    debit: { label: si ? "හර කාඩ්" : "Debit", icon: <Landmark className="h-4 w-4" /> },
  };
  const sortLabel: Record<Sort, string> = {
    discount: si ? "වැඩිම වට්ටම" : "Biggest discount",
    ending: si ? "ඉක්මනින් අවසන්" : "Ending soon",
    newest: si ? "අලුත්ම" : "Newest",
  };

  // What the visitor has picked, as removable chips in the sticky summary.
  const picked: { key: string; label: string; clear: () => void }[] = [
    current && { key: "bank", label: current.short_name, clear: () => go({ bank: null }) },
    card !== "all" && { key: "card", label: `${cardLabel[card].label}${si ? "" : " cards"}`, clear: () => go({ card: "all" }) },
    minPct > 0 && { key: "pct", label: `${minPct}%+`, clear: () => setMinPct(0) },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section id="finder" className="relative z-10 -mt-8 scroll-mt-24 rounded-3xl bg-white p-4 shadow-card ring-1 ring-cocoa/5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-xl tracking-tight text-cocoa sm:text-2xl">{T.title}</h2>
            <p className="mt-1 text-sm text-cocoa-500">{T.hint}</p>
          </div>
          <label className="relative flex shrink-0 items-center">
            <span className="sr-only">Sort</span>
            <ArrowDownWideNarrow className="pointer-events-none absolute left-3 h-4 w-4 text-cocoa-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-10 w-10 appearance-none rounded-xl bg-cream-100 pl-9 text-sm font-semibold text-transparent outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-orange sm:w-auto sm:pr-4 sm:text-cocoa"
            >
              {(Object.keys(sortLabel) as Sort[]).map((k) => (
                <option key={k} value={k} className="text-cocoa">
                  {sortLabel[k]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Bank */}
        <FieldLabel first>{T.bank}</FieldLabel>
        <div role="radiogroup" aria-label={T.bank} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <BankPill on={!bank} onClick={() => go({ bank: null })} label={T.allBanks} count={bankCounts.all}>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-deal-red text-white">
              <CreditCard className="h-4 w-4" />
            </span>
          </BankPill>
          {sortedBanks.map((b) => (
            <BankPill key={b.slug} on={bank === b.slug} onClick={() => go({ bank: b.slug })} label={b.short_name} title={b.name_en} count={bankCounts[b.slug] ?? 0}>
              <span className="grid h-7 w-7 place-items-center rounded-lg text-[9px] font-black leading-none text-white" style={{ background: b.brand_color }}>
                {bankCode(b)}
              </span>
            </BankPill>
          ))}
        </div>

        {/* Card type + discount */}
        <div className="grid gap-x-6 sm:grid-cols-2">
          <div>
            <FieldLabel>{T.cardType}</FieldLabel>
            <Segmented
              label={T.cardType}
              value={card}
              onChange={(k) => go({ card: k as CardFilter })}
              options={CARDS.map((k) => ({ id: k, label: cardLabel[k].label, icon: cardLabel[k].icon, count: cardCounts[k] }))}
            />
          </div>
          <div>
            <FieldLabel>{T.discount}</FieldLabel>
            <Segmented
              label={T.discount}
              value={String(minPct)}
              onChange={(k) => setMinPct(Number(k))}
              options={MIN_DISCOUNTS.map((n) => ({ id: String(n), label: n ? `${n}%+` : T.any }))}
            />
          </div>
        </div>
      </section>

      {/* Sticky summary: what you picked + how many offers match */}
      <div className="sticky top-16 z-20 -mx-4 mt-4 border-b border-cocoa/5 bg-cream px-4 py-2.5 shadow-[0_8px_16px_-12px_rgba(36,20,10,0.25)] sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="shrink-0 font-semibold text-cocoa-700">
            <b className="text-cocoa">{results.length}</b> {si ? "දීමනා" : results.length === 1 ? "offer" : "offers"}
          </span>
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {picked.map((p) => (
              <button
                key={p.key}
                onClick={p.clear}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-cocoa px-2.5 py-1 text-xs font-bold text-white transition hover:bg-cocoa-700"
                aria-label={`Remove ${p.label}`}
              >
                {p.label}
                <X className="h-3 w-3" />
              </button>
            ))}
            {picked.length > 1 && (
              <button onClick={clearAll} className="shrink-0 whitespace-nowrap px-1 text-xs font-bold text-deal-red underline-offset-2 hover:underline">
                {si ? "සියල්ල ඉවත් කරන්න" : "Clear all"}
              </button>
            )}
          </div>
          <a
            href="#finder"
            className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-cocoa ring-1 ring-cocoa/10 hover:ring-cocoa/30"
            aria-label={si ? "වෙනස් කරන්න" : "Change filters"}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{si ? "වෙනස් කරන්න" : "Change"}</span>
          </a>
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

      <div className="pb-4 pt-5">
        {results.length ? (
          <DealGrid offers={results} />
        ) : (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-cocoa-500">
            <SearchX className="h-12 w-12 text-cocoa-300" />
            <p className="font-semibold">{si ? "මෙම තේරීමට දීමනා නැත" : "No offers match these choices"}</p>
            <button onClick={clearAll} className="rounded-full bg-cocoa px-5 py-2 text-sm font-bold text-white">
              {si ? "සියල්ල ඉවත් කරන්න" : "Clear all"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FieldLabel({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return <p className={cn("mb-2 text-[11px] font-black uppercase tracking-widest text-cocoa-500", first ? "mt-4" : "mt-5")}>{children}</p>;
}

function BankPill({
  on,
  onClick,
  label,
  title,
  count,
  children,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  title?: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <button
      role="radio"
      aria-checked={on}
      aria-label={`${title ?? label} (${count})`}
      title={title}
      onClick={onClick}
      disabled={!count && !on}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 text-sm font-extrabold transition active:scale-[0.97] disabled:opacity-35",
        on ? "bg-cocoa text-white shadow-lift" : "bg-white text-cocoa ring-1 ring-cocoa/10 hover:ring-cocoa/30",
      )}
    >
      {children}
      {label}
      <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold", on ? "bg-white/20" : "bg-cream-200 text-cocoa-500")}>{count}</span>
    </button>
  );
}

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: { id: string; label: string; icon?: React.ReactNode; count?: number }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-2xl bg-cream-200 p-1">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition sm:text-sm",
              on ? "bg-deal-red text-white shadow-badge" : "text-cocoa-700 hover:bg-white/70",
            )}
          >
            {o.icon && <span className="hidden sm:inline">{o.icon}</span>}
            <span className="truncate">{o.label}</span>
            {o.count != null && (
              <span className={cn("rounded-full px-1.5 text-[10px] font-bold", on ? "bg-white/25" : "bg-white text-cocoa-500")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
