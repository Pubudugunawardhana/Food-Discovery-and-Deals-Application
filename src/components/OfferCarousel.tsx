"use client";

import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Clock, Eye, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { DailyCollection } from "@/lib/types";
import { useApp } from "@/lib/store";
import { DEAL_TYPE_LABELS, UI, bi } from "@/lib/i18n";
import { cn, expiryLabel, formatCount, parseISODate } from "@/lib/format";
import { OfferFlyer } from "./OfferFlyer";
import { EngagementBar } from "./EngagementBar";
import { CommentsSheet } from "./CommentsSheet";
import { ShareSheet } from "./ShareSheet";

const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 450;

const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%", opacity: 0.6 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? "-35%" : "35%", opacity: 0, scale: 0.94 }),
};

/**
 * Full-screen TikTok "photo mode" style viewer for one daily collection.
 * Swipe ←/→ between flyers, swipe ↓ to close. Keyboard: ←/→/Esc.
 */
export function OfferCarousel({
  collection,
  initialIndex = 0,
  onClose,
  onIndexChange,
  totalInDay,
}: {
  collection: DailyCollection;
  initialIndex?: number;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
  /** number of offers in the unfiltered collection (to show "3 of 5 matching") */
  totalInDay: number;
}) {
  const { lang } = useApp();
  const [[index, dir], setPage] = useState<[number, number]>([Math.min(initialIndex, collection.offers.length - 1), 0]);
  const [sheet, setSheet] = useState<"comments" | "share" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const count = collection.offers.length;
  // Clamp: the list can shrink while open (e.g. un-saving an offer in the Saved viewer).
  const current = Math.min(index, Math.max(0, count - 1));
  const offer = collection.offers[current];
  const d = parseISODate(collection.collection_date);

  const go = useCallback(
    (delta: number) => {
      setPage(([i]) => {
        const from = Math.min(i, count - 1);
        const next = Math.max(0, Math.min(count - 1, from + delta));
        return next === from ? [from, 0] : [next, delta];
      });
      setExpanded(false);
    },
    [count],
  );

  useEffect(() => onIndexChange?.(current), [current, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheet) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [go, onClose, sheet]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (Math.abs(offset.y) > Math.abs(offset.x)) {
      if (offset.y > 140 || velocity.y > 800) onClose();
      return;
    }
    if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) go(1);
    else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) go(-1);
  };

  if (!offer) return null;
  const expiry = expiryLabel(offer.expires_at);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-center bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${collection.title_en} — ${d.weekday.en} ${d.day} ${d.monthShort}`}
    >
      <motion.div
        className="relative h-[100dvh] w-full max-w-[480px] overflow-hidden bg-ink-900 md:my-auto md:h-[min(100dvh,900px)] md:rounded-3xl md:ring-1 md:ring-white/10"
        initial={{ scale: 0.92, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 60 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        {/* Slides */}
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={offer.id}
            className="absolute inset-0 touch-none"
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ x: { type: "spring", stiffness: 340, damping: 34 }, opacity: { duration: 0.2 } }}
            drag
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={{ left: current < count - 1 ? 0.7 : 0.15, right: current > 0 ? 0.7 : 0.15, top: 0, bottom: 0.5 }}
            onDragEnd={onDragEnd}
          >
            <OfferFlyer offer={offer} lang={lang} priority />
          </motion.div>
        </AnimatePresence>

        {/* Preload neighbours */}
        <div className="hidden" aria-hidden>
          {[collection.offers[current - 1], collection.offers[current + 1]].map(
            (o) =>
              o?.flyer_image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={o.id} src={o.flyer_image_url} alt="" />
              ),
          )}
        </div>

        {/* Top gradient + progress + header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/70 via-black/30 to-transparent pb-10 pt-[max(env(safe-area-inset-top),0.75rem)]">
          <div className="flex gap-1 px-3" role="tablist" aria-label="Offers">
            {collection.offers.map((o, i) => (
              <button
                key={o.id}
                role="tab"
                aria-selected={i === current}
                aria-label={`Offer ${i + 1} of ${count}`}
                onClick={() => setPage([i, i > current ? 1 : -1])}
                className="pointer-events-auto h-1 flex-1 overflow-hidden rounded-full bg-white/25"
              >
                <motion.span
                  className="block h-full bg-white"
                  initial={false}
                  animate={{ width: i <= current ? "100%" : "0%" }}
                  transition={{ duration: 0.25 }}
                />
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 px-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-deal-orange to-deal-red text-center leading-none ring-2 ring-white/80">
              <span className="text-[13px] font-black">{d.day}</span>
              <span className="-mt-2 text-[7px] font-bold">{d.monthShort}</span>
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate font-extrabold">
                {lang === "si" && collection.title_si ? collection.title_si : collection.title_en}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/70">
                <span>
                  {d.weekday.en}
                  {lang !== "en" && <span className="font-sinhala"> · {d.weekday.si}</span>}
                </span>
                <span className="flex items-center gap-0.5">
                  <Eye className="h-3 w-3" /> {formatCount(collection.view_count)}
                </span>
                <span>
                  {current + 1}/{count}
                  {count < totalInDay && ` ${lang === "si" ? "ගැළපෙන" : "matching"}`}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-black/30 backdrop-blur transition hover:bg-black/50"
              aria-label="Close viewer"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Desktop arrows */}
        {current > 0 && (
          <button
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25 md:grid"
            aria-label="Previous offer"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        {current < count - 1 && (
          <button
            onClick={() => go(1)}
            className="absolute right-2 top-[40%] z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25 md:grid"
            aria-label="Next offer"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}

        {/* Engagement rail */}
        <EngagementBar
          offer={offer}
          onComment={() => setSheet("comments")}
          onShare={() => setSheet("share")}
          className="absolute bottom-36 right-2 z-30"
        />

        {/* Caption */}
        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pr-20 pt-16">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded px-1.5 py-0.5 text-[11px] font-black uppercase text-white" style={{ background: offer.brand.brand_color }}>
              {offer.brand.name_en}
            </span>
            <span className="rounded bg-deal-orange px-1.5 py-0.5 text-[11px] font-black uppercase text-ink-900">
              {bi(DEAL_TYPE_LABELS[offer.deal_type], lang === "both" ? "en" : lang)}
            </span>
            {expiry && (
              <span
                className={cn(
                  "flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold",
                  expiry.expired ? "bg-white/15 text-white/60" : expiry.urgent ? "bg-deal-red text-white" : "bg-white text-ink-900",
                )}
              >
                <Clock className="h-3 w-3" />
                {expiry.text}
              </span>
            )}
          </div>

          <button onClick={() => setExpanded((v) => !v)} className="block w-full text-left" aria-expanded={expanded}>
            <p className="text-[15px] font-extrabold leading-snug">
              {lang === "si" && offer.title_si ? offer.title_si : offer.title_en}
            </p>
            {lang === "both" && offer.title_si && <p className="font-sinhala text-sm text-white/80">{offer.title_si}</p>}
            <p className={cn("mt-1 text-[13px] leading-snug text-white/80", !expanded && "line-clamp-1")}>
              {lang !== "si" && offer.description_en}
              {lang === "both" && offer.description_si && <br />}
              {lang !== "en" && offer.description_si && <span className="font-sinhala">{offer.description_si}</span>}
            </p>
            {expanded && (
              <div className="mt-2 space-y-1 text-[11px] text-white/60">
                {offer.banks.length > 0 && (
                  <p>
                    <b className="text-white/80">{bi(UI.validWith, lang === "both" ? "en" : lang)}:</b>{" "}
                    {offer.banks.map((b) => `${b.name_en}${b.discount_percent ? ` (${b.discount_percent}%)` : ""}`).join(", ")}
                  </p>
                )}
                {offer.terms && <p>{offer.terms}</p>}
              </div>
            )}
            {!expanded && <span className="text-[11px] font-bold text-white/50">{bi(UI.terms, lang === "both" ? "en" : lang)} · more</span>}
          </button>
        </div>

        <CommentsSheet offer={offer} open={sheet === "comments"} onClose={() => setSheet(null)} />
        <ShareSheet collection={collection} offer={offer} open={sheet === "share"} onClose={() => setSheet(null)} />
      </motion.div>
    </motion.div>
  );
}
