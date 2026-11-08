"use client";

import { BadgeCheck, Bell, Flame, MessageCircle } from "lucide-react";
import { useApp } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { UI, bi } from "@/lib/i18n";
import { formatCount } from "@/lib/format";
import { Mascot } from "./Mascot";
import { LangToggle } from "./LangToggle";

export function ProfileHeader({ posts, totalLikes, totalOffers }: { posts: number; totalLikes: number; totalOffers: number }) {
  const { lang } = useApp();
  const whatsappChannel = `https://wa.me/?text=${encodeURIComponent(`${BRAND.name} — daily food deals in Sri Lanka 🦒🍗 ${BRAND.siteUrl}`)}`;

  return (
    <header className="px-4 pb-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-base font-extrabold">
          {BRAND.handle}
          <BadgeCheck className="h-4 w-4 fill-deal-orange text-ink-900" aria-label="Verified" />
        </div>
        <LangToggle />
      </div>

      <div className="flex items-center gap-5">
        <div className="relative shrink-0">
          <div className="rounded-full bg-gradient-to-tr from-deal-amber via-deal-orange to-deal-red p-[3px]">
            <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full border-[3px] border-ink-900 bg-[#FFE9C7]">
              <Mascot className="mt-3 w-[78px]" tag={false} />
            </div>
          </div>
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-deal-red px-1.5 py-px text-[9px] font-black uppercase tracking-wider text-white shadow-badge">
            Live
          </span>
        </div>

        <dl className="grid flex-1 grid-cols-3 text-center">
          {[
            { v: posts, l: UI.posts },
            { v: 182_400, l: UI.followers },
            { v: totalLikes, l: UI.likes },
          ].map((s) => (
            <div key={s.l.en}>
              <dt className="sr-only">{s.l.en}</dt>
              <dd className="text-lg font-extrabold leading-tight">{formatCount(s.v)}</dd>
              <dd className="text-[11px] text-white/60">{lang === "si" ? s.l.si : s.l.en}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-3 space-y-0.5 text-sm">
        <h1 className="font-extrabold">
          {BRAND.name} <span className="font-sinhala font-semibold text-white/70">· {BRAND.nameSi}</span>
        </h1>
        {lang !== "si" && <p className="text-white/80">{BRAND.taglineEn}</p>}
        {lang !== "en" && <p className="font-sinhala text-white/80">{BRAND.taglineSi}</p>}
        <p className="flex items-center gap-1 text-deal-amber">
          <Flame className="h-3.5 w-3.5" /> {totalOffers} {bi(UI.offers, lang === "both" ? "en" : lang)} · KFC · Pizza Hut · HNB · ComBank
        </p>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
        <button className="flex items-center justify-center gap-1.5 rounded-lg bg-deal-red py-2 text-sm font-bold shadow-badge transition active:scale-95">
          <Bell className="h-4 w-4" /> Follow
        </button>
        <a
          href={whatsappChannel}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-white/10 py-2 text-sm font-bold transition hover:bg-white/15 active:scale-95"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
        <a
          href="/admin"
          className="grid place-items-center rounded-lg bg-white/10 px-3 text-xs font-bold text-white/70 transition hover:bg-white/15"
          aria-label="Admin dashboard"
        >
          CMS
        </a>
      </div>
    </header>
  );
}
