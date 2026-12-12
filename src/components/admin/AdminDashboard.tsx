"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  Loader2,
  LogOut,
  Pin,
  PinOff,
  Search,
  ShoppingCart,
  UtensilsCrossed,
} from "lucide-react";
import type { SourceSlug, SourceStatus } from "@/lib/types";
import { cn, timeAgo } from "@/lib/format";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { BRAND } from "@/lib/brand";
import { thumbSrc } from "@/lib/images";
import { BANK_SOURCE, BANKS, BRANDS, SOURCES, SUPERMARKETS, bankCode } from "@/lib/catalog";

export interface AdminOffer {
  id: string;
  source: SourceSlug;
  title_en: string;
  title_si: string | null;
  who: string;
  status: "live" | "expired" | "hidden";
  is_pinned: boolean;
  image_url: string | null;
  source_url: string;
  first_seen_at: string;
  last_seen_at: string;
  expires_at: string | null;
}

export interface AdminSource extends SourceStatus {
  is_enabled: boolean;
  last_run: { started_at: string; found: number; inserted: number; expired: number; error: string | null } | null;
}

type StatusFilter = "all" | AdminOffer["status"];

/** Same split as the site header: Restaurants · Supermarkets · Bank offers (by where we scraped it). */
type Group = "all" | "restaurants" | "supermarkets" | "banks";
const SUPERMARKET_SOURCES = new Set<string>(SUPERMARKETS.map((b) => b.slug));
const groupOf = (source: SourceSlug): Exclude<Group, "all"> =>
  SUPERMARKET_SOURCES.has(source) ? "supermarkets" : SOURCES[source]?.kind === "bank" ? "banks" : "restaurants";
/** Badge colour, short code and full name for a source, like the header's Bank offers menu. */
function sourceLook(slug: SourceSlug): { color: string; code: string; full: string } {
  const bank = BANKS.find((b) => BANK_SOURCE[b.slug] === slug);
  if (bank) return { color: bank.brand_color, code: bankCode(bank), full: bank.name_en };
  const brand = BRANDS.find((b) => b.slug === slug);
  const name = brand?.name_en ?? SOURCES[slug]?.name ?? slug;
  const code = name.split(/\s+/).length > 1 ? name.split(/\s+/).map((w) => w[0]).join("").slice(0, 3) : name.slice(0, 3);
  return { color: brand?.brand_color ?? "#7A5C45", code: code.toUpperCase(), full: SOURCES[slug]?.site ?? name };
}

const GROUPS: { key: Group; label: string; icon: typeof LayoutGrid }[] = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "restaurants", label: "Restaurants", icon: UtensilsCrossed },
  { key: "supermarkets", label: "Supermarkets", icon: ShoppingCart },
  { key: "banks", label: "Bank offers", icon: CreditCard },
];

export function AdminDashboard({
  offers: initial,
  sources,
  demo,
  expiredTotal,
}: {
  offers: AdminOffer[];
  sources: AdminSource[];
  demo: boolean;
  /** All expired offers in the database (only the newest are loaded). */
  expiredTotal?: number;
}) {
  const [offers, setOffers] = useState(initial);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("live");
  const [source, setSource] = useState<SourceSlug | "all">("all");
  const [group, setGroup] = useState<Group>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return offers.filter(
      (o) =>
        (status === "all" || o.status === status) &&
        (group === "all" || groupOf(o.source) === group) &&
        (source === "all" || o.source === source) &&
        (!needle || `${o.title_en} ${o.title_si ?? ""} ${o.who}`.toLowerCase().includes(needle)),
    );
  }, [offers, q, status, source, group]);

  // Tab counts follow the Live / Hidden / Expired switch.
  const groupCount = (g: Group) => offers.filter((o) => (status === "all" || o.status === status) && (g === "all" || groupOf(o.source) === g)).length;

  const counts = useMemo(
    () => ({
      live: offers.filter((o) => o.status === "live").length,
      expired: Math.max(expiredTotal ?? 0, offers.filter((o) => o.status === "expired").length),
      hidden: offers.filter((o) => o.status === "hidden").length,
      new24h: offers.filter((o) => Date.now() - new Date(o.first_seen_at).getTime() < 86_400_000).length,
    }),
    [offers, expiredTotal],
  );

  /** Update one offer: optimistic in the UI, then saved through RLS (editors/admins only). */
  const update = async (id: string, patch: Partial<Pick<AdminOffer, "status" | "is_pinned" | "title_si">>) => {
    const before = offers;
    setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    if (demo) return;
    setBusy(id);
    setError(null);
    const { error } = await getBrowserSupabase()!.from("offers").update(patch).eq("id", id);
    setBusy(null);
    if (error) {
      setOffers(before);
      setError(error.message);
    }
  };

  const signOut = async () => {
    await getBrowserSupabase()?.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div className="min-h-[100dvh] bg-cream text-cocoa">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-cocoa/10 bg-surface/90 px-4 py-3 backdrop-blur">
        <Link href="/" className="rounded-full p-1.5 hover:bg-cream-200" aria-label="Back to site">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="flex-1 text-base font-black">
          {BRAND.name} <span className="text-cocoa-500">Admin</span>
        </h1>
        {demo ? (
          <span className="rounded-full bg-deal-amber/15 px-2.5 py-1 text-[11px] font-bold text-[#B7791F]">Demo mode · changes are not saved</span>
        ) : (
          <button onClick={signOut} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-cocoa-700 hover:bg-cream-200">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        )}
      </header>

      <div className="mx-auto max-w-7xl space-y-6 p-4">
        {/* -------- Stats -------- */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Live offers", counts.live, "text-deal-green"],
            ["New in 24 h", counts.new24h, "text-deal-amber"],
            ["Expired", counts.expired, "text-cocoa-500"],
            ["Hidden by you", counts.hidden, "text-cocoa-500"],
          ].map(([label, n, color]) => (
            <div key={label as string} className="rounded-2xl bg-surface shadow-card p-4 ring-1 ring-cocoa/10">
              <div className={cn("text-2xl font-black", color as string)}>{n}</div>
              <div className="text-xs text-cocoa-500">{label}</div>
            </div>
          ))}
        </div>

        {/* -------- Source health -------- */}
        <SourceHealth sources={sources} offers={offers} />

        {/* -------- Offers table -------- */}
        <section className="rounded-2xl bg-surface shadow-card ring-1 ring-cocoa/10">
          {/* Restaurants · Supermarkets · Bank offers tabs */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-cocoa/10 p-3 pb-0">
            {GROUPS.map(({ key, label, icon: Icon }) => {
              const on = group === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setGroup(key);
                    setSource("all");
                  }}
                  className={cn(
                    "-mb-px flex shrink-0 items-center gap-2 rounded-t-xl border-b-2 px-4 py-2.5 text-sm font-bold transition",
                    on ? "border-deal-red bg-cream-200 text-cocoa" : "border-transparent text-cocoa-500 hover:bg-cream-200/60 hover:text-cocoa",
                  )}
                >
                  <Icon className={cn("h-4 w-4", on && "text-deal-red")} />
                  {label}
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold", on ? "bg-deal-red text-white" : "bg-cream-200 text-cocoa-500")}>
                    {groupCount(key)}
                  </span>
                </button>
              );
            })}
          </div>
          {group !== "all" && (
            <div className="grid grid-cols-1 gap-2 border-b border-cocoa/10 bg-cream-200/40 p-3 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {[
                { slug: "all" as const, color: "#E3262F", code: group === "banks" ? "💳" : group === "supermarkets" ? "🛒" : "🍽️", name: `All ${GROUPS.find((g) => g.key === group)!.label.toLowerCase()}`, full: `${sources.filter((x) => groupOf(x.slug) === group).length} sources` },
                ...sources
                  .filter((x) => groupOf(x.slug) === group)
                  .map((x) => ({ slug: x.slug, ...sourceLook(x.slug), name: SOURCES[x.slug]?.name ?? x.name })),
              ].map((t) => {
                const on = source === t.slug;
                const n = offers.filter((o) => (status === "all" || o.status === status) && groupOf(o.source) === group && (t.slug === "all" || o.source === t.slug)).length;
                return (
                  <button
                    key={t.slug}
                    onClick={() => setSource(t.slug)}
                    aria-pressed={on}
                    className={cn(
                      "flex items-center gap-3 rounded-xl p-2 text-left transition",
                      on ? "bg-surface shadow-card ring-2 ring-deal-red" : "hover:bg-surface hover:shadow-card",
                    )}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[11px] font-black text-white" style={{ background: t.color }}>
                      {t.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-cocoa">{t.name}</span>
                      <span className="block truncate text-xs text-cocoa-500">{t.full}</span>
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold", on ? "bg-deal-red text-white" : "bg-cream-200 text-cocoa-500")}>{n}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-b border-cocoa/10 p-3">
            <label className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cocoa-300" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search offers…"
                className="h-9 w-full rounded-lg bg-surface pl-9 pr-3 text-sm outline-none ring-1 ring-cocoa/10 focus:ring-deal-orange"
              />
            </label>
            <div className="flex rounded-lg bg-surface p-0.5 ring-1 ring-cocoa/10">
              {(["live", "hidden", "expired", "all"] as StatusFilter[]).map((s) => (
                <button key={s} onClick={() => setStatus(s)} className={cn("rounded-md px-2.5 py-1 text-xs font-bold capitalize", status === s ? "bg-cocoa text-cream" : "text-cocoa-500")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="border-b border-cocoa/10 bg-deal-red/10 px-3 py-2 text-sm text-deal-red">{error}</p>}

          <ul className="divide-y divide-cocoa/5">
            {list.map((o) => (
              <li key={o.id} className={cn("flex items-center gap-3 p-3", o.status !== "live" && "opacity-60")}>
                <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-white">
                  {o.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbSrc(o.image_url)} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-cocoa-500">
                    {o.source} · {o.who}
                    {o.is_pinned && <span className="rounded bg-deal-amber px-1 text-ink-900">pinned</span>}
                    {o.status !== "live" && <span className="rounded bg-cream-300 px-1">{o.status}</span>}
                  </div>
                  <a href={o.source_url} target="_blank" rel="noopener noreferrer" className="line-clamp-1 text-sm font-semibold hover:underline">
                    {o.title_en}
                  </a>
                  <SinhalaTitle value={o.title_si} onSave={(v) => update(o.id, { title_si: v || null })} />
                </div>
                <div className="hidden text-right text-[11px] text-cocoa-300 md:block">
                  <div>first seen {timeAgo(o.first_seen_at)}</div>
                  <div>last seen {timeAgo(o.last_seen_at)}</div>
                </div>
                {busy === o.id && <Loader2 className="h-4 w-4 animate-spin text-cocoa-500" />}
                <button
                  onClick={() => update(o.id, { is_pinned: !o.is_pinned })}
                  className="rounded-lg p-2 text-cocoa-500 hover:bg-cream-200 hover:text-cocoa"
                  aria-label={o.is_pinned ? "Unpin" : "Pin to top"}
                  title={o.is_pinned ? "Unpin" : "Pin to top of the site"}
                >
                  {o.is_pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => update(o.id, { status: o.status === "hidden" ? "live" : "hidden" })}
                  className="rounded-lg p-2 text-cocoa-500 hover:bg-cream-200 hover:text-cocoa"
                  aria-label={o.status === "hidden" ? "Show on site" : "Hide from site"}
                  title={o.status === "hidden" ? "Show on site" : "Hide from site"}
                >
                  {o.status === "hidden" ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="p-8 text-center text-sm text-cocoa-500">No offers match.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Inline editor for the Sinhala title (scraped titles are English-only). */
function SinhalaTitle({ value, onSave }: { value: string | null; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value ?? "");
  if (!editing)
    return (
      <button onClick={() => setEditing(true)} className={cn("block text-left text-xs", value ? "font-sinhala text-cocoa-700" : "text-cocoa-300 hover:text-cocoa-500")}>
        {value || "+ Add Sinhala title"}
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text.trim());
        setEditing(false);
      }}
      className="mt-1 flex gap-1"
    >
      <input
        autoFocus
        lang="si"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="h-7 flex-1 rounded bg-cream-200 px-2 font-sinhala text-xs outline-none ring-1 ring-cocoa/20 focus:ring-deal-orange"
      />
      <button className="rounded bg-deal-red px-2 text-xs font-bold text-white">Save</button>
      <button type="button" onClick={() => setEditing(false)} className="rounded px-2 text-xs text-cocoa-500">
        Cancel
      </button>
    </form>
  );
}

/* ---------------------------------------------------------------- Source health */

type Health = "ok" | "retrying" | "failing";
const HEALTH: Record<Health, { label: string; dot: string; text: string }> = {
  ok: { label: "OK", dot: "bg-deal-green", text: "text-deal-green" },
  retrying: { label: "Retrying", dot: "bg-deal-amber", text: "text-[#B7791F]" },
  failing: { label: "Failing", dot: "bg-deal-red", text: "text-deal-red" },
};
/** A failure is "retrying" while the source still worked within the last day (like the scraper's own rule). */
function healthOf(s: AdminSource, now = Date.now()): Health {
  if (!s.last_error) return "ok";
  const ok = s.last_success_at ? new Date(s.last_success_at).getTime() : 0;
  return now - ok < 24 * 3_600_000 ? "retrying" : "failing";
}

function SourceHealth({ sources, offers }: { sources: AdminSource[]; offers: AdminOffer[] }) {
  const live = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of offers) if (o.status === "live") m.set(o.source, (m.get(o.source) ?? 0) + 1);
    return m;
  }, [offers]);
  const problems = sources.filter((s) => healthOf(s) !== "ok").length;
  const groups = GROUPS.filter((g) => g.key !== "all").map((g) => ({
    ...g,
    items: sources
      .filter((s) => groupOf(s.slug) === g.key)
      .sort((a, b) => (live.get(b.slug) ?? 0) - (live.get(a.slug) ?? 0)),
  }));

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest text-cocoa-500">Sources</h2>
          <p className="text-xs text-cocoa-500">Checked every hour · supermarkets every 3 hours · KFC at 12 and 6 PM</p>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold",
            problems ? "bg-deal-amber/15 text-[#B7791F]" : "bg-deal-green/10 text-deal-green",
          )}
        >
          {problems ? `${sources.length - problems} OK · ${problems} need${problems === 1 ? "s" : ""} attention` : `All ${sources.length} sources OK`}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => {
          const total = g.items.reduce((n, s) => n + (live.get(s.slug) ?? 0), 0);
          return (
            <div key={g.key} className="overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-cocoa/10">
              <div className="flex items-center gap-2 border-b border-cocoa/10 bg-cream-200/60 px-4 py-3">
                <g.icon className="h-4 w-4 text-deal-red" />
                <h3 className="flex-1 text-sm font-extrabold">{g.label}</h3>
                <span className="text-xs font-bold text-cocoa-500">
                  {total.toLocaleString()} live · {g.items.length} sources
                </span>
              </div>
              <ul className="divide-y divide-cocoa/5">
                {g.items.map((s) => (
                  <SourceRow key={s.slug} s={s} live={live.get(s.slug) ?? 0} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SourceRow({ s, live }: { s: AdminSource; live: number }) {
  const look = sourceLook(s.slug);
  const bank = BANKS.find((b) => BANK_SOURCE[b.slug] === s.slug);
  const name = bank?.name_en ?? SOURCES[s.slug]?.name ?? s.name;
  const health = healthOf(s);
  const h = HEALTH[health];
  return (
    <li className={cn("flex gap-3 px-4 py-3", health === "failing" && "bg-deal-red/5")}>
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[10px] font-black text-white"
        style={{ backgroundColor: look.color }}
        aria-hidden
      >
        {look.code}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${look.full}`}
            className="flex min-w-0 items-center gap-1 truncate text-sm font-extrabold hover:underline"
          >
            <span className="truncate">{name}</span>
            <ExternalLink className="h-3 w-3 shrink-0 text-cocoa-300" />
          </a>
          {!s.is_enabled && <span className="rounded bg-cream-200 px-1.5 text-[10px] font-bold">off</span>}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-cocoa-500">
          <span className={cn("flex items-center gap-1 font-bold", h.text)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", h.dot)} />
            {h.label}
          </span>
          <span>· {timeAgo(s.last_success_at)}</span>
          {s.last_run && (s.last_run.inserted > 0 || s.last_run.expired > 0) && (
            <span>
              · +{s.last_run.inserted} new{s.last_run.expired ? `, ${s.last_run.expired} gone` : ""}
            </span>
          )}
        </div>
        {s.last_error && (
          <p className={cn("mt-1 line-clamp-2 text-[11px]", health === "failing" ? "text-deal-red" : "text-[#B7791F]")} title={s.last_error}>
            {s.last_error}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <div className="text-lg font-black leading-none">{live.toLocaleString()}</div>
        <div className="text-[10px] font-bold uppercase tracking-wide text-cocoa-500">live</div>
      </div>
    </li>
  );
}
