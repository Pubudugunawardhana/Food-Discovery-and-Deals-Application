"use client";

import { AnimatePresence } from "framer-motion";
import { Bookmark, Grid3x3, SearchX } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Bank, Brand, DailyCollection, FeedFilters } from "@/lib/types";
import { EMPTY_FILTERS } from "@/lib/types";
import { filterCollections } from "@/lib/filters";
import { UI, bi } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { ProfileHeader } from "./ProfileHeader";
import { SearchFilterBar } from "./SearchFilterBar";
import { CollectionGrid } from "./CollectionGrid";
import { SavedGrid } from "./SavedGrid";
import { OfferCarousel } from "./OfferCarousel";

type Tab = "feed" | "saved";
type Viewer = { collectionId: string; index: number; source: Tab } | null;

export function Feed({
  collections,
  brands,
  banks,
  today,
}: {
  collections: DailyCollection[];
  brands: Brand[];
  banks: Bank[];
  today: string;
}) {
  const { lang, saved } = useApp();
  const [filters, setFilters] = useState<FeedFilters>(EMPTY_FILTERS);
  const [tab, setTab] = useState<Tab>("feed");
  const [viewer, setViewer] = useState<Viewer>(null);
  const [views, setViews] = useState<Record<string, number>>({});

  const filtered = useMemo(() => filterCollections(collections, filters), [collections, filters]);
  const totals = useMemo(() => Object.fromEntries(collections.map((c) => [c.id, c.offers.length])), [collections]);
  const resultCount = useMemo(() => filtered.reduce((n, c) => n + c.offers.length, 0), [filtered]);
  const withViews = useMemo(
    () => filtered.map((c) => (views[c.id] ? { ...c, view_count: c.view_count + views[c.id] } : c)),
    [filtered, views],
  );

  const savedItems = useMemo(
    () =>
      collections.flatMap((collection) =>
        collection.offers.flatMap((offer, index) => (saved.has(offer.id) ? [{ collection, offer, index }] : [])),
      ),
    [collections, saved],
  );

  // The collection shown in the viewer: filtered offers from the feed tab, or the saved offers.
  const viewerCollection = useMemo(() => {
    if (!viewer) return null;
    if (viewer.source === "saved") {
      const offers = savedItems.map((s) => s.offer);
      const base = collections.find((c) => c.id === viewer.collectionId) ?? collections[0];
      return offers.length ? { ...base, title_en: "Saved offers", title_si: "සුරැකි දීමනා", offers } : null;
    }
    return withViews.find((c) => c.id === viewer.collectionId) ?? collections.find((c) => c.id === viewer.collectionId) ?? null;
  }, [viewer, withViews, collections, savedItems]);

  const urlFor = (c: DailyCollection | undefined, offerId?: string) =>
    c ? `?c=${c.collection_date}${offerId ? `&o=${encodeURIComponent(offerId)}` : ""}` : window.location.pathname;

  const bumpViews = useCallback((collectionId: string) => {
    setViews((v) => ({ ...v, [collectionId]: (v[collectionId] ?? 0) + 1 }));
    void getBrowserSupabase()?.rpc("increment_collection_views", { p_collection_id: collectionId });
  }, []);

  const open = (collectionId: string, index = 0, source: Tab = "feed") => {
    const c = collections.find((x) => x.id === collectionId);
    setViewer({ collectionId, index, source });
    if (source === "feed") bumpViews(collectionId);
    window.history.pushState({ viewer: true }, "", urlFor(c));
  };

  const close = useCallback(() => {
    if (window.history.state?.viewer) window.history.back();
    else {
      setViewer(null);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  // Deep links (?c=YYYY-MM-DD&o=<offerId>) + browser back button closes the viewer.
  useEffect(() => {
    const sync = () => {
      const params = new URLSearchParams(window.location.search);
      const date = params.get("c");
      const c = date ? collections.find((x) => x.collection_date === date) : undefined;
      if (!c) return setViewer(null);
      const idx = Math.max(0, c.offers.findIndex((o) => o.id === params.get("o")));
      setViewer((v) => (v?.collectionId === c.id ? v : { collectionId: c.id, index: idx, source: "feed" }));
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [collections]);

  const onIndexChange = useCallback(
    (i: number) => {
      if (!viewerCollection || viewer?.source !== "feed") return;
      const offer = viewerCollection.offers[i];
      window.history.replaceState(window.history.state, "", urlFor(viewerCollection, offer?.id));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewerCollection, viewer?.source],
  );

  const totalLikes = useMemo(() => collections.reduce((n, c) => n + c.offers.reduce((m, o) => m + o.like_count, 0), 0), [collections]);

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-[480px] bg-ink-900 md:max-w-5xl md:px-4">
      <div className="md:mx-auto md:max-w-[480px] lg:max-w-none">
        <ProfileHeader posts={collections.length} totalLikes={totalLikes} totalOffers={resultCountAll(collections)} />
      </div>

      <SearchFilterBar filters={filters} onChange={setFilters} brands={brands} banks={banks} resultCount={resultCount} />

      <nav className="grid grid-cols-2 border-b border-white/10 bg-ink-900" aria-label="Profile tabs">
        {(
          [
            { id: "feed", icon: Grid3x3, label: UI.feed },
            { id: "saved", icon: Bookmark, label: UI.saved },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={cn(
              "flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-bold uppercase tracking-wider transition",
              tab === t.id ? "border-white text-white" : "border-transparent text-white/45 hover:text-white/70",
            )}
          >
            <t.icon className="h-4 w-4" />
            {bi(t.label, lang === "both" ? "en" : lang)}
            {t.id === "saved" && savedItems.length > 0 && (
              <span className="rounded-full bg-deal-red px-1.5 text-[10px] text-white">{savedItems.length}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="pb-24 md:pt-1">
        {tab === "feed" ? (
          withViews.length ? (
            <CollectionGrid collections={withViews} totals={totals} today={today} lang={lang} onOpen={(id) => open(id)} />
          ) : (
            <div className="flex flex-col items-center gap-3 px-8 py-16 text-center text-sm text-white/60">
              <SearchX className="h-10 w-10" />
              <p>{bi(UI.noResults, lang)}</p>
              <button onClick={() => setFilters(EMPTY_FILTERS)} className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-ink-900">
                {bi(UI.clearAll, lang === "both" ? "en" : lang)}
              </button>
            </div>
          )
        ) : (
          <SavedGrid
            items={savedItems}
            lang={lang}
            onOpen={(cid, oid) => {
              setViewer({ collectionId: cid, index: Math.max(0, savedItems.findIndex((s) => s.offer.id === oid)), source: "saved" });
              window.history.pushState({ viewer: true }, "", window.location.pathname);
            }}
          />
        )}
      </main>

      <AnimatePresence>
        {viewer && viewerCollection && (
          <OfferCarousel
            key={`${viewer.source}-${viewer.collectionId}`}
            collection={viewerCollection}
            initialIndex={viewer.index}
            totalInDay={viewer.source === "feed" ? (totals[viewer.collectionId] ?? viewerCollection.offers.length) : viewerCollection.offers.length}
            onClose={close}
            onIndexChange={onIndexChange}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function resultCountAll(collections: DailyCollection[]) {
  return collections.reduce((n, c) => n + c.offers.length, 0);
}
