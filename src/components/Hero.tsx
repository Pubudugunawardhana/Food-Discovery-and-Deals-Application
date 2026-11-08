"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ExternalLink, Radio, Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { sourceSite } from "@/lib/catalog";
import { UI, one } from "@/lib/i18n";
import { formatLKR, timeAgo } from "@/lib/format";
import { DealVisual } from "./DealVisual";
import { headline } from "@/lib/offerText";
import { Mascot } from "./Mascot";

export function Hero({
  featured,
  total,
  updatedAt,
  query,
  onQuery,
}: {
  featured: Offer[];
  total: number;
  updatedAt: string | null;
  query: string;
  onQuery: (q: string) => void;
}) {
  const { lang } = useApp();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const deal = featured[i % Math.max(featured.length, 1)];
  // "Updated X min ago" must render on the client only (avoids hydration mismatch).
  const [ago, setAgo] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setAgo(timeAgo(updatedAt));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [updatedAt]);

  useEffect(() => {
    if (paused || featured.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % featured.length), 4500);
    return () => clearInterval(t);
  }, [paused, featured.length]);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-deal-red via-[#EE3D24] to-deal-orange text-white">
      <div className="bg-dots absolute inset-0" />
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-deal-amber/30 blur-3xl" />
      <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-[#8E0E14]/40 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pb-20 lg:pt-16">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-black/15 px-3 py-1.5 text-xs font-bold backdrop-blur">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7CFFB2] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#2BE07F]" />
            </span>
            <b>{total}</b> {one(UI.liveDeals, lang)}
            {ago && (
              <>
                <span className="opacity-50">·</span> {one(UI.updated, lang)} {ago}
              </>
            )}
          </div>

          <h1 className="font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95] tracking-tight drop-shadow-[0_3px_0_rgba(0,0,0,.12)]">
            {lang === "si" ? (
              <span className="font-sinhala font-bold leading-tight">{UI.heroTitle.si}</span>
            ) : (
              <>
                Every food deal
                <br />
                in Sri Lanka.
                <br />
                <span className="text-deal-amber">One place.</span>
              </>
            )}
          </h1>
          {lang === "both" && <p className="mt-3 font-sinhala text-lg font-semibold text-white/90">{UI.heroTitle.si}</p>}
          <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">{lang === "si" ? <span className="font-sinhala">{UI.heroSub.si}</span> : UI.heroSub.en}</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("deals")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="mt-7 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 shadow-2xl"
          >
            <Search className="ml-3 h-5 w-5 shrink-0 text-cocoa-300" />
            <input
              type="search"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder={one(UI.searchPlaceholder, lang)}
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-cocoa outline-none placeholder:text-cocoa-300 [&::-webkit-search-cancel-button]:hidden"
            />
            <button className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-cocoa px-5 text-sm font-extrabold text-white transition hover:bg-black">
              {lang === "si" ? "සොයන්න" : "Find deals"} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
            {["KFC bucket", "1+1 pizza", "HNB", "ComBank"].map((q) => (
              <button
                key={q}
                onClick={() => {
                  onQuery(q);
                  document.getElementById("deals")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur transition hover:bg-white/25"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {deal && (
          <div className="relative mx-auto w-full max-w-md lg:max-w-none" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <Mascot className="absolute -left-10 -top-16 z-20 hidden w-28 -rotate-12 drop-shadow-xl sm:block" />
            <div className="absolute -top-3 right-3 z-20 flex items-center gap-1.5 rounded-full bg-cocoa sm:-right-3 px-3 py-1.5 text-xs font-black uppercase tracking-wide shadow-xl">
              <Radio className="h-3.5 w-3.5 text-deal-amber" /> {lang === "si" ? "උණුසුම්ම දීමනා" : "Hot right now"}
            </div>
            <div className="relative overflow-hidden rounded-[28px] bg-white text-cocoa shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] ring-4 ring-white/30">
              <AnimatePresence mode="wait">
                <motion.div key={deal.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
                  <Link href={`/deal/${deal.id}`} className="block">
                    <div className="relative">
                      <DealVisual offer={deal} className="aspect-[16/10]" priority />
                      <span className="absolute bottom-3 left-3 rounded-xl bg-deal-red px-3 py-1.5 font-display text-2xl leading-none text-white shadow-badge">
                        {headline(deal)}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="text-xs font-bold uppercase tracking-wider text-cocoa-500">{deal.brand?.name_en ?? deal.merchant_name}</div>
                      <h2 className="mt-1 line-clamp-2 text-xl font-extrabold leading-tight">{deal.title_en}</h2>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="font-display text-2xl">{deal.offer_price ? formatLKR(deal.offer_price) : deal.promo_code ?? ""}</span>
                        <span className="flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1.5 text-xs font-bold">
                          {sourceSite(deal.source)} <ExternalLink className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-4 flex justify-center gap-1.5">
              {featured.map((f, n) => (
                <button
                  key={f.id}
                  onClick={() => setI(n)}
                  aria-label={`Show deal ${n + 1}`}
                  className={`h-2 rounded-full transition-all ${n === i % featured.length ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/70"}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
