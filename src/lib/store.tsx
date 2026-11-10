"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Lang, MyCard } from "./types";
import { getBrowserSupabase } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";
import { isEditorRole } from "./authHelpers";

const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/**
 * Visitor state: language, saved deals, "my cards" and the signed-in user.
 * Everything is kept in localStorage so it works without an account. When
 * Supabase is configured and the visitor signs in, "my cards" and the display
 * name live on their profile (so they follow them to other devices), and saves
 * are mirrored to user_bookmarks.
 */
export interface AppUser {
  id: string;
  email: string;
  name: string;
  /** profiles.role is editor or admin: show the Admin panel shortcut. */
  isEditor?: boolean;
}

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  saved: Set<string>;
  toggleSave: (offerId: string) => void;
  /** Save or unsave several deals at once (one database call). */
  setSavedMany: (offerIds: string[], on: boolean) => void;
  myCards: MyCard[];
  toggleCard: (card: MyCard) => void;
  user: AppUser | null;
  /** True once we know whether someone is signed in. */
  authReady: boolean;
  updateName: (name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  hydrated: boolean;
  /** Accounts are on and nobody is signed in: saving a deal needs a login first. */
  needsLogin: boolean;
}

const Ctx = createContext<AppState | null>(null);
const KEY = "og:v2";

const NO_CARDS: MyCard[] = [];
const sameCard = (a: MyCard, b: MyCard) => a.bank === b.bank && a.card === b.card;
const isCard = (c: unknown): c is MyCard =>
  !!c && typeof (c as MyCard).bank === "string" && ((c as MyCard).card === "credit" || (c as MyCard).card === "debit");
const mergeCards = (a: MyCard[], b: MyCard[]) => [...a, ...b.filter((c) => !a.some((x) => sameCard(x, c)))];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [myCards, setMyCards] = useState<MyCard[]>([]);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const cardsRef = useRef<MyCard[]>([]);
  cardsRef.current = myCards;

  // 1. Local preferences
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      // "both" was an older option; it now falls back to English.
      if (s.lang === "en" || s.lang === "si") setLang(s.lang);
      setSaved(new Set(s.saved ?? []));
      if (Array.isArray(s.cards)) setMyCards(s.cards.filter(isCard));
    } catch {
      /* storage blocked — defaults are fine */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ lang, saved: [...saved], cards: myCards }));
    } catch {
      /* private mode — keep working in memory */
    }
    document.documentElement.lang = lang === "si" ? "si" : "en";
  }, [hydrated, lang, saved, myCards]);

  // 2. Signed-in user + their profile (cards and name)
  useEffect(() => {
    if (!hydrated) return;
    const sb = getBrowserSupabase();
    if (!sb) return setAuthReady(true);

    const load = async (u: { id: string; email?: string } | null) => {
      if (!u) {
        setUser(null);
        // Saved deals and My cards belong to an account when accounts are on.
        setSaved(new Set());
        setMyCards([]);
        setAuthReady(true);
        return;
      }
      // Mark them signed in straight away (name refined below), so pages that need
      // an account don't bounce back to /login while their data is still loading.
      const fallbackName = (u.email ?? "").split("@")[0];
      setUser((prev) => (prev?.id === u.id ? prev : { id: u.id, email: u.email ?? "", name: fallbackName }));
      // Saved deals: the account's bookmarks, plus anything saved in this browser before.
      const { data: marks } = await sb.from("user_bookmarks").select("offer_id").eq("user_id", u.id);
      const remoteSaved = new Set((marks ?? []).map((m) => m.offer_id as string));
      setSaved((local) => {
        const missing = [...local].filter((id) => isUuid(id) && !remoteSaved.has(id));
        if (missing.length) void sb.from("user_bookmarks").upsert(missing.map((offer_id) => ({ user_id: u.id, offer_id })));
        return new Set([...remoteSaved, ...local].filter(isUuid));
      });
      const { data } = await sb.from("profiles").select("display_name, my_cards, role").eq("id", u.id).maybeSingle();
      const remote = Array.isArray(data?.my_cards) ? (data.my_cards as unknown[]).filter(isCard) : [];
      // Cards picked before signing in are kept and added to the account.
      const merged = mergeCards(remote, cardsRef.current);
      setMyCards(merged);
      if (merged.length !== remote.length) await sb.from("profiles").update({ my_cards: merged }).eq("id", u.id);
      setUser({ id: u.id, email: u.email ?? "", name: data?.display_name || fallbackName, isEditor: isEditorRole(data?.role) });
      setAuthReady(true);
    };

    void sb.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") void load(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [hydrated]);

  const toggleCard = useCallback(
    (card: MyCard) => {
      if (isSupabaseConfigured && !user) return; // My cards needs an account
      setMyCards((prev) => {
        const next = prev.some((c) => sameCard(c, card)) ? prev.filter((c) => !sameCard(c, card)) : [...prev, card];
        const sb = getBrowserSupabase();
        if (sb && user) void sb.from("profiles").update({ my_cards: next }).eq("id", user.id);
        return next;
      });
    },
    [user],
  );

  const updateName = useCallback(
    async (name: string) => {
      const sb = getBrowserSupabase();
      if (!sb || !user) return "Not signed in";
      const { error } = await sb.from("profiles").update({ display_name: name }).eq("id", user.id);
      if (!error) setUser({ ...user, name });
      return error?.message ?? null;
    },
    [user],
  );

  const signOut = useCallback(async () => {
    await getBrowserSupabase()?.auth.signOut();
    setUser(null);
    setSaved(new Set());
    setMyCards([]);
  }, []);

  const toggleSave = useCallback((offerId: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      const on = !next.has(offerId);
      if (on) next.add(offerId);
      else next.delete(offerId);
      void (async () => {
        const sb = getBrowserSupabase();
        if (!sb || !isUuid(offerId)) return;
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        const row = { user_id: data.user.id, offer_id: offerId };
        if (on) await sb.from("user_bookmarks").upsert(row);
        else await sb.from("user_bookmarks").delete().match(row);
      })();
      return next;
    });
  }, []);

  const setSavedMany = useCallback((offerIds: string[], on: boolean) => {
    if (!offerIds.length) return;
    setSaved((prev) => {
      const next = new Set(prev);
      for (const id of offerIds) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
    void (async () => {
      const sb = getBrowserSupabase();
      const ids = offerIds.filter(isUuid);
      if (!sb || !ids.length) return;
      const { data } = await sb.auth.getUser();
      const uid = data.user?.id;
      if (!uid) return;
      if (on) await sb.from("user_bookmarks").upsert(ids.map((offer_id) => ({ user_id: uid, offer_id })));
      else await sb.from("user_bookmarks").delete().eq("user_id", uid).in("offer_id", ids);
    })();
  }, []);

  const needsLogin = isSupabaseConfigured && authReady && !user;
  // With accounts on, cards only count once we know someone is signed in.
  const visibleCards = isSupabaseConfigured && !user ? NO_CARDS : myCards;
  const value = useMemo(
    () => ({ lang, setLang, saved, toggleSave, setSavedMany, myCards: visibleCards, toggleCard, user, authReady, updateName, signOut, hydrated, needsLogin }),
    [lang, saved, toggleSave, setSavedMany, visibleCards, toggleCard, user, authReady, updateName, signOut, hydrated, needsLogin],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
