"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CreditCard,
  Search,
  SearchX,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type {
  Bank,
  Brand,
  DealType,
  FeedFilters,
  Lang,
  Offer,
  SourceSlug,
  SourceStatus,
} from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { ITEM_CATEGORIES } from "@/lib/categories";
import { DINING_CATEGORIES } from "@/lib/diningCategories";
import {
  isFiltering,
  offerMatches,
  usableWith,
  categoryOf,
  sortOffers,
  popularBankOffers,
  popularOffers,
  type SortKey,
} from "@/lib/filters";
import { DEAL_TYPE_LABELS, PRICE_BUCKETS, UI, one } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { Sheet } from "./Sheet";
import { SortMenu } from "./SortMenu";
import { DealCard, DealGrid } from "./DealCard";
import { BANK_SOURCES, Freshness, RESTAURANT_SOURCES } from "./Freshness";

const toggle = <T,>(list: T[], v: T) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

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
  showCardFilter = true,
  bankChips = false,
  market = false,
  toolbar = true,
  sources = [],
}: {
  offers: Offer[];
  brands: Brand[];
  banks: Bank[];
  filters: FeedFilters;
  onChange: (f: FeedFilters) => void;
  sectioned?: boolean;
  showSearch?: boolean;
  /** Off on the bank offers page, which has its own credit / debit switch. */
  showCardFilter?: boolean;
  /** Bank offers page: quick chips are Credit / Debit and one per bank. */
  bankChips?: boolean;
  /** Supermarket page: biggest discounts first, % / Rs. off chips, no restaurant chips. */
  market?: boolean;
  /** Search bar and chips. Off on the home page, where the hero has the search box. */
  toolbar?: boolean;
  /** Home page: when each section's sources last updated. */
  sources?: SourceStatus[];
}) {
  const { lang, myCards, needsLogin } = useApp();
  const [sort, setSort] = useState<SortKey>(market ? "discount" : "newest");
  const [sheet, setSheet] = useState(false);

  const results = useMemo(
    () =>
      sortOffers(
        offers.filter((o) => offerMatches(o, filters, myCards)),
        sort,
      ),
    [offers, filters, sort, myCards],
  );
  const active = isFiltering(filters);
  // Category counts follow every other filter (card type, bank, search…), just not the category itself.
  const forCounts = useMemo(
    () => offers.filter((o) => offerMatches(o, { ...filters, category: null }, myCards)),
    [offers, filters, myCards],
  );
  // Supermarket pages: card chips only when some of the store's offers are bank card offers.
  const cardChips = bankChips || (market && offers.some((o) => o.banks.length > 0));
  const advancedCount = (filters.price !== "all" ? 1 : 0) + (filters.card !== "all" ? 1 : 0);

  const chips: {
    key: string;
    label: string;
    on: boolean;
    tap: () => void;
    dot?: string;
  }[] = [
    {
      key: "all",
      label: `✨ ${one(UI.allDeals, lang)}`,
      on: !active,
      tap: () => onChange({ ...EMPTY_FILTERS, query: filters.query }),
    },
    // Offers the visitor can use with the cards saved on their profile.
    ...(myCards.length && offers.some((o) => o.banks.length)
      ? [
          {
            key: "mine",
            label: `✅ ${lang === "si" ? "මගේ කාඩ්පත්" : "My cards"} (${offers.filter((o) => usableWith(o, myCards)).length})`,
            on: filters.mine,
            tap: () => onChange({ ...filters, mine: !filters.mine }),
          },
        ]
      : []),
    ...(cardChips
      ? [
          ...(
            [
              ["credit", `💳 ${lang === "si" ? "ණය කාඩ්" : "Credit cards"}`],
              ["debit", `🏧 ${lang === "si" ? "හර කාඩ්" : "Debit cards"}`],
            ] as const
          ).map(([k, label]) => ({
            key: k,
            label,
            on: filters.card === k,
            tap: () => onChange({ ...filters, card: filters.card === k ? "all" : k }),
          })),
          ...banks
            .filter((b) => !market || offers.some((o) => o.banks.some((ob) => ob.slug === b.slug)))
            .map((b) => ({
            key: `bank-${b.slug}`,
            label: b.short_name,
            dot: b.brand_color,
            on: filters.banks.includes(b.slug),
            tap: () => onChange({ ...filters, banks: toggle(filters.banks, b.slug) }),
          })),
        ]
      : []),
    ...(
      (bankChips
        ? []
        : market
          ? [
              ["percentage_off", `% ${lang === "si" ? "වට්ටම්" : "Off"}`],
              ["flat_off", `🏷️ ${lang === "si" ? "රු. අඩු" : "Rs. off"}`],
            ]
          : [
              ["bogo", "🔥 1+1"],
              ["percentage_off", `% ${lang === "si" ? "වට්ටම්" : "Off"}`],
              ["bucket", `🍗 ${lang === "si" ? "බකට්" : "Buckets"}`],
            ]) as [DealType, string][]
    )
      // On supermarket pages only offer chips that would find something.
      .filter(([d]) => !market || offers.some((o) => o.deal_type === d))
      .map(([d, label]) => ({
      key: d,
      label,
      on: filters.dealTypes.includes(d),
      tap: () =>
        onChange({ ...filters, dealTypes: toggle(filters.dealTypes, d) }),
    })),
    ...brands.map((b) => ({
      key: b.slug,
      label: b.name_en,
      dot: b.brand_color,
      on: filters.brands.includes(b.slug),
      tap: () =>
        onChange({ ...filters, brands: toggle(filters.brands, b.slug) }),
    })),
  ];

  const restaurant = results.filter(
    (o) => o.source_kind === "brand" || o.brand,
  );
  const bank = results.filter((o) => !(o.source_kind === "brand" || o.brand));

  return (
    <section id="deals" className="scroll-mt-20">
      {toolbar && (
      <div className="sticky top-16 z-30 -mx-4 border-b border-cocoa/5 bg-cream px-4 py-3 sm:-mx-6 sm:bg-cream/90 sm:backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-2">
          {showSearch && (
            <label className="relative min-w-0 flex-1 sm:max-w-sm">
              <span className="sr-only">Search deals</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cocoa-300" />
              <input
                type="search"
                value={filters.query}
                onChange={(e) =>
                  onChange({ ...filters, query: e.target.value })
                }
                placeholder={market ? (lang === "si" ? "සොයන්න: biscuits, rice, shampoo…" : "Search: biscuits, rice, shampoo…") : one(UI.searchPlaceholder, lang)}
                className="h-10 w-full rounded-full bg-surface pl-9 pr-9 text-sm text-cocoa shadow-sm outline-none ring-1 ring-cocoa/10 placeholder:text-cocoa-300 focus:ring-2 focus:ring-deal-orange [&::-webkit-search-cancel-button]:hidden"
              />
              {filters.query && (
                <button
                  onClick={() => onChange({ ...filters, query: "" })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-cocoa-300 hover:text-cocoa"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
          )}
          <div className="ml-auto hidden shrink-0 sm:block">
            <SortMenu<SortKey>
              value={sort}
              onChange={setSort}
              options={[
                { value: "newest", label: one(UI.sortNewest, lang) },
                { value: "discount", label: one(UI.sortDiscount, lang) },
                { value: "price", label: one(UI.sortPrice, lang) },
              ]}
            />
          </div>
          <button
            onClick={() => setSheet(true)}
            className={cn(
              "relative grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-sm ring-1 transition active:scale-95",
              advancedCount
                ? "bg-cocoa text-cream ring-cocoa"
                : "bg-surface text-cocoa ring-cocoa/10 hover:ring-cocoa/30",
            )}
            aria-label={one(UI.filters, lang)}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <div
          className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
          role="toolbar"
          aria-label="Quick filters"
        >
          {chips.slice(0, bankChips || market ? chips.length : 4 + (chips[1]?.key === "mine" ? 1 : 0)).map((c) => (
            <QuickChip {...c} key={c.key} />
          ))}
          {bankChips && !myCards.length && !needsLogin && (
            <Link href="/my-cards" className={cn(quickChipClass(false), "border border-dashed border-deal-red/50 text-deal-red ring-0")}>
              + {lang === "si" ? "මගේ කාඩ්පත් එක් කරන්න" : "Add my cards"}
            </Link>
          )}
          {banks.length > 0 && !bankChips && !market && (
            <Link href="/bank-offers" className={quickChipClass(false)}>
              <CreditCard className="h-3.5 w-3.5" />
              {lang === "si" ? "බැංකු දීමනා" : "Bank offers"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {!bankChips && !market && chips.slice(4 + (chips[1]?.key === "mine" ? 1 : 0)).map((c) => (
            <QuickChip {...c} key={c.key} />
          ))}
        </div>
      </div>
      )}

      {/* Supermarket pages: aisles. Home feed and bank offers: kinds of place. */}
      {(market || bankChips) && (
        <AisleRow
          offers={offers}
          counted={forCounts}
          lang={lang}
          groups={market ? ITEM_CATEGORIES : DINING_CATEGORIES}
          title={
            market
              ? lang === "si" ? "කාණ්ඩ අනුව බලන්න" : "Shop by category"
              : lang === "si" ? "ස්ථානය අනුව බලන්න" : "Browse by place"
          }
          value={filters.category ?? null}
          onPick={(category) => onChange({ ...filters, category })}
        />
      )}

      <div className="pt-6">
        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center text-cocoa-500">
            <SearchX className="h-12 w-12 text-cocoa-300" />
            <p className="font-semibold">
              {market && filters.card !== "all"
                ? filters.card === "debit"
                  ? lang === "si" ? "දැනට මෙම සුපර්මාර්කට් එකේ හර කාඩ් දීමනා නැත" : "No debit card offers at this store right now"
                  : lang === "si" ? "දැනට මෙම සුපර්මාර්කට් එකේ ණය කාඩ් දීමනා නැත" : "No credit card offers at this store right now"
                : one(UI.noResults, lang)}
            </p>
            <button
              onClick={() => onChange(EMPTY_FILTERS)}
              className="rounded-full bg-cocoa px-5 py-2 text-sm font-bold text-cream"
            >
              {one(UI.clearAll, lang)}
            </button>
          </div>
        ) : sectioned && !active ? (
          <div className="space-y-12">
            {restaurant.length > 0 && (
              <Section
                icon={<UtensilsCrossed className="h-5 w-5" />}
                title={one(UI.restaurantDeals, lang)}
                count={restaurant.length}
                fresh={<Freshness sources={sources} only={RESTAURANT_SOURCES} />}
              >
                <div className="space-y-8">
                  {brands
                    .map((b) => ({ b, list: restaurant.filter((o) => o.brand?.slug === b.slug) }))
                    .filter((x) => x.list.length > 0)
                    .map(({ b, list }) => (
                      <BrandRow key={b.slug} brand={b} offers={list} lang={lang} sources={sources} />
                    ))}
                  {/* Restaurant deals without a known brand, if any. */}
                  {restaurant.some((o) => !brands.some((b) => b.slug === o.brand?.slug)) && (
                    <DealGrid offers={restaurant.filter((o) => !brands.some((b) => b.slug === o.brand?.slug))} />
                  )}
                </div>
              </Section>
            )}
            {bank.length > 0 && (
              <Section
                icon={<CreditCard className="h-5 w-5" />}
                title={one(UI.bankDeals, lang)}
                count={bank.length}
                subtitle={lang === "si" ? "වැඩිපුරම ජනප්‍රිය දීමනා" : "Most popular right now"}
                fresh={<Freshness sources={sources} only={BANK_SOURCES} />}
                action={
                  // One pill per bank, like the supermarket strip.
                  <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-end sm:overflow-visible sm:px-0">
                    {banks
                      .map((b) => ({ b, count: bank.filter((o) => o.banks.some((x) => x.slug === b.slug)).length }))
                      .filter((x) => x.count > 0)
                      .sort((x, y) => y.count - x.count)
                      .map(({ b, count }) => (
                        <Link
                          key={b.slug}
                          href={`/bank-offers?bank=${b.slug}`}
                          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold text-white shadow-sm transition hover:brightness-110"
                          style={{ background: b.brand_color }}
                        >
                          {b.short_name} · {count}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ))}
                  </div>
                }
              >
                <DealGrid offers={popularBankOffers(bank, 12)} />
                {bank.length > 12 && (
                  <div className="mt-6 flex justify-center">
                    <Link
                      href="/bank-offers"
                      className="flex items-center gap-2 rounded-full bg-cocoa px-6 py-3 text-sm font-extrabold text-cream shadow-card transition hover:-translate-y-0.5 hover:bg-deal-red hover:text-white"
                    >
                      {lang === "si" ? `බැංකු දීමනා ${bank.length}ම බලන්න` : `See all ${bank.length} bank offers`}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </Section>
            )}
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-cocoa-500">
              <b className="text-cocoa">{results.length}</b>{" "}
              {one(UI.results, lang)}
              {active && (
                <button
                  onClick={() => onChange(EMPTY_FILTERS)}
                  className="ml-3 font-bold text-deal-red underline-offset-2 hover:underline"
                >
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
            <button
              onClick={() =>
                onChange({ ...EMPTY_FILTERS, query: filters.query })
              }
              className="flex-1 rounded-full bg-cream-200 py-3 text-sm font-bold text-cocoa"
            >
              {one(UI.clearAll, lang)}
            </button>
            <button
              onClick={() => setSheet(false)}
              className="flex-[2] rounded-full bg-deal-red py-3 text-sm font-extrabold text-white shadow-badge"
            >
              {lang === "si"
                ? `දීමනා ${results.length} පෙන්වන්න`
                : `Show ${results.length} deals`}
            </button>
          </div>
        }
      >
        <FilterGroup title={lang === "si" ? "පිළිවෙළ" : "Sort by"}>
          {(
            [
              ["newest", UI.sortNewest],
              ["discount", UI.sortDiscount],
              ["price", UI.sortPrice],
            ] as const
          ).map(([k, label]) => (
            <Chip key={k} on={sort === k} onClick={() => setSort(k)}>
              {one(label, lang)}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title={one(UI.dealType, lang)}>
          {(Object.keys(DEAL_TYPE_LABELS) as DealType[]).map((d) => (
            <Chip
              key={d}
              on={filters.dealTypes.includes(d)}
              onClick={() =>
                onChange({
                  ...filters,
                  dealTypes: toggle(filters.dealTypes, d),
                })
              }
            >
              {one(DEAL_TYPE_LABELS[d], lang)}
            </Chip>
          ))}
        </FilterGroup>
        {showCardFilter && (
          <FilterGroup title={lang === "si" ? "කාඩ්පත් වර්ගය" : "Card type"}>
            {(
              [
                ["all", lang === "si" ? "ඕනෑම" : "Any"],
                ["credit", lang === "si" ? "ණය කාඩ්පත්" : "Credit cards"],
                ["debit", lang === "si" ? "හර කාඩ්පත්" : "Debit cards"],
              ] as const
            ).map(([k, label]) => (
              <Chip key={k} on={filters.card === k} onClick={() => onChange({ ...filters, card: k })}>
                {label}
              </Chip>
            ))}
          </FilterGroup>
        )}
        <FilterGroup title={one(UI.price, lang)}>
          {PRICE_BUCKETS.map((p) => (
            <Chip
              key={p.id}
              on={filters.price === p.id}
              onClick={() => onChange({ ...filters, price: p.id })}
            >
              {one(p.label, lang)}
            </Chip>
          ))}
        </FilterGroup>
        {brands.length > 0 && (
          <FilterGroup title={one(UI.brand, lang)}>
            {brands.map((b) => (
              <Chip
                key={b.slug}
                dot={b.brand_color}
                on={filters.brands.includes(b.slug)}
                onClick={() =>
                  onChange({
                    ...filters,
                    brands: toggle(filters.brands, b.slug),
                  })
                }
              >
                {b.name_en}
              </Chip>
            ))}
          </FilterGroup>
        )}
        {banks.length > 0 && (
          <FilterGroup title={one(UI.bank, lang)}>
            {banks.map((b) => (
              <Chip
                key={b.slug}
                dot={b.brand_color}
                on={filters.banks.includes(b.slug)}
                onClick={() =>
                  onChange({ ...filters, banks: toggle(filters.banks, b.slug) })
                }
              >
                {b.name_en}
              </Chip>
            ))}
          </FilterGroup>
        )}
      </Sheet>
    </section>
  );
}

const quickChipClass = (on: boolean) =>
  cn(
    "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95",
    on
      ? "bg-deal-red text-white shadow-badge"
      : "bg-surface text-cocoa-700 ring-1 ring-cocoa/10 hover:ring-cocoa/30",
  );

function QuickChip({
  label,
  on,
  tap,
  dot,
}: {
  label: string;
  on: boolean;
  tap: () => void;
  dot?: string;
}) {
  return (
    <button onClick={tap} aria-pressed={on} className={quickChipClass(on)}>
      {dot && (
        <span
          className="h-2 w-2 rounded-full ring-1 ring-white/60"
          style={{ background: dot }}
        />
      )}
      {label}
    </button>
  );
}

/** One restaurant on the home page: its most popular deals in a row, plus "See all". */
function BrandRow({ brand, offers, lang, sources }: { brand: Brand; offers: Offer[]; lang: Lang; sources: SourceStatus[] }) {
  const top = popularOffers(offers, 8);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-extrabold text-cocoa">
          <span className="h-3 w-3 rounded-full ring-4 ring-cocoa/5" style={{ background: brand.brand_color }} />
          {brand.name_en}
          <span className="text-sm font-bold text-cocoa-500">· {offers.length}</span>
          <Freshness sources={sources} only={[brand.slug as SourceSlug]} className="ml-1 hidden sm:inline-flex" />
        </h3>
        <Link
          href={`/brand/${brand.slug}`}
          className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-extrabold text-white shadow-sm transition hover:brightness-110"
          style={{ background: brand.brand_color }}
        >
          {lang === "si" ? "සියල්ල බලන්න" : "See all"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0">
        {top.map((o, i) => (
          <div key={o.id} className="w-[230px] shrink-0 snap-start sm:w-[calc((100%-3rem)/4)] sm:min-w-[250px]">
            <DealCard offer={o} index={i} vertical />
          </div>
        ))}
      </div>
    </div>
  );
}

function Section({
  icon,
  title,
  count,
  subtitle,
  fresh,
  action,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  subtitle?: string;
  /** "Updated 4 min ago" pills, under the title. */
  fresh?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      {/* Desktop: title and pills share one line, subtitle underneath. Phone: title, subtitle, then a scrolling pill row. */}
      <div className="mb-4 grid items-center gap-x-4 sm:grid-cols-[auto_1fr]">
        <h2 className="flex items-center gap-2 font-display text-2xl tracking-tight text-cocoa sm:text-3xl">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-deal-red text-white shadow-badge">
            {icon}
          </span>
          {title}
          <span className="ml-1 rounded-full bg-surface px-2.5 py-0.5 font-sans text-sm font-bold text-cocoa-500 ring-1 ring-cocoa/10">
            {count}
          </span>
        </h2>
        {(subtitle || fresh) && (
          <div className="ml-11 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-cocoa-500 sm:col-start-1 sm:row-start-2">
            {subtitle && <span>{subtitle}</span>}
            {fresh}
          </div>
        )}
        {action && <div className="mt-3 min-w-0 sm:col-start-2 sm:row-start-1 sm:mt-0">{action}</div>}
      </div>
      {children}
    </div>
  );
}

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-cocoa-500">
        {title}
      </h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

function Chip({
  on,
  onClick,
  dot,
  children,
}: {
  on: boolean;
  onClick: () => void;
  dot?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95",
        on
          ? "border-deal-red bg-deal-red/10 text-deal-red"
          : "border-cocoa/15 text-cocoa-700 hover:border-cocoa/30",
      )}
    >
      {dot && (
        <span className="h-2 w-2 rounded-full" style={{ background: dot }} />
      )}
      {children}
    </button>
  );
}

/**
 * Category tiles: supermarket aisles on store pages, kinds of place on the bank offers
 * page. Only groups with offers are shown, with their counts.
 */
function AisleRow({
  offers,
  counted,
  lang,
  groups,
  title,
  value,
  onPick,
}: {
  /** Every offer on the page: decides which groups exist, so the row doesn't jump around. */
  offers: Offer[];
  /** Offers matching the other filters: the numbers shown on each group. */
  counted: Offer[];
  lang: Lang;
  groups: readonly { key: string; emoji: string; en: string; si: string }[];
  title: string;
  value: string | null;
  onPick: (category: string | null) => void;
}) {
  const aisles = groups
    .filter((c) => offers.some((o) => categoryOf(o) === c.key))
    .map((c) => ({ ...c, count: counted.filter((o) => categoryOf(o) === c.key).length }));
  // E.g. before a store's items are categorised everything is "other": nothing to browse yet.
  if (aisles.length < 2) return null;

  return (
    <div className="pt-5">
      <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-cocoa-500">
        {title}
      </h2>
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {aisles.map((c) => {
          const on = value === c.key;
          // Nothing here with the current filters: dimmed, but still clickable to turn it off if it's selected.
          const empty = c.count === 0 && !on;
          return (
            <button
              key={c.key}
              onClick={() => onPick(on ? null : c.key)}
              aria-pressed={on}
              disabled={empty}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-2xl py-2 pl-2 pr-4 text-left shadow-sm ring-1 transition",
                on ? "bg-cocoa text-cream ring-cocoa active:scale-95" : "bg-surface text-cocoa ring-cocoa/10",
                !on && !empty && "hover:ring-cocoa/30 active:scale-95",
                empty && "cursor-not-allowed opacity-40 shadow-none",
              )}
            >
              <span className={cn("grid h-9 w-9 place-items-center rounded-xl text-lg", on ? "bg-cream/15" : "bg-cream-100")}>{c.emoji}</span>
              <span>
                <span className="block whitespace-nowrap text-sm font-extrabold leading-tight">{lang === "si" ? c.si : c.en}</span>
                <span className={cn("block text-xs", on ? "text-cream/70" : "text-cocoa-500")}>
                  {c.count} {lang === "si" ? "දීමනා" : c.count === 1 ? "deal" : "deals"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
