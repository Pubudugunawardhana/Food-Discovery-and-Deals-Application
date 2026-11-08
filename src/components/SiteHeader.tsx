"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CreditCard, Heart } from "lucide-react";
import { useApp } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { BANKS, BRANDS } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { Mascot } from "./Mascot";
import { LangToggle } from "./LangToggle";

export function SiteHeader() {
  const { saved, hydrated, lang } = useApp();
  const path = usePathname();
  const links = BRANDS.map((b) => ({ href: `/brand/${b.slug}`, label: b.name_en }));

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-cocoa/5 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={`${BRAND.name} home`}>
          <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-deal-amber to-deal-orange shadow-badge">
            <Mascot className="mt-2 w-10" tag={false} />
          </span>
          <span className="leading-none">
            <span className="block font-display text-lg tracking-tight text-cocoa">{BRAND.name}</span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-deal-red">
              {lang === "si" ? "ආහාර දීමනා · ශ්‍රී ලංකා" : "Food deals · Sri Lanka"}
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Brands">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-semibold transition",
                path === l.href ? "bg-cocoa text-white" : "text-cocoa-700 hover:bg-cream-200",
              )}
            >
              {l.label}
            </Link>
          ))}
          <BankNav path={path} lang={lang} />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LangToggle className="hidden sm:flex" />
          <Link
            href="/saved"
            className={cn(
              "relative flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition",
              path === "/saved" ? "bg-deal-red text-white" : "bg-cream-200 text-cocoa hover:bg-cream-300",
            )}
          >
            <Heart className={cn("h-4 w-4", path === "/saved" && "fill-white")} />
            <span className="hidden sm:inline">{lang === "si" ? "සුරැකි" : "Saved"}</span>
            {hydrated && saved.size > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-deal-red px-1 text-[10px] font-black text-white ring-2 ring-white">
                {saved.size}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}

/** "Bank offers" header item: one pill that opens a menu of the banks. */
function BankNav({ path, lang }: { path: string; lang: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const active = path.startsWith("/bank/");

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition",
          active ? "bg-cocoa text-white" : open ? "bg-cream-200 text-cocoa" : "text-cocoa-700 hover:bg-cream-200",
        )}
      >
        <CreditCard className="h-4 w-4" />
        {lang === "si" ? "බැංකු දීමනා" : "Bank offers"}
        <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl bg-white p-2 shadow-lift ring-1 ring-cocoa/10">
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-black uppercase tracking-widest text-cocoa-500">
            {lang === "si" ? "කාඩ්පත් දීමනා" : "Restaurant card offers"}
          </p>
          {BANKS.map((b) => {
            const on = path === `/bank/${b.slug}`;
            return (
              <Link
                key={b.slug}
                href={`/bank/${b.slug}`}
                role="menuitem"
                className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 transition", on ? "bg-deal-red/10" : "hover:bg-cream-200")}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-black text-white" style={{ background: b.brand_color }}>
                  {b.short_name.slice(0, 4)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-extrabold", on ? "text-deal-red" : "text-cocoa")}>{b.short_name}</span>
                  <span className="block truncate text-[11px] font-semibold text-cocoa-500">{b.name_en}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
