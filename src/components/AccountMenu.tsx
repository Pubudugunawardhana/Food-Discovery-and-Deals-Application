"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Heart, Languages, LogOut, Moon, ShieldCheck, UserRound, Wallet, X } from "lucide-react";
import { BANKS } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { LogOutConfirm } from "./ConfirmDialog";

/**
 * Avatar button + account panel (Google-account style). Everything the profile
 * page offers — cards, saved deals, language, theme, log out — right from the
 * header, without leaving the page.
 */
export function AccountMenu() {
  const { user, lang, myCards, saved, hydrated, signOut } = useApp();
  const si = lang === "si";
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Close on outside click, Esc and page change.
  useEffect(() => {
    if (!open) return;
    // A confirm box opened from the panel lives outside it (portal): leave the panel open for it.
    const inDialog = (t: EventTarget | null) => !!(t as Element | null)?.closest?.("[data-keep-menu]") || !!document.querySelector("[data-keep-menu]");
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && !inDialog(e.target) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !inDialog(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [path]);

  if (!user) return null;
  const initial = user.name.slice(0, 1).toUpperCase();
  const cardSummary = myCards.length
    ? myCards
        .slice(0, 2)
        .map((c) => `${BANKS.find((b) => b.slug === c.bank)?.short_name ?? c.bank} ${c.card === "credit" ? "Credit" : "Debit"}`)
        .join(", ") + (myCards.length > 2 ? ` +${myCards.length - 2}` : "")
    : si
      ? "කාඩ්පතක් තෝරලා නැහැ"
      : "No cards picked yet";

  const row = "flex w-full items-center gap-3.5 px-4 py-3.5 text-left text-[15px] font-semibold text-cocoa transition hover:bg-cream-100";

  return (
    // No `relative` here: the panel anchors to the header row so it lines up with its right edge.
    <div ref={root}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Account: ${user.name}`}
        title={user.name}
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black transition",
          open ? "bg-cocoa text-cream ring-4 ring-deal-orange/30" : "bg-gradient-to-br from-deal-amber to-deal-red text-white hover:brightness-110",
        )}
      >
        {initial}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={si ? "ගිණුම" : "Account"}
          className="fixed inset-x-3 top-[4.5rem] z-50 max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-[1.75rem] bg-cream-200 p-3 shadow-2xl ring-1 ring-cocoa/10 sm:absolute sm:inset-x-auto sm:right-6 sm:top-full sm:mt-2 sm:w-[380px]"
        >
            <div className="animate-fade">
              <div className="flex justify-end">
                <CloseButton onClick={() => setOpen(false)} />
              </div>

              {/* Who you are */}
              <div className="mb-2 flex items-center gap-4 rounded-3xl bg-surface p-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-deal-amber to-deal-red font-display text-3xl text-white shadow-badge ring-4 ring-deal-orange/20">
                  {initial}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-xl tracking-tight text-cocoa">{user.name}</p>
                  <p className="truncate text-sm text-cocoa-500">{user.email}</p>
                </div>
              </div>

              <div className="mb-2 overflow-hidden rounded-3xl bg-surface">
                <Link href="/profile" className={row}>
                  <UserRound className="h-5 w-5 text-deal-red" />
                  <span className="flex-1">{si ? "ඔබේ profile එක" : "Manage your profile"}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-cocoa-300" />
                </Link>
                {user.isEditor && (
                  <Link href="/admin" className={cn(row, "border-t border-cocoa/5")}>
                    <ShieldCheck className="h-5 w-5 text-deal-red" />
                    <span className="flex-1">{si ? "Admin panel එක" : "Admin panel"}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-cocoa-300" />
                  </Link>
                )}
              </div>

              {/* Cards + saved */}
              <div className="mb-2 divide-y divide-cocoa/5 overflow-hidden rounded-3xl bg-surface">
                <Link href="/my-cards" className={row}>
                  <Wallet className="h-5 w-5 shrink-0 text-cocoa-700" />
                  <span className="min-w-0 flex-1">
                    <span className="block">{si ? "මගේ කාඩ්පත්" : "My cards"}</span>
                    <span className="block truncate text-xs font-medium text-cocoa-500">{cardSummary}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-cocoa-300" />
                </Link>
                <Link href="/saved" className={row}>
                  <Heart className="h-5 w-5 text-cocoa-700" />
                  <span className="flex-1">{si ? "සුරැකි දීමනා" : "Saved deals"}</span>
                  <span className="text-sm font-medium text-cocoa-500">{hydrated ? saved.size : "–"}</span>
                </Link>
              </div>

              {/* Preferences */}
              <div className="mb-2 divide-y divide-cocoa/5 overflow-hidden rounded-3xl bg-surface">
                <div className={cn(row, "py-2.5 hover:bg-transparent")}>
                  <Languages className="h-5 w-5 text-cocoa-700" />
                  <span className="flex-1">{si ? "භාෂාව" : "Language"}</span>
                  <LangToggle />
                </div>
                <div className={cn(row, "py-2.5 hover:bg-transparent")}>
                  <Moon className="h-5 w-5 text-cocoa-700" />
                  <span className="flex-1">{si ? "Theme" : "Dark mode"}</span>
                  <ThemeToggle />
                </div>
              </div>

              <div className="overflow-hidden rounded-3xl bg-surface">
                <button
                  onClick={() => {
                    setOpen(false);
                    setConfirmOut(true);
                  }}
                  className={cn(row, "hover:text-deal-red")}
                >
                  <LogOut className="h-5 w-5" />
                  {si ? "ලොග් අවුට් වන්න" : "Log out"}
                </button>
              </div>
            </div>
        </div>
      )}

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

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full text-cocoa-500 transition hover:bg-cream-300 hover:text-cocoa"
      aria-label="Close"
    >
      <X className="h-5 w-5" />
    </button>
  );
}

