"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, Loader2, LogIn, LogOut, Pencil, Settings, Wallet } from "lucide-react";
import type { Bank, MyCard, Offer } from "@/lib/types";
import { bankCode } from "@/lib/catalog";
import { usableWith } from "@/lib/filters";
import { useApp } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/format";
import { LangToggle } from "../LangToggle";
import { ThemeToggle } from "../ThemeToggle";
import { LogOutConfirm } from "../ConfirmDialog";

type BankOffer = Pick<Offer, "id" | "banks">;
const CARD_TYPES: MyCard["card"][] = ["credit", "debit"];

export function ProfileView({ offers, banks }: { offers: BankOffer[]; banks: Bank[] }) {
  const { lang, user, authReady, myCards, toggleCard, saved, signOut, hydrated, needsLogin } = useApp();
  const si = lang === "si";
  const [confirmOut, setConfirmOut] = useState(false);
  const usable = offers.filter((o) => usableWith(o, myCards)).length;
  const countFor = (card: MyCard) => offers.filter((o) => usableWith(o, [card])).length;

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-5 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
      {/* Account */}
      <section className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5 sm:p-6">
        {!authReady ? (
          <div className="flex h-16 items-center justify-center text-cocoa-300">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : user ? (
          <Account />
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cream-200 text-2xl">🦒</div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl tracking-tight text-cocoa">{si ? "මගේ profile" : "My profile"}</h1>
              <p className="text-sm text-cocoa-500">
                {isSupabaseConfigured
                  ? si
                    ? "ලොග් වුණාම ඔබේ කාඩ්පත් සහ සුරැකි දීමනා ඕනෑම device එකක තියෙනවා."
                    : "Log in to pick your cards and save deals — on every device."
                  : si
                    ? "ඔබේ කාඩ්පත් මේ device එකේ save වෙනවා."
                    : "Your cards are saved on this device."}
              </p>
            </div>
            {isSupabaseConfigured && (
              <div className="flex gap-2">
                <Link href="/login" className="flex h-11 items-center gap-1.5 rounded-full bg-deal-red px-5 text-sm font-extrabold text-white shadow-badge">
                  <LogIn className="h-4 w-4" /> {si ? "ලොග් වන්න" : "Log in"}
                </Link>
                <Link href="/login?mode=signup" className="flex h-11 items-center rounded-full bg-cream-200 px-5 text-sm font-extrabold text-cocoa hover:bg-cream-300">
                  {si ? "Sign up" : "Sign up"}
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* My cards (needs an account when accounts are on) */}
      {(user || !isSupabaseConfigured) && (
      <section id="cards" className="scroll-mt-24 rounded-3xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-deal-red text-white shadow-badge">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl tracking-tight text-cocoa">{si ? "මගේ කාඩ්පත්" : "My cards"}</h2>
            <p className="text-sm text-cocoa-500">
              {si
                ? "ඔබ ළඟ තියෙන කාඩ්පත් තෝරන්න. ඒවාට වැඩ කරන දීමනා අපි ✓ ලකුණින් පෙන්නනවා."
                : "Tick the cards you have. Offers that work with them get a ✓ Your card badge."}
            </p>
          </div>
        </div>

        <ul className="mt-5 divide-y divide-cocoa/5">
          {banks.map((b) => (
            <li key={b.slug} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-black text-white" style={{ background: b.brand_color }}>
                {bankCode(b)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-extrabold text-cocoa">{b.short_name}</span>
                <span className="block truncate text-[11px] text-cocoa-500">{b.name_en}</span>
              </span>
              <span className="flex shrink-0 gap-1.5">
                {CARD_TYPES.map((card) => {
                  const on = hydrated && myCards.some((c) => c.bank === b.slug && c.card === card);
                  return (
                    <button
                      key={card}
                      onClick={() => toggleCard({ bank: b.slug, card })}
                      aria-pressed={on}
                      aria-label={`${b.short_name} ${card} card`}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95",
                        on ? "bg-deal-green text-white" : "bg-cream-200 text-cocoa-700 hover:bg-cream-300",
                      )}
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                      {card === "credit" ? (si ? "ණය" : "Credit") : si ? "හර" : "Debit"}
                      <span className={cn("text-[10px]", on ? "text-white/80" : "text-cocoa-300")}>{countFor({ bank: b.slug, card })}</span>
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>

        <Link
          href={myCards.length ? "/bank-offers?mine=1" : "/bank-offers"}
          className={cn(
            "mt-4 flex h-12 items-center justify-center gap-2 rounded-full text-sm font-extrabold transition",
            myCards.length ? "bg-deal-red text-white shadow-badge hover:brightness-105" : "bg-cream-200 text-cocoa-500",
          )}
        >
          {myCards.length
            ? si
              ? `ඔබේ කාඩ්පත් වලට දීමනා ${usable}ක් බලන්න`
              : `See ${usable} offers for your cards`
            : si
              ? "කාඩ්පතක් තෝරන්න"
              : "Pick a card to see your offers"}
          {myCards.length > 0 && <ArrowRight className="h-4 w-4" />}
        </Link>
        {!user && myCards.length > 0 && isSupabaseConfigured && (
          <p className="mt-2 text-center text-xs text-cocoa-500">
            {si ? "මේ කාඩ්පත් මේ device එකේ විතරයි. ඕනෑම තැනක ගන්න ලොග් වන්න." : "Saved on this device only — log in to keep them everywhere."}
          </p>
        )}
      </section>

      )}

      </div>

      {/* Sidebar: saved, settings, log out */}
      <aside className={cn("grid gap-5 lg:sticky lg:top-24 lg:grid-cols-1", !needsLogin && "sm:grid-cols-2")}>
        {!needsLogin && (
        <Link href="/saved" className="flex items-center gap-3 rounded-3xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5 transition hover:-translate-y-0.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-cream-200 text-deal-red">
            <Heart className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block font-extrabold text-cocoa">{si ? "සුරැකි දීමනා" : "Saved deals"}</span>
            <span className="block text-sm text-cocoa-500">{hydrated ? saved.size : "–"} {si ? "දීමනා" : saved.size === 1 ? "deal" : "deals"}</span>
          </span>
          <ArrowRight className="h-4 w-4 text-cocoa-300" />
        </Link>
        )}
        <section className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5">
          <h2 className="mb-3 flex items-center gap-2 font-extrabold text-cocoa">
            <Settings className="h-4 w-4 text-cocoa-500" /> {si ? "සැකසුම්" : "Settings"}
          </h2>
          <div className="flex items-center justify-between gap-3 text-sm text-cocoa-700">
            {si ? "භාෂාව" : "Language"} <LangToggle />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-sm text-cocoa-700">
            {si ? "Theme (ලා / තද)" : "Theme (light / dark)"} <ThemeToggle />
          </div>
        </section>

        {user && (
          <button
            onClick={() => setConfirmOut(true)}
            className="flex h-12 items-center justify-center gap-2 rounded-3xl bg-surface text-sm font-extrabold text-cocoa-500 shadow-card ring-1 ring-cocoa/5 transition hover:text-deal-red sm:col-span-2 lg:col-span-1"
          >
            <LogOut className="h-4 w-4" /> {si ? "ලොග් අවුට් වන්න" : "Log out"}
          </button>
        )}
      </aside>

      <LogOutConfirm
        open={confirmOut}
        si={si}
        icon={<LogOut className="h-6 w-6" />}
        onCancel={() => setConfirmOut(false)}
        onConfirm={async () => {
          await signOut();
          setConfirmOut(false);
        }}
      />
    </div>
  );
}

/** Signed-in header: avatar, editable name, email. */
function Account() {
  const { user, updateName, lang } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    const err = await updateName(trimmed.slice(0, 60));
    setBusy(false);
    setError(err);
    if (!err) setEditing(false);
  };

  return (
    <div className="flex items-center gap-4">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-deal-amber to-deal-red font-display text-2xl text-white shadow-badge">
        {user.name.slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <form onSubmit={save} className="flex gap-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              className="h-10 min-w-0 flex-1 rounded-xl bg-cream-100 px-3 text-sm text-cocoa outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-orange"
            />
            <button disabled={busy} className="rounded-xl bg-deal-red px-4 text-sm font-bold text-white disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : lang === "si" ? "Save" : "Save"}
            </button>
          </form>
        ) : (
          <h1 className="flex items-center gap-2 font-display text-2xl tracking-tight text-cocoa">
            <span className="truncate">{user.name}</span>
            <button onClick={() => setEditing(true)} className="rounded-full p-1.5 text-cocoa-300 hover:bg-cream-200 hover:text-cocoa" aria-label="Edit name">
              <Pencil className="h-4 w-4" />
            </button>
          </h1>
        )}
        <p className="truncate text-sm text-cocoa-500">{user.email}</p>
        {error && <p className="text-xs text-deal-red">{error}</p>}
      </div>
    </div>
  );
}
