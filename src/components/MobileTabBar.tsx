"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, Heart, Home, LogIn, ShoppingCart, UtensilsCrossed } from "lucide-react";
import { RESTAURANTS, SUPERMARKETS } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { Sheet } from "./Sheet";
import { MenuList, restaurantItems, supermarketItems } from "./RestaurantsMenu";

type Panel = "food" | "stores" | null;

/** Phones and tablets: an app-style tab bar at the bottom of the screen (the header menus are desktop only). */
export function MobileTabBar() {
  const { lang, user, saved, hydrated } = useApp();
  const path = usePathname();
  const [panel, setPanel] = useState<Panel>(null);
  const si = lang === "si";

  useEffect(() => setPanel(null), [path]);

  const onBrand = (list: { slug: string }[]) => list.some((b) => path === `/brand/${b.slug}`);
  const account = user || !isSupabaseConfigured;

  const item = "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1.5 pb-1 text-[11px] font-bold leading-none transition active:scale-95";
  const tone = (on: boolean) => (on ? "text-deal-red" : "text-cocoa-500");
  const label = (text: string) => <span className={cn("max-w-full truncate", si && "font-sinhala text-[10px]")}>{text}</span>;

  return (
    <>
      <nav
        aria-label={si ? "ප්‍රධාන මෙනුව" : "Main"}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-cocoa/10 bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgba(36,20,10,.35)] lg:hidden"
      >
        <div className="mx-auto flex h-16 max-w-xl items-stretch px-1">
          <Link href="/" className={cn(item, tone(path === "/"))} aria-current={path === "/" ? "page" : undefined}>
            <Home className={cn("h-6 w-6", path === "/" && "fill-deal-red/15")} />
            {label(si ? "මුල" : "Home")}
          </Link>
          <button type="button" onClick={() => setPanel("food")} className={cn(item, tone(onBrand(RESTAURANTS) || panel === "food"))}>
            <UtensilsCrossed className="h-6 w-6" />
            {label(si ? "අවන්හල්" : "Food")}
          </button>
          <button type="button" onClick={() => setPanel("stores")} className={cn(item, tone(onBrand(SUPERMARKETS) || panel === "stores"))}>
            <ShoppingCart className="h-6 w-6" />
            {label(si ? "සුපර්" : "Stores")}
          </button>
          <Link href="/bank-offers" className={cn(item, tone(path === "/bank-offers"))} aria-current={path === "/bank-offers" ? "page" : undefined}>
            <CreditCard className="h-6 w-6" />
            {label(si ? "බැංකු" : "Banks")}
          </Link>
          {account ? (
            <Link href="/saved" className={cn(item, tone(path === "/saved"))} aria-current={path === "/saved" ? "page" : undefined}>
              <span className="relative">
                <Heart className={cn("h-6 w-6", path === "/saved" && "fill-deal-red")} />
                {hydrated && saved.size > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal-red px-1 text-[9px] font-black text-white ring-2 ring-surface">
                    {saved.size}
                  </span>
                )}
              </span>
              {label(si ? "සුරැකි" : "Saved")}
            </Link>
          ) : (
            <Link href="/login" className={cn(item, tone(path === "/login"))}>
              <LogIn className="h-6 w-6" />
              {label(si ? "ලොග් වන්න" : "Log in")}
            </Link>
          )}
        </div>
      </nav>

      <Sheet open={panel === "food"} onClose={() => setPanel(null)} title={si ? "අවන්හල්" : "Restaurants"}>
        <MenuList items={restaurantItems(lang, path)} onPick={() => setPanel(null)} />
      </Sheet>
      <Sheet open={panel === "stores"} onClose={() => setPanel(null)} title={si ? "සුපර්මාර්කට්" : "Supermarkets"}>
        <MenuList items={supermarketItems(lang, path)} onPick={() => setPanel(null)} />
      </Sheet>
    </>
  );
}
