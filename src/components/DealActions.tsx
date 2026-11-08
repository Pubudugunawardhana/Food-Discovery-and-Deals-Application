"use client";

import { useState } from "react";
import { Check, Copy, Link2, MessageCircle, Share2 } from "lucide-react";
import type { Offer } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { formatLKR } from "@/lib/format";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { SaveButton } from "./SaveButton";

function trackShare(id: string) {
  if (/^[0-9a-f-]{36}$/.test(id)) void getBrowserSupabase()?.rpc("increment_offer_shares", { p_offer_id: id });
}

export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="group flex w-full items-center justify-between rounded-2xl border-2 border-dashed border-deal-red/50 bg-deal-red/5 px-4 py-3 text-left transition hover:bg-deal-red/10"
    >
      <span>
        <span className="block text-[10px] font-black uppercase tracking-widest text-deal-red">Promo code</span>
        <span className="font-mono text-xl font-bold tracking-widest text-cocoa">{code}</span>
      </span>
      <span className="flex items-center gap-1 rounded-full bg-deal-red px-3 py-1.5 text-xs font-bold text-white">
        {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {done ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

export function DealActions({ offer }: { offer: Offer }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/deal/${offer.id}` : `${BRAND.siteUrl}/deal/${offer.id}`;
  const price = offer.offer_price ? ` — ${formatLKR(offer.offer_price)}` : "";
  const who = offer.brand?.name_en ?? offer.merchant_name ?? "";
  const text = `🔥 ${who ? `${who}: ` : ""}${offer.title_en}${price}\nvia ${BRAND.name} 🦒`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SaveButton offerId={offer.id} label />
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackShare(offer.id)}
        className="flex h-11 items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-sm font-bold text-white transition hover:brightness-95"
      >
        <MessageCircle className="h-4 w-4" /> WhatsApp
      </a>
      <button onClick={copy} className="flex h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-sm font-bold text-cocoa ring-1 ring-cocoa/15 hover:ring-cocoa/30">
        {copied ? <Check className="h-4 w-4 text-deal-green" /> : <Link2 className="h-4 w-4" />} {copied ? "Copied!" : "Copy link"}
      </button>
      <button
        onClick={async () => {
          trackShare(offer.id);
          if (navigator.share) await navigator.share({ title: offer.title_en, text, url }).catch(() => {});
          else await copy();
        }}
        className="grid h-11 w-11 place-items-center rounded-full bg-surface text-cocoa ring-1 ring-cocoa/15 hover:ring-cocoa/30"
        aria-label="More share options"
      >
        <Share2 className="h-4 w-4" />
      </button>
    </div>
  );
}
