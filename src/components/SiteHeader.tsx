"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogIn, UserRound } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useApp } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { BRANDS } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { Mascot } from "./Mascot";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const { saved, hydrated, lang, user, authReady } = useApp();
  const path = usePathname();
  const links = BRANDS.map((b) => ({
    href: `/brand/${b.slug}`,
    label: b.name_en,
  }));

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-cocoa/5 bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2"
          aria-label={`${BRAND.name} home`}
        >
          <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-deal-amber to-deal-orange shadow-badge">
            <Mascot className="mt-2 w-10" tag={false} />
          </span>
          <span className="leading-none">
            <span className="block font-display text-lg tracking-tight text-cocoa">
              {BRAND.name}
            </span>
          </span>
        </Link>

        <nav
          className="ml-4 hidden items-center gap-1 lg:flex"
          aria-label="Brands"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-semibold transition",
                path === l.href
                  ? "bg-cocoa text-cream"
                  : "text-cocoa-700 hover:bg-cream-200",
              )}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/bank-offers"
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-semibold transition",
              path === "/bank-offers"
                ? "bg-cocoa text-cream"
                : "text-cocoa-700 hover:bg-cream-200",
            )}
          >
            {lang === "si" ? "බැංකු දීමනා" : "Bank offers"}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LangToggle />
          <ThemeToggle className="hidden sm:grid" />
          {user ? (
            // Signed in: first letter of their name, opens the profile.
            <Link
              href="/profile"
              aria-label={`Profile: ${user.name}`}
              title={user.name}
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black transition",
                path === "/profile" ? "bg-cocoa text-cream" : "bg-gradient-to-br from-deal-amber to-deal-red text-white hover:brightness-110",
              )}
            >
              {user.name.slice(0, 1).toUpperCase()}
            </Link>
          ) : !authReady ? (
            // Still checking the session: keep the space so nothing jumps.
            <span className="h-9 w-9 shrink-0" aria-hidden />
          ) : isSupabaseConfigured ? (
            // Signed out: a clear "Log in" button.
            <Link
              href="/login"
              aria-label={lang === "si" ? "ලොග් වන්න" : "Log in"}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold transition sm:px-3.5",
                path === "/login" ? "bg-cocoa text-cream" : "bg-cream-200 text-cocoa hover:bg-cream-300",
              )}
            >
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">{lang === "si" ? "ලොග් වන්න" : "Log in"}</span>
            </Link>
          ) : (
            // Accounts not set up: My cards still lives on the profile page (this device only).
            <Link
              href="/profile"
              aria-label="My cards"
              title="My cards"
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full transition",
                path === "/profile" ? "bg-cocoa text-cream" : "bg-cream-200 text-cocoa hover:bg-cream-300",
              )}
            >
              <UserRound className="h-4 w-4" />
            </Link>
          )}
          {/* Saved deals belong to an account: only shown once signed in (or when accounts are off). */}
          {(user || !isSupabaseConfigured) && (
          <Link
            href="/saved"
            className={cn(
              "relative flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition",
              path === "/saved"
                ? "bg-deal-red text-white"
                : "bg-cream-200 text-cocoa hover:bg-cream-300",
            )}
          >
            <Heart
              className={cn("h-4 w-4", path === "/saved" && "fill-white")}
            />
            <span className="hidden sm:inline">
              {lang === "si" ? "සුරැකි" : "Saved"}
            </span>
            {hydrated && saved.size > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-deal-red px-1 text-[10px] font-black text-white ring-2 ring-surface">
                {saved.size}
              </span>
            )}
          </Link>
          )}
        </div>
      </div>
    </header>
  );
}
