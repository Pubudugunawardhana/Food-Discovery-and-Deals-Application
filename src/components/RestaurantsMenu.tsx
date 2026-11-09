"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import { BRANDS } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";

const BRAND_INFO: Record<string, { emoji: string; en: string; si: string }> = {
  kfc: { emoji: "🍗", en: "Fried chicken, buckets & combos", si: "බැදපු චිකන්, බකට් සහ කොම්බෝ" },
  "pizza-hut": { emoji: "🍕", en: "Pizzas, pastas & meal deals", si: "පීසා, පැස්ටා සහ meal deals" },
  dominos: { emoji: "🍕", en: "Pizzas, sides & 1+1 offers", si: "පීසා, sides සහ 1+1 දීමනා" },
};

/** Header "Restaurants" item: opens a panel with every restaurant we watch. */
export function RestaurantsMenu() {
  const { lang } = useApp();
  const si = lang === "si";
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const active = path.startsWith("/brand/");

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

  const more = [
    { href: "/", en: "All food deals", si: "සියලු ආහාර දීමනා" },
    { href: "/bank-offers", en: "Bank card offers", si: "බැංකු කාඩ්පත් දීමනා" },
    { href: "/bank-offers?card=credit", en: "Credit card offers", si: "ණය කාඩ්පත් දීමනා" },
    { href: "/bank-offers?card=debit", en: "Debit card offers", si: "හර කාඩ්පත් දීමනා" },
  ];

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
        {si ? "අවන්හල්" : "Restaurants"}
        <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-3 w-[560px] animate-pop rounded-[1.75rem] bg-surface p-6 shadow-2xl ring-1 ring-cocoa/10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg tracking-tight text-cocoa">{si ? "අවන්හල්" : "Restaurants"}</h2>
            <button
              onClick={() => setOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-full text-cocoa-500 transition hover:bg-cream-200 hover:text-cocoa"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-[1.3fr_1fr] gap-6">
            <ul className="space-y-1">
              {BRANDS.map((b) => {
                const info = BRAND_INFO[b.slug];
                const here = path === `/brand/${b.slug}`;
                return (
                  <li key={b.slug}>
                    <Link
                      href={`/brand/${b.slug}`}
                      className={cn("flex items-center gap-3 rounded-2xl p-2 transition hover:bg-cream-100", here && "bg-cream-100")}
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl shadow-sm" style={{ background: b.brand_color }}>
                        {info?.emoji ?? "🍽️"}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-extrabold text-cocoa">{b.name_en}</span>
                        <span className="block truncate text-xs text-cocoa-500">{info ? (si ? info.si : info.en) : ""}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="border-l border-cocoa/5 pl-6">
              <p className="mb-2 text-[11px] font-black uppercase tracking-[0.15em] text-cocoa-300">{si ? "තවත්" : "More"}</p>
              <ul className="space-y-0.5">
                {more.map((m) => (
                  <li key={m.href}>
                    <Link href={m.href} className="block rounded-xl px-2 py-2 text-sm text-cocoa-700 transition hover:bg-cream-100 hover:text-cocoa">
                      {si ? m.si : m.en}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
