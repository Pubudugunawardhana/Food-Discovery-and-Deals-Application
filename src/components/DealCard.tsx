"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Clock, CreditCard, ExternalLink, Sparkles } from "lucide-react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { sourceSite } from "@/lib/catalog";
import { CARD_TYPE_LABELS, DEAL_TYPE_LABELS, UI, one } from "@/lib/i18n";
import { cn, expiryLabel, formatLKR, isNew } from "@/lib/format";
import { usableWith } from "@/lib/filters";
import { DealVisual } from "./DealVisual";
import { headline } from "@/lib/offerText";
import { SaveButton } from "./SaveButton";

/** `vertical`: always the tall card (image on top), e.g. in narrow horizontal scrollers on phones. */
export function DealCard({ offer, index = 0, vertical = false }: { offer: Offer; index?: number; vertical?: boolean }) {
  const { lang, myCards } = useApp();
  const mine = usableWith(offer, myCards);
  const expiry = expiryLabel(offer.expires_at);
  const fresh = isNew(offer.first_seen_at);
  const who = offer.brand?.name_en ?? offer.merchant_name ?? offer.banks[0]?.short_name ?? "";
  const color = offer.brand?.brand_color ?? offer.banks[0]?.brand_color ?? "#E3262F";
  const still = useReducedMotion();
  // Only the first few cards fade in. Animating (and re-measuring) hundreds of cards made long
  // lists shake on phones whenever the URL bar showed or hid while scrolling.
  const Article = index < 8 && !still ? motion.article : "article";
  const anim =
    Article === "article"
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.3, delay: index * 0.04 },
        };

  return (
    <Article
      {...anim}
      className={cn(
        "group relative flex overflow-hidden rounded-2xl bg-surface shadow-card transition duration-300 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-lift",
        vertical ? "h-full flex-col" : "flex-row min-[560px]:flex-col",
        mine ? "ring-2 ring-deal-green/70" : "ring-1 ring-cocoa/5",
      )}
    >
      <Link href={`/deal/${offer.id}`} className="absolute inset-0 z-10" aria-label={offer.title_en} />

      <div className={cn("relative shrink-0 overflow-hidden", vertical ? "w-auto" : "w-[38%] min-[560px]:w-auto")}>
        <DealVisual
          offer={offer}
          className={cn(
            "transition duration-500 [@media(hover:hover)]:group-hover:scale-[1.03]",
            vertical ? "aspect-[4/3] h-auto" : "h-full min-h-[148px] min-[560px]:aspect-[4/3] min-[560px]:h-auto",
          )}
        />
        <div className="absolute left-2.5 top-2.5 z-20 flex flex-col items-start gap-1.5">
          <span className="rounded-lg bg-deal-red px-2 py-1 font-display text-sm leading-none text-white shadow-badge">{headline(offer)}</span>
          {fresh && (
            <span className="flex items-center gap-1 rounded-md bg-deal-amber px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-night">
              <Sparkles className="h-3 w-3" /> {one(UI.new, lang)}
            </span>
          )}
        </div>
        <SaveButton
          offerId={offer.id}
          className={cn(
            "absolute z-20",
            vertical ? "right-2.5 top-2.5" : "bottom-2 left-2 min-[560px]:bottom-auto min-[560px]:left-auto min-[560px]:right-2.5 min-[560px]:top-2.5",
          )}
        />
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col", vertical ? "p-3.5" : "p-3 min-[560px]:p-3.5")}>
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          <span className="truncate text-cocoa-500">{who}</span>
          <span className="ml-auto shrink-0 rounded bg-cream-200 px-1.5 py-0.5 text-[10px] text-cocoa-700">
            {one(DEAL_TYPE_LABELS[offer.deal_type], lang)}
          </span>
        </div>

        <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-cocoa">{offer.title_en}</h3>
        {offer.description_en && <p className="mt-0.5 line-clamp-1 text-xs text-cocoa-500">{offer.description_en}</p>}

        {offer.banks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {offer.banks.map((b) => (
              <span key={b.slug} className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: b.brand_color }}>
                <CreditCard className="h-3 w-3" /> {b.short_name}
                <span className="font-semibold opacity-85">· {one(CARD_TYPE_LABELS[b.card_type], lang)}</span>
              </span>
            ))}
            {mine && (
              <span className="flex items-center gap-1 rounded-full bg-deal-green px-2 py-0.5 text-[10px] font-bold text-white">
                <Check className="h-3 w-3" strokeWidth={3} /> {lang === "si" ? "ඔබේ කාඩ්පත" : "Your card"}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="shrink-0">
            {/* Normal price, struck through, and how much you save. */}
            {offer.offer_price != null && offer.original_price != null && offer.original_price > offer.offer_price && (
              <div className="mb-1 flex items-baseline gap-1.5 whitespace-nowrap text-[11px] font-bold leading-none">
                <span className="text-cocoa-300 line-through">{formatLKR(offer.original_price)}</span>
                {/* Phone row layout is too narrow for it; the % badge already shows the saving there. */}
                <span className={cn("text-deal-green", !vertical && "hidden min-[560px]:inline")}>
                  {lang === "si" ? "ඉතිරි" : "Save"} {formatLKR(offer.original_price - offer.offer_price)}
                </span>
              </div>
            )}
            {offer.offer_price != null ? (
              <div className="whitespace-nowrap font-display text-xl leading-none text-cocoa">{formatLKR(offer.offer_price)}</div>
            ) : offer.promo_code ? (
              <div className="font-mono text-sm font-bold tracking-wider text-deal-red">{offer.promo_code}</div>
            ) : null}
            {expiry && !expiry.expired && (
              <div className={cn("mt-1 flex items-center gap-1 text-[11px] font-semibold", expiry.urgent ? "text-deal-red" : "text-cocoa-500")}>
                <Clock className="h-3 w-3" /> {expiry.text}
              </div>
            )}
          </div>
          <a
            href={offer.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-20 flex min-w-0 items-center gap-1 rounded-full bg-cocoa px-3 py-1.5 text-[11px] font-bold text-cream transition hover:bg-deal-red hover:text-white"
          >
            <span className="truncate">{sourceSite(offer.source)}</span> <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </div>
    </Article>
  );
}

export const DEAL_GRID = "grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4";

export function DealGrid({ offers }: { offers: Offer[] }) {
  return (
    <div className={DEAL_GRID}>
      {offers.map((o, i) => (
        <DealCard key={o.id} offer={o} index={i} />
      ))}
    </div>
  );
}
