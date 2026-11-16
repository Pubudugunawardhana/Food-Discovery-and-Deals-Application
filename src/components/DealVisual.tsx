"use client";

import Image from "next/image";
import { useState } from "react";
import type { Offer } from "@/lib/types";
import { cn } from "@/lib/format";
import { headline } from "@/lib/offerText";
import { OPTIMIZED_HOST } from "@/lib/images";

const EMOJI: Record<string, string> = { kfc: "🍗", "pizza-hut": "🍕", dominos: "🍕" };

/**
 * Offer artwork from the official site (fetched and cached by our server via the
 * Next.js image optimizer for known hosts). Bank offers usually come with
 * a merchant logo, shown whole on white; restaurant photos fill the frame.
 * If there is no image, or the official site refuses to serve it, a designed
 * placeholder is shown instead.
 */
export function DealVisual({ offer, className, priority }: { offer: Offer; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const color = offer.brand?.brand_color ?? offer.banks[0]?.brand_color ?? "#E3262F";

  if (offer.image_url && !failed) {
    const logo = offer.source === "hnb";
    // Packshots (Lanka Sathosa) are shown whole on white, like their own site does.
    const packshot = offer.source === "sathosa" || offer.source === "glomark";
    const fit = logo ? "object-contain p-[12%]" : packshot ? "object-contain p-[6%]" : "object-cover";
    return (
      <div className={cn("relative overflow-hidden", logo || packshot ? "bg-white" : "bg-cream-200", className)}>
        {OPTIMIZED_HOST.test(offer.image_url) ? (
          <Image
            src={offer.image_url}
            alt=""
            fill
            sizes="(max-width: 560px) 40vw, (max-width: 1024px) 50vw, 25vw"
            priority={priority}
            onError={() => setFailed(true)}
            className={fit}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={offer.image_url}
            alt=""
            loading={priority ? "eager" : "lazy"}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={cn("h-full w-full", fit)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={cn("relative grid place-items-center overflow-hidden text-white", className)}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, ${color}, #1a0d05)` }}
    >
      <div
        className="pointer-events-none absolute inset-[-40%] opacity-[0.12]"
        style={{ background: "repeating-conic-gradient(#fff 0deg 8deg, transparent 8deg 20deg)" }}
      />
      <div className="relative px-3 text-center">
        <div className="text-4xl drop-shadow-lg sm:text-5xl">{EMOJI[offer.brand?.slug ?? ""] ?? "🍽️"}</div>
        <div className="mt-1 font-display text-[clamp(1.1rem,5vw,1.9rem)] leading-none tracking-tight drop-shadow">{headline(offer)}</div>
        {offer.promo_code && (
          <div className="mx-auto mt-2 w-fit rounded-md border-2 border-dashed border-white/70 px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest">
            {offer.promo_code}
          </div>
        )}
      </div>
    </div>
  );
}
