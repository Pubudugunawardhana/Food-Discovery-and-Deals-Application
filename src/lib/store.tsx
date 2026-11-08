"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Lang } from "./types";
import { getBrowserSupabase } from "./supabase/client";

/**
 * Visitor preferences: language and saved deals.
 * Kept in localStorage so it works without an account; when Supabase is
 * configured and the visitor is signed in, saves are mirrored to user_bookmarks.
 */
interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  saved: Set<string>;
  toggleSave: (offerId: string) => void;
  hydrated: boolean;
}

const Ctx = createContext<AppState | null>(null);
const KEY = "og:v2";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      // "both" was an older option; it now falls back to English.
      if (s.lang === "en" || s.lang === "si") setLang(s.lang);
      setSaved(new Set(s.saved ?? []));
    } catch {
      /* storage blocked — defaults are fine */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ lang, saved: [...saved] }));
    } catch {
      /* private mode — keep working in memory */
    }
    document.documentElement.lang = lang === "si" ? "si" : "en";
  }, [hydrated, lang, saved]);

  const toggleSave = useCallback((offerId: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      const on = !next.has(offerId);
      if (on) next.add(offerId);
      else next.delete(offerId);
      void (async () => {
        const sb = getBrowserSupabase();
        if (!sb || !/^[0-9a-f-]{36}$/.test(offerId)) return;
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        const row = { user_id: data.user.id, offer_id: offerId };
        if (on) await sb.from("user_bookmarks").upsert(row);
        else await sb.from("user_bookmarks").delete().match(row);
      })();
      return next;
    });
  }, []);

  const value = useMemo(() => ({ lang, setLang, saved, toggleSave, hydrated }), [lang, saved, toggleSave, hydrated]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
