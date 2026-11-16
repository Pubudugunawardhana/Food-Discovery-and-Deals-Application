"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { SourceSlug, SourceStatus } from "@/lib/types";
import { BANKS, BANK_SOURCE, SOURCES } from "@/lib/catalog";
import { cn, timeAgo } from "@/lib/format";
import { useApp } from "@/lib/store";

/** Short name for a source: "ComBank", "Pizza Hut", "Keells". */
function sourceName(slug: SourceSlug) {
  const bank = BANKS.find((b) => BANK_SOURCE[b.slug] === slug);
  return bank?.short_name ?? SOURCES[slug]?.name ?? slug;
}

/**
 * "Updated 4 min ago" for one section, from the sources it is built from.
 * When some of them failed their last check, a second amber pill names them
 * and says when they last worked, so nobody mistakes old offers for fresh ones.
 */
export function Freshness({
  sources,
  only,
  tone = "light",
  className,
}: {
  sources: SourceStatus[];
  /** Which sources this section uses. */
  only: SourceSlug[];
  /** "dark" on coloured banners. */
  tone?: "light" | "dark";
  className?: string;
}) {
  const { lang } = useApp();
  const si = lang === "si";
  const mine = sources.filter((s) => only.includes(s.slug));
  // Times must render on the client only (avoids a hydration mismatch), and tick.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!mine.length || now === null) return null;

  const ok = mine.filter((s) => !s.last_error);
  const failed = mine.filter((s) => s.last_error);
  const latest = ok.map((s) => s.last_success_at).filter(Boolean).sort().at(-1) ?? null;
  // For the ones that failed: the oldest time they last worked.
  const failedSince = failed.map((s) => s.last_success_at).filter(Boolean).sort()[0] ?? null;

  const dark = tone === "dark";
  const pill = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold";

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {latest && (
        <span
          className={cn(pill, dark ? "bg-black/20 text-white backdrop-blur" : "bg-deal-green/10 text-deal-green")}
          title={ok.map((s) => `${sourceName(s.slug)}: ${timeAgo(s.last_success_at, now)}`).join("\n")}
        >
          <span className={cn("h-2 w-2 rounded-full", dark ? "bg-[#2BE07F]" : "bg-deal-green")} />
          {si ? "යාවත්කාලීන කළේ" : "Updated"} {timeAgo(latest, now)}
        </span>
      )}
      {failed.length > 0 && (
        <span
          className={cn(pill, dark ? "bg-deal-amber text-cocoa" : "bg-deal-amber/15 text-[#9A6412]")}
          title={failed.map((s) => `${sourceName(s.slug)}: last updated ${timeAgo(s.last_success_at, now)}`).join("\n")}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {failed.length === mine.length && mine.length === 1
            ? si
              ? `දැන් check කරන්න බැරි වුණා · අන්තිම වතාව ${timeAgo(failedSince, now)}`
              : `Couldn't check just now · last updated ${timeAgo(failedSince, now)}`
            : si
              ? `${failed.map((s) => sourceName(s.slug)).join(", ")} යාවත්කාලීන වුණේ නැහැ · ${timeAgo(failedSince, now)}`
              : `${failed.map((s) => sourceName(s.slug)).join(", ")} not updated · last ${timeAgo(failedSince, now)}`}
        </span>
      )}
    </span>
  );
}

/** Source slugs behind each kind of section. */
export const RESTAURANT_SOURCES: SourceSlug[] = ["kfc", "pizza-hut", "dominos"];
export const SUPERMARKET_SOURCES: SourceSlug[] = ["keells", "cargills", "sathosa", "glomark"];
export const BANK_SOURCES: SourceSlug[] = Object.values(BANK_SOURCE);
