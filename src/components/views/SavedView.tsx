"use client";

import Link from "next/link";
import { Heart, LogIn } from "lucide-react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { UI, one } from "@/lib/i18n";
import { DealGrid } from "../DealCard";

export function SavedView({ offers }: { offers: Offer[] }) {
  const { saved, hydrated, lang, needsLogin } = useApp();
  const si = lang === "si";
  const list = offers.filter((o) => saved.has(o.id));
  // Saved ids whose offer is no longer live.
  const gone = hydrated ? saved.size - list.length : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-3 font-display text-4xl tracking-tight text-cocoa">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-deal-red text-white shadow-badge">
          <Heart className="h-5 w-5 fill-white" />
        </span>
        {one(UI.savedDeals, lang)}
      </h1>
      {gone > 0 && !needsLogin && (
        <p className="mt-3 text-sm text-cocoa-500">
          {gone} saved {gone === 1 ? "deal has" : "deals have"} ended and {gone === 1 ? "is" : "are"} no longer shown.
        </p>
      )}
      <div className="mt-8">
        {needsLogin ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-6 py-16 text-center shadow-card">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-deal-red/10 text-deal-red">
              <LogIn className="h-7 w-7" />
            </span>
            <p className="font-display text-2xl tracking-tight text-cocoa">{si ? "සුරැකි දීමනා බලන්න ලොග් වන්න" : "Log in to see your saved deals"}</p>
            <p className="max-w-sm text-sm text-cocoa-500">
              {si ? "❤️ ඔබපු දීමනා ඔබේ account එකේ save වෙනවා — ඕනෑම device එකකින් බලන්න පුළුවන්." : "Deals you ❤️ are kept in your account, so you can see them on any device."}
            </p>
            <div className="flex gap-2">
              <Link href="/login?next=/saved" className="rounded-full bg-deal-red px-5 py-2.5 text-sm font-extrabold text-white shadow-badge">
                {si ? "ලොග් වන්න" : "Log in"}
              </Link>
              <Link href="/login?mode=signup&next=/saved" className="rounded-full bg-cream-200 px-5 py-2.5 text-sm font-extrabold text-cocoa hover:bg-cream-300">
                {si ? "Account එකක් හදන්න" : "Create account"}
              </Link>
            </div>
          </div>
        ) : !hydrated ? null : list.length ? (
          <DealGrid offers={list} />
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface py-20 text-center shadow-card">
            <Heart className="h-12 w-12 text-cocoa-300" />
            <p className="max-w-xs font-semibold text-cocoa-500">{one(UI.noSaved, lang)}</p>
            <Link href="/" className="rounded-full bg-deal-red px-5 py-2.5 text-sm font-extrabold text-white shadow-badge">
              {lang === "si" ? "දීමනා බලන්න" : "Browse deals"}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
