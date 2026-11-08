"use client";

import { Bookmark } from "lucide-react";
import type { DailyCollection, Lang, Offer } from "@/lib/types";
import { UI, bi } from "@/lib/i18n";
import { formatLKR } from "@/lib/format";
import { OfferFlyer } from "./OfferFlyer";

export function SavedGrid({
  items,
  lang,
  onOpen,
}: {
  items: { collection: DailyCollection; offer: Offer; index: number }[];
  lang: Lang;
  onOpen: (collectionId: string, offerId: string) => void;
}) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center px-8 py-16 text-center text-sm text-white/60">
        <div className="mb-3 grid h-16 w-16 place-items-center rounded-full border-2 border-white/20">
          <Bookmark className="h-7 w-7" />
        </div>
        {bi(UI.noSaved, lang)}
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-3 gap-[2px] md:grid-cols-4 md:gap-1 lg:grid-cols-5">
      {items.map(({ collection, offer }) => (
        <li key={offer.id} className="relative aspect-[3/4] overflow-hidden bg-ink-700 md:rounded-md">
          <button onClick={() => onOpen(collection.id, offer.id)} className="block h-full w-full" aria-label={offer.title_en}>
            <div className="pointer-events-none h-full w-full">
              <OfferFlyer offer={offer} lang="en" chrome={false} />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-6 text-left">
              <p className="truncate text-[10px] font-extrabold">{offer.brand.name_en}</p>
              {offer.offer_price != null && <p className="text-[10px] font-bold text-deal-amber">{formatLKR(offer.offer_price)}</p>}
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
