"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Music2, Share2 } from "lucide-react";
import type { DailyCollection, Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { UI, bi } from "@/lib/i18n";
import { formatLKR } from "@/lib/format";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Sheet } from "./Sheet";

export function shareUrlFor(collection: DailyCollection, offer: Offer) {
  const origin = typeof window !== "undefined" ? window.location.origin : BRAND.siteUrl;
  return `${origin}/?c=${collection.collection_date}&o=${encodeURIComponent(offer.id)}`;
}

function trackShare(offerId: string) {
  void getBrowserSupabase()?.rpc("increment_offer_shares", { p_offer_id: offerId });
}

export function ShareSheet({
  collection,
  offer,
  open,
  onClose,
}: {
  collection: DailyCollection | null;
  offer: Offer | null;
  open: boolean;
  onClose: () => void;
}) {
  const { lang } = useApp();
  const [copied, setCopied] = useState(false);
  if (!collection || !offer) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;

  const url = shareUrlFor(collection, offer);
  const price = offer.offer_price != null ? ` — ${formatLKR(offer.offer_price)}` : "";
  const banks = offer.banks.length ? ` 💳 ${offer.banks.map((b) => b.short_name).join(" / ")}` : "";
  const text = `🔥 ${offer.brand.name_en}: ${offer.title_en}${price}${banks}\n${offer.title_si ?? ""}\nvia ${BRAND.name} 🦒`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const native = async () => {
    trackShare(offer.id);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${offer.brand.name_en} — ${offer.title_en}`, text, url });
      } catch {
        /* user cancelled */
      }
    } else {
      await copy();
    }
  };

  // TikTok has no public web share intent: copy the caption + link, then open TikTok
  // (on mobile, the native share sheet above also lists the TikTok app).
  const tiktok = async () => {
    trackShare(offer.id);
    await copy();
    window.open("https://www.tiktok.com/upload", "_blank", "noopener,noreferrer");
  };

  const targets = [
    {
      id: "whatsapp",
      label: "WhatsApp",
      bg: "#25D366",
      icon: <MessageCircle className="h-6 w-6" />,
      href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
    },
    { id: "tiktok", label: "TikTok", bg: "#111", icon: <Music2 className="h-6 w-6" />, onClick: tiktok },
    {
      id: "copy",
      label: copied ? bi(UI.linkCopied, lang === "both" ? "en" : lang) : "Copy link",
      bg: "#34343F",
      icon: copied ? <Check className="h-6 w-6" /> : <Copy className="h-6 w-6" />,
      onClick: copy,
    },
    { id: "more", label: "More", bg: "#E3262F", icon: <Share2 className="h-6 w-6" />, onClick: native },
  ];

  return (
    <Sheet open={open} onClose={onClose} zIndex={80} title={bi(UI.share, lang)}>
      <div className="mb-4 rounded-xl bg-white/5 p-3 text-xs text-white/70">
        <p className="line-clamp-2 font-semibold text-white">{offer.title_en}</p>
        <p className="mt-1 truncate text-white/50">{url}</p>
      </div>
      <div className="grid grid-cols-4 gap-3 pb-2">
        {targets.map((t) =>
          t.href ? (
            <a
              key={t.id}
              href={t.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackShare(offer.id)}
              className="flex flex-col items-center gap-1.5 text-[11px] font-semibold"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full" style={{ background: t.bg }}>
                {t.icon}
              </span>
              {t.label}
            </a>
          ) : (
            <button key={t.id} onClick={t.onClick} className="flex flex-col items-center gap-1.5 text-center text-[11px] font-semibold">
              <span className="grid h-14 w-14 place-items-center rounded-full ring-1 ring-white/10" style={{ background: t.bg }}>
                {t.icon}
              </span>
              {t.label}
            </button>
          ),
        )}
      </div>
    </Sheet>
  );
}
