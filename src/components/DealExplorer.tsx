"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownWideNarrow, Check, ChevronDown, CreditCard, Search, SearchX, SlidersHorizontal, UtensilsCrossed, X } from "lucide-react";
import type { Bank, Brand, DealType, FeedFilters, Lang, Offer } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { isFiltering, offerMatches, sortOffers, type SortKey } from "@/lib/filters";
import { DEAL_TYPE_LABELS, PRICE_BUCKETS, UI, one } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { Sheet } from "./Sheet";
import { DealGrid } from "./DealCard";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/**
 * Search + filters + sorted results. On the home page the results are split into
 * "Restaurant deals" and "Bank card offers" until the visitor starts filtering.
 */
export function DealExplorer({
  offers,
  brands,
  banks,
  filters,
  onChange,
  sectioned = false,
  showSearch = true,
}: {
  offers: Offer[];
  brands: Brand[];
  banks: Bank[];
  filters: FeedFilters;
  onChange: (f: FeedFilters) => void;
  sectioned?: boolean;
  showSearch?: boolean;
}) {
  const { lang } = useApp();
  const [sort, setSort] = useState<SortKey>("newest");
  const [sheet, setSheet] = useState(false);

  const results = useMemo(() => sortOffers(offers.filter((o) => offerMatches(o, filters)), sort), [offers, filters, sort]);
  const active = isFiltering(filters);
  const advancedCount = filters.price !== "all" ? 1 : 0;

  const chips: { key: string; label: string; on: boolean; tap: () => void; dot?: string }[] = [
    { key: "all", label: `✨ ${one(UI.allDeals, lang)}`, on: !active, tap: () => onChange({ ...EMPTY_FILTERS, query: filters.query }) },
    ...(
      [
        ["bogo", "🔥 1+1"],
        ["percentage_off", `% ${lang === "si" ? "වට්ටම්" : "Off"}`],
        ["bucket", `🍗 ${lang === "si" ? "බකට්" : "Buckets"}`],
      ] as [DealType, string][]
    ).map(([d, label]) => ({
      key: d,
      label,
      on: filters.dealTypes.includes(d),
      tap: () => onChange({ ...filters, dealTypes: toggle(filters.dealTypes, d) }),
    })),
    ...brands.map((b) => ({
      key: b.slug,
      label: b.name_en,
      dot: b.brand_color,
      on: filters.brands.includes(b.slug),
      tap: () => onChange({ ...filters, brands: toggle(filters.brands, b.slug) }),
    })),
  ];

  const restaurant = results.filter((o) => o.source_kind === "brand" || o.brand);
  const bank = results.filter((o) => !(o.source_kind === "brand" || o.brand));

  return (
    <section id="deals" className="scroll-mt-20">
      <div className="sticky top-16 z-30 -mx-4 border-b border-cocoa/5 bg-cream/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-2">
          {showSearch && (
            <label className="relative min-w-0 flex-1 sm:max-w-sm">
              <span className="sr-only">Search deals</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cocoa-300" />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => onChange({ ...filters, query: e.target.value })}
                placeholder={one(UI.searchPlaceholder, lang)}
                className="h-10 w-full rounded-full bg-white pl-9 pr-9 text-sm text-cocoa shadow-sm outline-none ring-1 ring-cocoa/10 placeholder:text-cocoa-300 focus:ring-2 focus:ring-deal-orange [&::-webkit-search-cancel-button]:hidden"
              />
              {filters.query && (
                <button onClick={() => onChange({ ...filters, query: "" })} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-cocoa-300 hover:text-cocoa" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
          )}
          <label className="relative ml-auto hidden shrink-0 items-center sm:flex">
            <span className="sr-only">Sort</span>
            <ArrowDownWideNarrow className="pointer-events-none absolute left-3 h-4 w-4 text-cocoa-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-10 appearance-none rounded-full bg-white pl-9 pr-4 text-sm font-semibold text-cocoa shadow-sm outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-orange"
            >
              <option value="newest">{one(UI.sortNewest, lang)}</option>
              <option value="discount">{one(UI.sortDiscount, lang)}</option>
              <option value="price">{one(UI.sortPrice, lang)}</option>
            </select>
          </label>
          <button
            onClick={() => setSheet(true)}
            className={cn(
              "relative grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-sm ring-1 transition active:scale-95",
              advancedCount ? "bg-cocoa text-white ring-cocoa" : "bg-white text-cocoa ring-cocoa/10 hover:ring-cocoa/30",
            )}
            aria-label={one(UI.filters, lang)}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="toolbar" aria-label="Quick filters">
          {chips.slice(0, 4).map((c) => (
            <QuickChip {...c} key={c.key} />
          ))}
          {banks.length > 0 && (
            <BankMenu banks={banks} offers={offers} selected={filters.banks} lang={lang} onChange={(b) => onChange({ ...filters, banks: b })} />
          )}
          {chips.slice(4).map((c) => (
            <QuickChip {...c} key={c.key} />
          ))}
        </div>
      </div>

      <div className="pt-6">
        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center text-cocoa-500">
            <SearchX className="h-12 w-12 text-cocoa-300" />
            <p className="font-semibold">{one(UI.noResults, lang)}</p>
            <button onClick={() => onChange(EMPTY_FILTERS)} className="rounded-full bg-cocoa px-5 py-2 text-sm font-bold text-white">
              {one(UI.clearAll, lang)}
            </button>
          </div>
        ) : sectioned && !active ? (
          <div className="space-y-12">
            {restaurant.length > 0 && (
              <Section icon={<UtensilsCrossed className="h-5 w-5" />} title={one(UI.restaurantDeals, lang)} count={restaurant.length}>
                <DealGrid offers={restaurant} />
              </Section>
            )}
            {bank.length > 0 && (
              <Section icon={<CreditCard className="h-5 w-5" />} title={one(UI.bankDeals, lang)} count={bank.length}>
                <DealGrid offers={bank} />
              </Section>
            )}
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-cocoa-500">
              <b className="text-cocoa">{results.length}</b> {one(UI.results, lang)}
              {active && (
                <button onClick={() => onChange(EMPTY_FILTERS)} className="ml-3 font-bold text-deal-red underline-offset-2 hover:underline">
                  {one(UI.clearAll, lang)}
                </button>
              )}
            </p>
            <DealGrid offers={results} />
          </>
        )}
      </div>

      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title={one(UI.filters, lang)}
        footer={
          <div className="flex gap-2">
            <button onClick={() => onChange({ ...EMPTY_FILTERS, query: filters.query })} className="flex-1 rounded-full bg-cream-200 py-3 text-sm font-bold text-cocoa">
              {one(UI.clearAll, lang)}
            </button>
            <button onClick={() => setSheet(false)} className="flex-[2] rounded-full bg-deal-red py-3 text-sm font-extrabold text-white shadow-badge">
              {lang === "si" ? `දීමනා ${results.length} පෙන්වන්න` : `Show ${results.length} deals`}
            </button>
          </div>
        }
      >
        <FilterGroup title={lang === "si" ? "පිළිවෙළ" : "Sort by"}>
          {([
            ["newest", UI.sortNewest],
            ["discount", UI.sortDiscount],
            ["price", UI.sortPrice],
          ] as const).map(([k, label]) => (
            <Chip key={k} on={sort === k} onClick={() => setSort(k)}>
              {one(label, lang)}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title={one(UI.dealType, lang)}>
          {(Object.keys(DEAL_TYPE_LABELS) as DealType[]).map((d) => (
            <Chip key={d} on={filters.dealTypes.includes(d)} onClick={() => onChange({ ...filters, dealTypes: toggle(filters.dealTypes, d) })}>
              {one(DEAL_TYPE_LABELS[d], lang)}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title={one(UI.price, lang)}>
          {PRICE_BUCKETS.map((p) => (
            <Chip key={p.id} on={filters.price === p.id} onClick={() => onChange({ ...filters, price: p.id })}>
              {one(p.label, lang)}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title={one(UI.brand, lang)}>
          {brands.map((b) => (
            <Chip key={b.slug} dot={b.brand_color} on={filters.brands.includes(b.slug)} onClick={() => onChange({ ...filters, brands: toggle(filters.brands, b.slug) })}>
              {b.name_en}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title={one(UI.bank, lang)}>
          {banks.map((b) => (
            <Chip key={b.slug} dot={b.brand_color} on={filters.banks.includes(b.slug)} onClick={() => onChange({ ...filters, banks: toggle(filters.banks, b.slug) })}>
              {b.name_en}
            </Chip>
          ))}
        </FilterGroup>
      </Sheet>
    </section>
  );
}

const quickChipClass = (on: boolean) =>
  cn(
    "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95",
    on ? "bg-deal-red text-white shadow-badge" : "bg-white text-cocoa-700 ring-1 ring-cocoa/10 hover:ring-cocoa/30",
  );

function QuickChip({ label, on, tap, dot }: { label: string; on: boolean; tap: () => void; dot?: string }) {
  return (
    <button onClick={tap} aria-pressed={on} className={quickChipClass(on)}>
      {dot && <span className="h-2 w-2 rounded-full ring-1 ring-white/60" style={{ background: dot }} />}
      {label}
    </button>
  );
}

/**
 * One "Bank offers" chip that opens a small menu of banks. The menu is
 * position: fixed so the horizontally scrolling chip row can't clip it on phones.
 */
function BankMenu({
  banks,
  offers,
  selected,
  lang,
  onChange,
}: {
  banks: Bank[];
  offers: Offer[];
  selected: string[];
  lang: Lang;
  onChange: (banks: string[]) => void;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const open = pos !== null;
  const W = 272;

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of offers) for (const b of o.banks) c[b.slug] = (c[b.slug] ?? 0) + 1;
    return c;
  }, [offers]);
  const total = offers.filter((o) => o.banks.length > 0).length;

  const toggleOpen = () => {
    if (open) return setPos(null);
    const r = btn.current!.getBoundingClientRect();
    setPos({ top: r.bottom + 8, left: Math.max(16, Math.min(r.left, window.innerWidth - W - 16)) });
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "pointerdown" && (panel.current?.contains(e.target as Node) || btn.current?.contains(e.target as Node))) return;
      setPos(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const on = selected.length > 0;
  const one_ = selected.length === 1 ? banks.find((b) => b.slug === selected[0]) : undefined;
  const label = one_ ? one_.short_name : lang === "si" ? "බැංකු දීමනා" : "Bank offers";

  const row = (key: string, active: boolean, pick: () => void, badge: React.ReactNode, name: string, sub: string, count: number) => (
    <button
      key={key}
      role="menuitemcheckbox"
      aria-checked={active}
      onClick={pick}
      className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition", active ? "bg-deal-red/10" : "hover:bg-cream-200")}
    >
      {badge}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-sm font-extrabold", active ? "text-deal-red" : "text-cocoa")}>{name}</span>
        <span className="block truncate text-[11px] font-semibold text-cocoa-500">{sub}</span>
      </span>
      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-cocoa-500 ring-1 ring-cocoa/10">{count}</span>
      <span className={cn("grid h-5 w-5 place-items-center rounded-full", active ? "bg-deal-red text-white" : "ring-1 ring-cocoa/15")}>
        {active && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
    </button>
  );

  return (
    <>
      <button ref={btn} onClick={toggleOpen} aria-haspopup="menu" aria-expanded={open} aria-pressed={on} className={quickChipClass(on)}>
        <CreditCard className="h-3.5 w-3.5" />
        {label}
        {selected.length > 1 && <span className="rounded-full bg-white/25 px-1.5 text-[10px]">{selected.length}</span>}
        <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div
          ref={panel}
          role="menu"
          style={{ top: pos.top, left: pos.left, width: W }}
          className="fixed z-50 rounded-2xl bg-white p-2 shadow-lift ring-1 ring-cocoa/10"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-black uppercase tracking-widest text-cocoa-500">
            {lang === "si" ? "කාඩ්පත් දීමනා" : "Card offers by bank"}
          </p>
          {row(
            "all",
            selected.length === banks.length,
            () => onChange(selected.length === banks.length ? [] : banks.map((b) => b.slug)),
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-deal-red text-white shadow-badge">
              <CreditCard className="h-4 w-4" />
            </span>,
            lang === "si" ? "සියලු බැංකු" : "All banks",
            banks.map((b) => b.short_name).join(" · "),
            total,
          )}
          <div className="my-1 h-px bg-cocoa/5" />
          {banks.map((b) =>
            row(
              b.slug,
              selected.includes(b.slug),
              () => onChange(toggle(selected, b.slug)),
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-black text-white" style={{ background: b.brand_color }}>
                {b.short_name.slice(0, 4)}
              </span>,
              b.short_name,
              b.name_en,
              counts[b.slug] ?? 0,
            ),
          )}
          {on && (
            <button onClick={() => onChange([])} className="mt-1 w-full rounded-xl py-2 text-xs font-bold text-cocoa-500 hover:text-deal-red">
              {lang === "si" ? "ඉවත් කරන්න" : "Clear bank filter"}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Section({ icon, title, count, children }: { icon: React.ReactNode; title: string; count: number; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 flex items-center gap-2 font-display text-2xl tracking-tight text-cocoa sm:text-3xl">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-deal-red text-white shadow-badge">{icon}</span>
        {title}
        <span className="ml-1 rounded-full bg-white px-2.5 py-0.5 font-sans text-sm font-bold text-cocoa-500 ring-1 ring-cocoa/10">{count}</span>
      </h2>
      {children}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-cocoa-500">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

function Chip({ on, onClick, dot, children }: { on: boolean; onClick: () => void; dot?: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95",
        on ? "border-deal-red bg-deal-red/10 text-deal-red" : "border-cocoa/15 text-cocoa-700 hover:border-cocoa/30",
      )}
    >
      {dot && <span className="h-2 w-2 rounded-full" style={{ background: dot }} />}
      {children}
    </button>
  );
}
