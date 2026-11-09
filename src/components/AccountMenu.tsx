"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight, Heart, Languages, LogOut, Loader2, Moon, Pencil, UserRound, Wallet, X } from "lucide-react";
import { BANKS } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { LogOutConfirm } from "./ConfirmDialog";
import { ProfileSettings } from "./views/AccountView";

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
  const [view, setView] = useState<"main" | "profile">("main");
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
  useEffect(() => {
    if (!open) setView("main");
  }, [open]);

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
          {view === "profile" ? (
            <div key="profile" className="animate-slide-in">
              <div className="mb-2 flex items-center gap-1">
                <button
                  onClick={() => setView("main")}
                  className="grid h-9 w-9 place-items-center rounded-full text-cocoa transition hover:bg-cream-300"
                  aria-label={si ? "ආපසු" : "Back"}
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h2 className="flex-1 font-display text-lg tracking-tight text-cocoa">{si ? "ඔබේ profile එක" : "Your profile"}</h2>
                <CloseButton onClick={() => setOpen(false)} />
              </div>
              <ProfileSettings si={si} compact />
            </div>
          ) : (
            <div key="main" className="animate-fade">
              <div className="flex justify-end">
                <CloseButton onClick={() => setOpen(false)} />
              </div>

              {/* Who you are */}
              <div className="mb-2 flex items-center gap-4 rounded-3xl bg-surface p-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-deal-amber to-deal-red font-display text-3xl text-white shadow-badge ring-4 ring-deal-orange/20">
                  {initial}
                </div>
                <NameAndEmail />
              </div>

              <div className="mb-2 overflow-hidden rounded-3xl bg-surface">
                <button onClick={() => setView("profile")} className={row}>
                  <UserRound className="h-5 w-5 text-deal-red" />
                  <span className="flex-1">{si ? "ඔබේ profile එක" : "Manage your profile"}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-cocoa-300" />
                </button>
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
          )}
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

/** Name (editable in place) and email in the panel header. */
function NameAndEmail() {
  const { user, updateName } = useApp();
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
    <div className="min-w-0 flex-1">
      {editing ? (
        <form onSubmit={save} className="flex gap-1.5">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditing(false);
                setName(user.name);
              }
            }}
            maxLength={60}
            aria-label="Your name"
            className="h-9 min-w-0 flex-1 rounded-xl bg-cream-100 px-3 text-sm text-cocoa outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-orange"
          />
          <button disabled={busy} className="grid h-9 min-w-[3.5rem] place-items-center rounded-xl bg-deal-red px-3 text-xs font-bold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </button>
        </form>
      ) : (
        <p className="flex items-center gap-1.5 font-display text-xl tracking-tight text-cocoa">
          <span className="truncate">{user.name}</span>
          <button
            onClick={() => {
              setName(user.name);
              setEditing(true);
            }}
            className="shrink-0 rounded-full p-1.5 text-cocoa-300 hover:bg-cream-200 hover:text-cocoa"
            aria-label="Edit name"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </p>
      )}
      <p className="truncate text-sm text-cocoa-500">{user.email}</p>
      {error && <p className="text-xs text-deal-red">{error}</p>}
    </div>
  );
}
