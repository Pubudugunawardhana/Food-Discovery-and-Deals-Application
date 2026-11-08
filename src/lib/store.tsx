"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "./types";
import { getBrowserSupabase } from "./supabase/client";

/**
 * Client-side app state: language preference + likes / bookmarks / comments.
 * Persists to localStorage so the prototype works without an account; when
 * Supabase is configured and the visitor is signed in, writes are mirrored to
 * offer_likes / user_bookmarks / offer_comments (RLS enforces ownership).
 */

export interface LocalComment {
  id: string;
  offerId: string;
  text: string;
  createdAt: number;
}

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  liked: Set<string>;
  saved: Set<string>;
  comments: LocalComment[];
  toggleLike: (offerId: string) => void;
  toggleSave: (offerId: string) => void;
  addComment: (offerId: string, text: string) => void;
  hydrated: boolean;
}

const Ctx = createContext<AppState | null>(null);
const KEY = "og:v1";

function readStorage(): { lang?: Lang; liked?: string[]; saved?: string[]; comments?: LocalComment[] } {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

async function withUser(fn: (userId: string, sb: NonNullable<ReturnType<typeof getBrowserSupabase>>) => unknown) {
  const sb = getBrowserSupabase();
  if (!sb) return;
  const { data } = await sb.auth.getUser();
  if (data.user) await fn(data.user.id, sb);
}

function toggled(set: Set<string>, id: string, on: boolean) {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("both");
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState<LocalComment[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const s = readStorage();
    if (s.lang) setLang(s.lang);
    setLiked(new Set(s.liked ?? []));
    setSaved(new Set(s.saved ?? []));
    setComments(s.comments ?? []);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ lang, liked: [...liked], saved: [...saved], comments }));
    } catch {
      /* storage full / private mode — state still works in memory */
    }
    document.documentElement.lang = lang === "si" ? "si" : "en";
  }, [hydrated, lang, liked, saved, comments]);

  // Refs mirror state so toggles can decide on/off outside the (pure) state updater.
  const likedRef = useRef(liked);
  const savedRef = useRef(saved);
  likedRef.current = liked;
  savedRef.current = saved;

  const toggleLike = useCallback((offerId: string) => {
    const on = !likedRef.current.has(offerId);
    setLiked((prev) => toggled(prev, offerId, on));
    void withUser((user_id, sb) =>
      on
        ? sb.from("offer_likes").upsert({ user_id, offer_id: offerId })
        : sb.from("offer_likes").delete().match({ user_id, offer_id: offerId }),
    );
  }, []);

  const toggleSave = useCallback((offerId: string) => {
    const on = !savedRef.current.has(offerId);
    setSaved((prev) => toggled(prev, offerId, on));
    void withUser((user_id, sb) =>
      on
        ? sb.from("user_bookmarks").upsert({ user_id, offer_id: offerId })
        : sb.from("user_bookmarks").delete().match({ user_id, offer_id: offerId }),
    );
  }, []);

  const addComment = useCallback((offerId: string, text: string) => {
    const body = text.trim().slice(0, 500);
    if (!body) return;
    setComments((prev) => [{ id: crypto.randomUUID(), offerId, text: body, createdAt: Date.now() }, ...prev]);
    void withUser((user_id, sb) => sb.from("offer_comments").insert({ user_id, offer_id: offerId, body }));
  }, []);

  const value = useMemo(
    () => ({ lang, setLang, liked, saved, comments, toggleLike, toggleSave, addComment, hydrated }),
    [lang, liked, saved, comments, toggleLike, toggleSave, addComment, hydrated],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
