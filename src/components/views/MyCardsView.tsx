"use client";

import Link from "next/link";
import { Check, LogIn, Wallet } from "lucide-react";
import type { Bank, MyCard, Offer } from "@/lib/types";
import { bankCode } from "@/lib/catalog";
import { usableWith } from "@/lib/filters";
import { useApp } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/format";
import { DealGrid } from "../DealCard";

const CARD_TYPES: MyCard["card"][] = ["credit", "debit"];

/** "My cards": pick the bank cards you have, then see every deal they unlock. */
export function MyCardsView({ offers, banks }: { offers: Offer[]; banks: Bank[] }) {
  const { lang, myCards, toggleCard, hydrated, authReady, needsLogin } = useApp();
  const si = lang === "si";
  const bankOffers = offers.filter((o) => o.banks.length);
  const countFor = (card: MyCard) => bankOffers.filter((o) => usableWith(o, [card])).length;
  const mine = bankOffers.filter((o) => usableWith(o, myCards)).sort((a, b) => (b.discount_percent ?? 0) - (a.discount_percent ?? 0));
  const ready = hydrated && (authReady || !isSupabaseConfigured);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-3 font-display text-4xl tracking-tight text-cocoa">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-deal-red text-white shadow-badge">
          <Wallet className="h-5 w-5" />
        </span>
        {si ? "මගේ කාඩ්පත්" : "My cards"}
      </h1>
      <p className="mt-3 text-sm text-cocoa-500">
        {si
          ? "ඔබ ළඟ තියෙන කාඩ්පත් තෝරන්න. ඒවාට වැඩ කරන දීමනා පහළින් පෙන්නනවා."
          : "Tick the cards you have — every food offer they work with shows up below."}
      </p>

      <div className="mt-8">
        {needsLogin ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-6 py-16 text-center shadow-card">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-deal-red/10 text-deal-red">
              <LogIn className="h-7 w-7" />
            </span>
            <p className="font-display text-2xl tracking-tight text-cocoa">{si ? "ඔබේ කාඩ්පත් තෝරන්න ලොග් වන්න" : "Log in to add your cards"}</p>
            <p className="max-w-sm text-sm text-cocoa-500">
              {si
                ? "ඔබේ කාඩ්පත් account එකේ save වෙනවා — ඕනෑම device එකකින් ඔබට ගැලපෙන දීමනා බලන්න."
                : "Your cards are kept in your account, so you see the offers that work for you on any device."}
            </p>
            <div className="flex gap-2">
              <Link href="/login?next=/my-cards" className="rounded-full bg-deal-red px-5 py-2.5 text-sm font-extrabold text-white shadow-badge">
                {si ? "ලොග් වන්න" : "Log in"}
              </Link>
              <Link href="/login?mode=signup&next=/my-cards" className="rounded-full bg-cream-200 px-5 py-2.5 text-sm font-extrabold text-cocoa hover:bg-cream-300">
                {si ? "Account එකක් හදන්න" : "Create account"}
              </Link>
            </div>
          </div>
        ) : !ready ? null : (
          <>
            {/* Card picker */}
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {banks.map((b) => {
                const picked = myCards.filter((c) => c.bank === b.slug).length;
                return (
                  <li
                    key={b.slug}
                    className={cn(
                      "flex items-center gap-3 rounded-3xl bg-surface p-4 shadow-card ring-1 transition",
                      picked ? "ring-deal-green/40" : "ring-cocoa/5",
                    )}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[10px] font-black text-white" style={{ background: b.brand_color }}>
                      {bankCode(b)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-cocoa">{b.short_name}</span>
                      <span className={cn("block truncate text-[11px]", picked ? "font-bold text-deal-green" : "text-cocoa-500")}>
                        {picked ? (si ? `කාඩ්පත් ${picked}ක්` : `${picked} card${picked > 1 ? "s" : ""} added`) : b.name_en}
                      </span>
                    </span>
                    <span className="flex shrink-0 gap-1.5">
                      {CARD_TYPES.map((card) => {
                        const on = myCards.some((c) => c.bank === b.slug && c.card === card);
                        return (
                          <button
                            key={card}
                            onClick={() => toggleCard({ bank: b.slug, card })}
                            aria-pressed={on}
                            aria-label={`${b.short_name} ${card} card`}
                            className={cn(
                              "flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95",
                              on ? "bg-deal-green text-white" : "bg-cream-200 text-cocoa-700 hover:bg-cream-300",
                            )}
                          >
                            {on && <Check className="h-3 w-3" strokeWidth={3} />}
                            {card === "credit" ? (si ? "ණය" : "Credit") : si ? "හර" : "Debit"}
                            <span className={cn("text-[10px]", on ? "text-white/80" : "text-cocoa-300")}>{countFor({ bank: b.slug, card })}</span>
                          </button>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Offers for your cards */}
            <h2 className="mt-12 font-display text-2xl tracking-tight text-cocoa">
              {myCards.length
                ? si
                  ? `ඔබේ කාඩ්පත් වලට දීමනා ${mine.length}ක්`
                  : `${mine.length} offer${mine.length === 1 ? "" : "s"} for your cards`
                : si
                  ? "ඔබේ කාඩ්පත් වලට දීමනා"
                  : "Offers for your cards"}
            </h2>
            <div className="mt-5">
              {mine.length ? (
                <DealGrid offers={mine} />
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface py-16 text-center shadow-card">
                  <Wallet className="h-12 w-12 text-cocoa-300" />
                  <p className="max-w-xs font-semibold text-cocoa-500">
                    {myCards.length
                      ? si
                        ? "දැනට මේ කාඩ්පත් වලට දීමනා නැහැ."
                        : "No live offers for these cards right now."
                      : si
                        ? "උඩින් කාඩ්පතක් තෝරන්න."
                        : "Pick a card above to see its offers."}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
