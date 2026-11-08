"use client";

import { motion } from "framer-motion";
import { Eye, Layers } from "lucide-react";
import type { DailyCollection, Lang } from "@/lib/types";
import { formatCount } from "@/lib/format";
import { DateCover } from "./DateCover";

/** Instagram/TikTok-profile style 3-column grid of daily collections. */
export function CollectionGrid({
  collections,
  totals,
  today,
  lang,
  onOpen,
}: {
  collections: DailyCollection[];
  /** unfiltered offer count per collection id */
  totals: Record<string, number>;
  today: string;
  lang: Lang;
  onOpen: (collectionId: string) => void;
}) {
  return (
    <ul className="grid grid-cols-3 gap-[2px] md:grid-cols-4 md:gap-1 lg:grid-cols-5">
      {collections.map((c, i) => {
        const isToday = c.collection_date === today;
        const narrowed = c.offers.length < (totals[c.id] ?? c.offers.length);
        return (
          <motion.li
            key={c.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.03, 0.3) }}
            className="relative aspect-[3/4] overflow-hidden bg-ink-700 md:rounded-md"
          >
            <button
              onClick={() => onOpen(c.id)}
              className="group block h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-deal-orange"
              aria-label={`${c.collection_date}: ${c.offers.length} offers, ${c.view_count} views`}
            >
              <DateCover
                collection={{ ...c, offerCount: totals[c.id] ?? c.offers.length }}
                lang={lang}
                isToday={isToday}
                className="transition duration-300 group-hover:scale-[1.04]"
              />

              <span className="absolute right-1.5 top-1.5 z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.7)]" aria-hidden>
                <Layers className="h-4 w-4" />
              </span>

              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-[11px] font-bold text-white">
                <span className="flex items-center gap-1 drop-shadow">
                  <Eye className="h-3.5 w-3.5" /> {formatCount(c.view_count)}
                </span>
                {narrowed && (
                  <span className="rounded-sm bg-deal-orange px-1 text-[10px] font-black text-ink-900">
                    {c.offers.length}/{totals[c.id]}
                  </span>
                )}
              </div>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}
