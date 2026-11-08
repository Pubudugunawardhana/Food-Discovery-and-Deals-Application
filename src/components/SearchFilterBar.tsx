"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Bank, Brand, DealType, FeedFilters, PriceBucket } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { DEAL_TYPE_LABELS, PRICE_BUCKETS, UI, bi } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { isFiltering } from "@/lib/filters";
import { Sheet } from "./Sheet";

type QuickPill =
  | { kind: "all"; label: string; emoji: string }
  | { kind: "deal"; value: DealType; label: string; emoji: string }
  | { kind: "price"; value: PriceBucket; label: string; emoji: string }
  | { kind: "brand"; value: string; label: string; color: string }
  | { kind: "bank"; value: string; label: string; color: string };

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function SearchFilterBar({
  filters,
  onChange,
  brands,
  banks,
  resultCount,
}: {
  filters: FeedFilters;
  onChange: (f: FeedFilters) => void;
  brands: Brand[];
  banks: Bank[];
  resultCount: number;
}) {
  const { lang } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);
  const active = isFiltering(filters);
  const activeCount =
    filters.brands.length + filters.dealTypes.length + filters.banks.length + (filters.price !== "all" ? 1 : 0);

  const pills: QuickPill[] = useMemo(
    () => [
      { kind: "all", label: lang === "si" ? "සියල්ල" : "All", emoji: "✨" },
      { kind: "deal", value: "bogo", label: "BOGO 1+1", emoji: "🔥" },
      { kind: "deal", value: "bucket", label: lang === "si" ? "බකට්" : "Buckets", emoji: "🍗" },
      { kind: "deal", value: "card_offer", label: lang === "si" ? "කාඩ්පත්" : "Card offers", emoji: "💳" },
      { kind: "price", value: "under-1000", label: "< Rs. 1,000", emoji: "🪙" },
      ...brands.slice(0, 6).map((b) => ({ kind: "brand" as const, value: b.slug, label: b.name_en, color: b.brand_color })),
      ...banks.slice(0, 4).map((b) => ({ kind: "bank" as const, value: b.slug, label: b.short_name, color: b.brand_color })),
    ],
    [brands, banks, lang],
  );

  const isOn = (p: QuickPill) => {
    switch (p.kind) {
      case "all":
        return !active;
      case "deal":
        return filters.dealTypes.includes(p.value);
      case "price":
        return filters.price === p.value;
      case "brand":
        return filters.brands.includes(p.value);
      case "bank":
        return filters.banks.includes(p.value);
    }
  };

  const tap = (p: QuickPill) => {
    switch (p.kind) {
      case "all":
        return onChange(EMPTY_FILTERS);
      case "deal":
        return onChange({ ...filters, dealTypes: toggle(filters.dealTypes, p.value) });
      case "price":
        return onChange({ ...filters, price: filters.price === p.value ? "all" : p.value });
      case "brand":
        return onChange({ ...filters, brands: toggle(filters.brands, p.value) });
      case "bank":
        return onChange({ ...filters, banks: toggle(filters.banks, p.value) });
    }
  };

  return (
    <div className="sticky top-0 z-30 border-b border-white/5 bg-ink-900/90 pb-2 pt-2 backdrop-blur-xl">
      <div className="flex items-center gap-2 px-4">
        <label className="relative flex-1">
          <span className="sr-only">Search deals</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder={bi(UI.searchPlaceholder, lang === "both" ? "en" : lang)}
            className="h-10 w-full rounded-xl bg-white/10 pl-9 pr-9 text-sm text-white placeholder:text-white/40 outline-none ring-deal-orange/60 transition focus:bg-white/15 focus:ring-2 [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.query && (
            <button
              onClick={() => onChange({ ...filters, query: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/50 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <button
          onClick={() => setSheetOpen(true)}
          className={cn(
            "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl transition active:scale-95",
            activeCount ? "bg-deal-orange text-ink-900" : "bg-white/10 text-white hover:bg-white/15",
          )}
          aria-label={`Filters${activeCount ? ` (${activeCount} active)` : ""}`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {activeCount > 0 && (
            <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-deal-red px-1 text-[10px] font-black text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-4" role="toolbar" aria-label="Quick filters">
        {pills.map((p) => {
          const on = isOn(p);
          return (
            <button
              key={`${p.kind}-${"value" in p ? p.value : "all"}`}
              onClick={() => tap(p)}
              aria-pressed={on}
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95",
                on ? "bg-white text-ink-900" : "bg-white/[0.08] text-white/85 hover:bg-white/15",
              )}
            >
              {"emoji" in p ? (
                <span aria-hidden>{p.emoji}</span>
              ) : (
                <span className="h-2 w-2 rounded-full ring-1 ring-white/40" style={{ background: p.color }} aria-hidden />
              )}
              {p.label}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-2 flex items-center justify-between px-4 text-[11px] text-white/60">
          <span>
            <b className="text-deal-amber">{resultCount}</b> {lang === "si" ? "ගැළපෙන දීමනා" : "matching offers"}
          </span>
          <button onClick={() => onChange(EMPTY_FILTERS)} className="font-bold text-white/80 underline-offset-2 hover:underline">
            {bi(UI.clearAll, lang === "both" ? "en" : lang)}
          </button>
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={bi({ en: "Filter deals", si: "දීමනා පෙරන්න" }, lang)}
        footer={
          <div className="flex gap-2">
            <button onClick={() => onChange({ ...EMPTY_FILTERS, query: filters.query })} className="flex-1 rounded-xl bg-white/10 py-3 text-sm font-bold">
              {bi(UI.clearAll, lang === "both" ? "en" : lang)}
            </button>
            <button onClick={() => setSheetOpen(false)} className="flex-[2] rounded-xl bg-deal-red py-3 text-sm font-extrabold shadow-badge">
              {lang === "si" ? `දීමනා ${resultCount} පෙන්වන්න` : `Show ${resultCount} offers`}
            </button>
          </div>
        }
      >
        <FilterSection title={bi(UI.brand, lang)}>
          {brands.map((b) => (
            <Chip key={b.slug} on={filters.brands.includes(b.slug)} color={b.brand_color} onClick={() => onChange({ ...filters, brands: toggle(filters.brands, b.slug) })}>
              {lang === "si" && b.name_si ? b.name_si : b.name_en}
            </Chip>
          ))}
        </FilterSection>

        <FilterSection title={bi(UI.dealType, lang)}>
          {(Object.keys(DEAL_TYPE_LABELS) as DealType[]).map((d) => (
            <Chip key={d} on={filters.dealTypes.includes(d)} onClick={() => onChange({ ...filters, dealTypes: toggle(filters.dealTypes, d) })}>
              {bi(DEAL_TYPE_LABELS[d], lang)}
            </Chip>
          ))}
        </FilterSection>

        <FilterSection title={bi(UI.price, lang)}>
          {PRICE_BUCKETS.map((p) => (
            <Chip key={p.id} on={filters.price === p.id} onClick={() => onChange({ ...filters, price: p.id })} radio>
              {bi(p.label, lang === "both" ? "en" : lang)}
            </Chip>
          ))}
        </FilterSection>

        <FilterSection title={bi(UI.bank, lang)}>
          {banks.map((b) => (
            <Chip key={b.slug} on={filters.banks.includes(b.slug)} color={b.brand_color} onClick={() => onChange({ ...filters, banks: toggle(filters.banks, b.slug) })}>
              {b.short_name}
              {lang !== "en" && b.name_si && <span className="font-sinhala text-[10px] opacity-70">{b.name_si}</span>}
            </Chip>
          ))}
        </FilterSection>
      </Sheet>
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-white/50">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

function Chip({
  on,
  onClick,
  color,
  radio,
  children,
}: {
  on: boolean;
  onClick: () => void;
  color?: string;
  radio?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      role={radio ? "radio" : undefined}
      aria-checked={radio ? on : undefined}
      aria-pressed={radio ? undefined : on}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95",
        on ? "border-deal-orange bg-deal-orange/15 text-white" : "border-white/15 text-white/75 hover:border-white/30",
      )}
    >
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />}
      {children}
    </button>
  );
}
