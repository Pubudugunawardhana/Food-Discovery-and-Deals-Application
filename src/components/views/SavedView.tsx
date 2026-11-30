"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckSquare, Heart, LogIn, Trash2, X } from "lucide-react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { UI, one } from "@/lib/i18n";
import { cn } from "@/lib/format";
import { DEAL_GRID, DealCard } from "../DealCard";

export function SavedView({ offers }: { offers: Offer[] }) {
  const { saved, hydrated, lang, needsLogin, setSavedMany } = useApp();
  const si = lang === "si";
  const list = offers.filter((o) => saved.has(o.id));
  // Saved ids whose offer is no longer live.
  const liveIds = new Set(list.map((o) => o.id));
  const goneIds = hydrated ? [...saved].filter((id) => !liveIds.has(id)) : [];
  const gone = goneIds.length;

  // Select mode: tick several cards and remove them in one go.
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [undo, setUndo] = useState<string[] | null>(null);
  const allPicked = list.length > 0 && list.every((o) => picked.has(o.id));

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  const stopSelecting = () => {
    setSelecting(false);
    setPicked(new Set());
  };
  const flip = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const remove = (ids: string[]) => {
    if (!ids.length) return;
    setSavedMany(ids, false);
    setUndo(ids);
    stopSelecting();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-3 font-display text-4xl tracking-tight text-cocoa">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-deal-red text-white shadow-badge">
          <Heart className="h-5 w-5 fill-white" />
        </span>
        {one(UI.savedDeals, lang)}
        {!needsLogin && list.length > 0 && !selecting && (
          <button
            type="button"
            onClick={() => setSelecting(true)}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 font-sans text-sm font-bold tracking-normal text-cocoa shadow-card ring-1 ring-cocoa/10 transition hover:ring-cocoa/30"
          >
            <CheckSquare className="h-4 w-4" /> {si ? "තෝරන්න" : "Select"}
          </button>
        )}
      </h1>
      {gone > 0 && !needsLogin && (
        <p className="mt-3 text-sm text-cocoa-500">
          {si
            ? `සුරැකි දීමනා ${gone}ක් අවසන් වී ඇති නිසා පෙන්වන්නේ නැහැ.`
            : `${gone} saved ${gone === 1 ? "deal has" : "deals have"} ended and ${gone === 1 ? "is" : "are"} no longer shown.`}{" "}
          <button type="button" onClick={() => remove(goneIds)} className="font-bold text-deal-red underline-offset-2 hover:underline">
            {si ? "ඉවත් කරන්න" : "Clear them"}
          </button>
        </p>
      )}

      {/* Selection toolbar: stays at the top while scrolling. */}
      {selecting && (
        <div className="sticky top-20 z-40 mt-6 flex items-center gap-1.5 rounded-2xl bg-cocoa px-2 py-2.5 text-cream shadow-lift sm:gap-2 sm:px-3">
          <button
            type="button"
            onClick={stopSelecting}
            aria-label={si ? "අවලංගු කරන්න" : "Cancel"}
            className="grid h-8 w-8 place-items-center rounded-full transition hover:bg-cream/10"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="mr-auto whitespace-nowrap text-sm font-bold">{si ? `${picked.size}ක් තෝරා ඇත` : `${picked.size} selected`}</span>
          <button
            type="button"
            onClick={() => setPicked(allPicked ? new Set() : new Set(list.map((o) => o.id)))}
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold ring-1 ring-cream/30 transition hover:bg-cream/10"
          >
            {allPicked ? (si ? "කිසිවක් නැහැ" : "Select none") : si ? "සියල්ල තෝරන්න" : "Select all"}
          </button>
          <button
            type="button"
            disabled={!picked.size}
            onClick={() => remove([...picked])}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-deal-red px-3 py-1.5 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" /> {si ? "ඉවත් කරන්න" : "Remove"}
            {picked.size > 0 && ` (${picked.size})`}
          </button>
        </div>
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
          <div className={DEAL_GRID}>
            {list.map((o, i) => {
              const on = picked.has(o.id);
              return (
                <div key={o.id} className={cn("relative rounded-2xl transition", selecting && on && "ring-4 ring-deal-red")}>
                  <DealCard offer={o} index={i} />
                  {selecting && (
                    // Covers the card so a tap selects it instead of opening the deal.
                    <button
                      type="button"
                      onClick={() => flip(o.id)}
                      aria-pressed={on}
                      aria-label={`${on ? "Unselect" : "Select"} ${o.title_en}`}
                      className={cn("absolute inset-0 z-30 rounded-2xl transition", on ? "bg-deal-red/10" : "hover:bg-cocoa/5")}
                    >
                      <span
                        className={cn(
                          "absolute bottom-2 left-2 grid h-9 w-9 min-[560px]:bottom-auto min-[560px]:left-auto min-[560px]:right-2.5 min-[560px]:top-2.5 place-items-center rounded-full shadow-md ring-2 transition",
                          on ? "bg-deal-red text-white ring-white" : "bg-surface text-transparent ring-cocoa/20",
                        )}
                      >
                        <Check className="h-5 w-5" strokeWidth={3} />
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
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

      {/* Undo for the last removal. */}
      <AnimatePresence>
        {undo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto lg:bottom-5 flex max-w-sm items-center gap-3 rounded-2xl bg-cocoa px-4 py-3 text-sm font-semibold text-cream shadow-lift"
          >
            <span className="mr-auto">{si ? `දීමනා ${undo.length}ක් ඉවත් කළා` : `Removed ${undo.length} ${undo.length === 1 ? "deal" : "deals"}`}</span>
            <button
              type="button"
              onClick={() => {
                setSavedMany(undo, true);
                setUndo(null);
              }}
              className="font-extrabold text-deal-amber hover:underline"
            >
              {si ? "ආපසු" : "Undo"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
