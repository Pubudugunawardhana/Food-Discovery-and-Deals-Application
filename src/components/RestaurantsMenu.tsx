"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import { BANKS, RESTAURANTS, SUPERMARKETS, bankCode } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import type { Lang } from "@/lib/types";

const BRAND_INFO: Record<string, { emoji: string; en: string; si: string }> = {
  kfc: { emoji: "🍗", en: "Fried chicken, buckets & combos", si: "බැදපු චිකන්, බකට් සහ කොම්බෝ" },
  "pizza-hut": { emoji: "🍕", en: "Pizzas, pastas & meal deals", si: "පීසා, පැස්ටා සහ meal deals" },
  dominos: { emoji: "🍕", en: "Pizzas, sides & 1+1 offers", si: "පීසා, sides සහ 1+1 දීමනා" },
  keells: { emoji: "🛒", en: "Keells Deals & Nexus prices", si: "Keells Deals සහ Nexus මිල" },
  cargills: { emoji: "🛒", en: "Deals of the Month", si: "මාසයේ දීමනා" },
  sathosa: { emoji: "🧺", en: "Promotions & price off", si: "ප්‍රවර්ධන සහ මිල අඩු කිරීම්" },
  glomark: { emoji: "🛍️", en: "Best deals · % off", si: "හොඳම දීමනා · % අඩු" },
};

interface MenuItem {
  href: string;
  name: string;
  sub: string;
  tile: React.ReactNode;
  color: string;
  current?: boolean;
}



const brandItems = (list: typeof RESTAURANTS, lang: Lang, path: string, fallback: string): MenuItem[] =>
  list.map((b) => {
    const info = BRAND_INFO[b.slug];
    return {
      href: `/brand/${b.slug}`,
      name: b.name_en,
      sub: info ? (lang === "si" ? info.si : info.en) : "",
      tile: <span className="text-xl">{info?.emoji ?? fallback}</span>,
      color: b.brand_color,
      current: path === `/brand/${b.slug}`,
    };
  });

/** Every restaurant we watch, as menu rows (header dropdown and the phone tab bar sheet). */
export const restaurantItems = (lang: Lang, path: string) => brandItems(RESTAURANTS, lang, path, "🍽️");
/** Keells, Cargills… as menu rows. */
export const supermarketItems = (lang: Lang, path: string) => brandItems(SUPERMARKETS, lang, path, "🛒");

/** Header "Restaurants" item: every restaurant we watch. */
export function RestaurantsMenu() {
  const { lang } = useApp();
  const path = usePathname();
  return (
    <NavMenu
      label={lang === "si" ? "අවන්හල්" : "Restaurants"}
      active={RESTAURANTS.some((b) => path === `/brand/${b.slug}`)}
      items={restaurantItems(lang, path)}
    />
  );
}

/** Header "Supermarkets" item: Keells, Cargills… */
export function SupermarketsMenu() {
  const { lang } = useApp();
  const path = usePathname();
  return (
    <NavMenu
      label={lang === "si" ? "සුපර්මාර්කට්" : "Supermarkets"}
      active={SUPERMARKETS.some((b) => path === `/brand/${b.slug}`)}
      items={supermarketItems(lang, path)}
    />
  );
}

/** Header "Bank offers" item: all bank offers, then one entry per bank. */
export function BankOffersMenu() {
  const { lang } = useApp();
  const si = lang === "si";
  const path = usePathname();
  return (
    <NavMenu
      label={si ? "බැංකු දීමනා" : "Bank offers"}
      active={path === "/bank-offers"}
      columns={2}
      width="w-[520px]"
      items={[
        {
          href: "/bank-offers",
          name: si ? "සියලු බැංකු දීමනා" : "All bank offers",
          sub: si ? `බැංකු ${BANKS.length} · ණය සහ හර` : `${BANKS.length} banks · credit & debit`,
          tile: <span className="text-xl">💳</span>,
          color: "#E3262F",
        },
        ...BANKS.map((b) => ({
          href: `/bank-offers?bank=${b.slug}`,
          name: b.short_name,
          sub: b.name_en,
          tile: <span className="text-[10px] font-black text-white">{bankCode(b)}</span>,
          color: b.brand_color,
        })),
      ]}
    />
  );
}

function NavMenu({
  label,
  active,
  items,
  columns = 1,
  width = "w-[360px]",
}: {
  label: string;
  active: boolean;
  items: MenuItem[];
  columns?: 1 | 2;
  width?: string;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [path]);

  return (
    <div ref={root} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          "flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold transition",
          active || open ? "bg-cocoa text-cream" : "text-cocoa-700 hover:bg-cream-200",
        )}
      >
        {label}
        <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className={cn("absolute left-0 top-full z-50 mt-3 animate-pop rounded-[1.75rem] bg-surface p-6 shadow-2xl ring-1 ring-cocoa/10", width)}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg tracking-tight text-cocoa">{label}</h2>
            <button
              onClick={() => setOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-full text-cocoa-500 transition hover:bg-cream-200 hover:text-cocoa"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <MenuList items={items} columns={columns} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

/** The brand rows inside a menu. */
export function MenuList({ items, columns = 1, onPick }: { items: MenuItem[]; columns?: 1 | 2; onPick?: () => void }) {
  return (
    <ul className={cn("gap-1", columns === 2 ? "grid grid-cols-2" : "space-y-1")}>
      {items.map((it) => (
        <li key={it.href}>
          <Link
            href={it.href}
            onClick={onPick}
            className={cn("flex items-center gap-3 rounded-2xl p-2 transition hover:bg-cream-100", it.current && "bg-cream-100")}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl shadow-sm" style={{ background: it.color }}>
              {it.tile}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-extrabold text-cocoa">{it.name}</span>
              <span className="block truncate text-xs text-cocoa-500">{it.sub}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
