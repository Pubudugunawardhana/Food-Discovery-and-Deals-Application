"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  Check,
  Eye,
  ImagePlus,
  Loader2,
  LogOut,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { Bank, Brand, CardType, CoverTheme, DailyCollection, DealType } from "@/lib/types";
import { CARD_TYPE_LABELS, DEAL_TYPE_LABELS } from "@/lib/i18n";
import { addDays, cn, formatCount, parseISODate } from "@/lib/format";
import { publishCollection, toPayload, validate, type DraftCollection, type DraftOffer } from "@/lib/publish";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { BRAND } from "@/lib/brand";
import { DateCover, COVER_THEMES } from "../DateCover";

const THEMES = Object.keys(COVER_THEMES) as CoverTheme[];
const input =
  "h-10 w-full rounded-lg bg-white/[0.07] px-3 text-sm text-white outline-none ring-1 ring-white/10 placeholder:text-white/30 focus:ring-2 focus:ring-deal-orange/70";
const label = "mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/50";

const num = (v: string) => (v.trim() === "" ? null : Number(v));

function newOffer(file: File | null, brandId: string, date: string): DraftOffer {
  return {
    key: crypto.randomUUID(),
    file,
    previewUrl: file ? URL.createObjectURL(file) : null,
    brandId,
    dealType: "bogo",
    titleEn: "",
    titleSi: "",
    descriptionEn: "",
    descriptionSi: "",
    originalPrice: null,
    offerPrice: null,
    discountPercent: null,
    promoCode: "",
    terms: "",
    expiresOn: addDays(date, 3),
    banks: [],
  };
}

export function AdminDashboard({
  brands,
  banks,
  recent,
  today,
  demo,
}: {
  brands: Brand[];
  banks: Bank[];
  recent: DailyCollection[];
  today: string;
  demo: boolean;
}) {
  const [collection, setCollection] = useState<DraftCollection>({
    date: addDays(today, 1),
    titleEn: "Today's Food Deals",
    titleSi: "අද දින ආහාර දීමනා",
    theme: "sunset",
    publish: true,
  });
  const [offers, setOffers] = useState<DraftOffer[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "done" | "error"; msg?: string }>({ kind: "idle" });
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Revoke object URLs on unmount.
  const offersRef = useRef(offers);
  offersRef.current = offers;
  useEffect(() => () => offersRef.current.forEach((o) => o.previewUrl && URL.revokeObjectURL(o.previewUrl)), []);

  const dateTaken = recent.some((r) => r.collection_date === collection.date);
  const d = parseISODate(collection.date);

  const addFiles = (files: FileList | File[]) => {
    const imgs = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 5 * 1024 * 1024);
    setOffers((prev) => [...prev, ...imgs.map((f) => newOffer(f, brands[0]?.id ?? "", collection.date))]);
  };

  const patch = (key: string, p: Partial<DraftOffer>) => setOffers((prev) => prev.map((o) => (o.key === key ? { ...o, ...p } : o)));
  const remove = (key: string) =>
    setOffers((prev) => {
      const o = prev.find((x) => x.key === key);
      if (o?.previewUrl) URL.revokeObjectURL(o.previewUrl);
      return prev.filter((x) => x.key !== key);
    });
  const move = (i: number, delta: number) =>
    setOffers((prev) => {
      const next = [...prev];
      const j = i + delta;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const toggleBank = (o: DraftOffer, bankId: string) =>
    patch(o.key, {
      banks: o.banks.some((b) => b.bankId === bankId)
        ? o.banks.filter((b) => b.bankId !== bankId)
        : [...o.banks, { bankId, cardType: "credit_debit", discountPercent: null }],
    });

  const submit = async () => {
    const errs = validate(collection, offers);
    setErrors(errs);
    if (errs.length) return;
    if (demo) {
      setPreview(JSON.stringify(toPayload(collection, offers), null, 2));
      setStatus({ kind: "done", msg: "Demo mode: payload generated (connect Supabase to publish)." });
      return;
    }
    setStatus({ kind: "busy", msg: "Starting…" });
    try {
      await publishCollection(collection, offers, (msg) => setStatus({ kind: "busy", msg }));
      setStatus({ kind: "done", msg: `Published ${offers.length} offers for ${collection.date}.` });
      setOffers([]);
    } catch (e) {
      setStatus({ kind: "error", msg: e instanceof Error ? e.message : String(e) });
    }
  };

  const signOut = async () => {
    await getBrowserSupabase()?.auth.signOut();
    window.location.href = "/";
  };

  const stats = useMemo(
    () => ({
      views: recent.reduce((n, c) => n + c.view_count, 0),
      offers: recent.reduce((n, c) => n + c.offers.length, 0),
      likes: recent.reduce((n, c) => n + c.offers.reduce((m, o) => m + o.like_count, 0), 0),
    }),
    [recent],
  );

  return (
    <div className="min-h-[100dvh] bg-ink-900 text-white">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-ink-900/90 px-4 py-3 backdrop-blur">
        <Link href="/" className="rounded-full p-1.5 hover:bg-white/10" aria-label="Back to feed">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="flex-1 text-base font-black">
          {BRAND.name} <span className="text-white/50">CMS</span>
        </h1>
        {demo && <span className="rounded-full bg-deal-amber/15 px-2 py-1 text-[11px] font-bold text-deal-amber">Demo mode</span>}
        {!demo && (
          <button onClick={signOut} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-white/70 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        )}
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 p-4 lg:grid-cols-[320px_1fr]">
        {/* ---------- Sidebar: stats + cover preview + recent ---------- */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Views", stats.views],
              ["Offers", stats.offers],
              ["Likes", stats.likes],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="text-lg font-black">{formatCount(v as number)}</div>
                <div className="text-[11px] text-white/50">{l} · 14d</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <div className="mb-3 flex items-center gap-2 text-sm font-extrabold">
              <Sparkles className="h-4 w-4 text-deal-amber" /> Auto-generated cover
            </div>
            <div className="mx-auto aspect-[3/4] w-40 overflow-hidden rounded-lg shadow-2xl">
              <DateCover
                collection={{ collection_date: collection.date, cover_theme: collection.theme, cover_image_url: null, title_en: collection.titleEn, title_si: collection.titleSi, offerCount: offers.length }}
                lang="both"
              />
            </div>
            <div className="mt-3 flex justify-center gap-2" role="radiogroup" aria-label="Cover theme">
              {THEMES.map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={collection.theme === t}
                  aria-label={t}
                  onClick={() => setCollection((c) => ({ ...c, theme: t }))}
                  className={cn("h-8 w-8 rounded-full bg-gradient-to-br ring-2 transition", COVER_THEMES[t].bg, collection.theme === t ? "ring-white" : "ring-transparent")}
                />
              ))}
            </div>
            <a
              href={`/api/cover?date=${collection.date}&theme=${collection.theme}&count=${offers.length}`}
              target="_blank"
              className="mt-3 block text-center text-[11px] font-bold text-white/50 underline-offset-2 hover:underline"
            >
              Open SVG export ↗
            </a>
          </div>

          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <h2 className="mb-2 text-sm font-extrabold">Recent collections</h2>
            <ul className="space-y-1">
              {recent.slice(0, 8).map((c) => {
                const rd = parseISODate(c.collection_date);
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setCollection((x) => ({ ...x, date: c.collection_date }))}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white/5"
                    >
                      <span className="w-14 font-black">
                        {rd.day} {rd.monthShort}
                      </span>
                      <span className="flex-1 text-white/60">{c.offers.length} offers</span>
                      <span className="flex items-center gap-1 text-white/50">
                        <Eye className="h-3 w-3" />
                        {formatCount(c.view_count)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* ---------- Main: collection form + flyers ---------- */}
        <main className="space-y-5">
          <section className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black">
              <CalendarDays className="h-5 w-5 text-deal-orange" /> Daily collection
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <span className={label}>Date</span>
                <input type="date" value={collection.date} onChange={(e) => setCollection((c) => ({ ...c, date: e.target.value }))} className={cn(input, "[color-scheme:dark]")} />
                <span className="mt-1 block text-[11px] text-white/50">
                  {d.weekday.en} · <span className="font-sinhala">{d.weekday.si}</span>
                  {dateTaken && <b className="ml-1 text-deal-amber">· exists — offers will be appended</b>}
                </span>
              </label>
              <label>
                <span className={label}>Title (English)</span>
                <input value={collection.titleEn} onChange={(e) => setCollection((c) => ({ ...c, titleEn: e.target.value }))} className={input} />
              </label>
              <label>
                <span className={label}>Title (සිංහල)</span>
                <input value={collection.titleSi} onChange={(e) => setCollection((c) => ({ ...c, titleSi: e.target.value }))} className={cn(input, "font-sinhala")} lang="si" />
              </label>
            </div>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={collection.publish} onChange={(e) => setCollection((c) => ({ ...c, publish: e.target.checked }))} className="h-4 w-4 accent-deal-red" />
              Publish immediately
            </label>
          </section>

          {/* Dropzone */}
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              addFiles(e.dataTransfer.files);
            }}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition",
              dragOver ? "border-deal-orange bg-deal-orange/10" : "border-white/15 bg-white/[0.03]",
            )}
          >
            <ImagePlus className="h-8 w-8 text-white/60" />
            <p className="text-sm font-bold">Drop promo flyers here</p>
            <p className="text-xs text-white/50">JPG, PNG or WebP · up to 5 MB each · upload several at once</p>
            <button onClick={() => fileRef.current?.click()} className="mt-2 flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-extrabold text-ink-900">
              <Upload className="h-4 w-4" /> Choose files
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </section>

          {/* Flyer cards */}
          {offers.map((o, i) => (
            <article key={o.key} className="grid gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 sm:grid-cols-[140px_1fr]">
              <div className="space-y-2">
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-black">
                  {o.previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.previewUrl} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-[11px] font-black">#{i + 1}</span>
                </div>
                <div className="flex justify-between">
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button onClick={() => move(i, 1)} disabled={i === offers.length - 1} className="rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button onClick={() => remove(o.key)} className="rounded-md p-1.5 text-deal-red hover:bg-deal-red/10" aria-label="Remove flyer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={label}>Restaurant / brand</span>
                  <select value={o.brandId} onChange={(e) => patch(o.key, { brandId: e.target.value })} className={input}>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name_en}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={label}>Deal type</span>
                  <select value={o.dealType} onChange={(e) => patch(o.key, { dealType: e.target.value as DealType })} className={input}>
                    {(Object.keys(DEAL_TYPE_LABELS) as DealType[]).map((t) => (
                      <option key={t} value={t}>
                        {DEAL_TYPE_LABELS[t].en}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={label}>Title (English)</span>
                  <input value={o.titleEn} onChange={(e) => patch(o.key, { titleEn: e.target.value })} placeholder="BOGO Hot & Crispy Bucket" className={input} />
                </label>
                <label>
                  <span className={label}>Title (සිංහල)</span>
                  <input value={o.titleSi} onChange={(e) => patch(o.key, { titleSi: e.target.value })} placeholder="එකක් ගත්තොත් එකක් නොමිලේ" lang="si" className={cn(input, "font-sinhala")} />
                </label>
                <label className="sm:col-span-2">
                  <span className={label}>Description</span>
                  <input value={o.descriptionEn} onChange={(e) => patch(o.key, { descriptionEn: e.target.value })} placeholder="Buy one 9-pc bucket, get the second free" className={input} />
                </label>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <label>
                    <span className={label}>Was (Rs.)</span>
                    <input inputMode="decimal" value={o.originalPrice ?? ""} onChange={(e) => patch(o.key, { originalPrice: num(e.target.value) })} placeholder="10780" className={input} />
                  </label>
                  <label>
                    <span className={label}>Now (Rs.)</span>
                    <input inputMode="decimal" value={o.offerPrice ?? ""} onChange={(e) => patch(o.key, { offerPrice: num(e.target.value) })} placeholder="5390" className={input} />
                  </label>
                  <label>
                    <span className={label}>% off</span>
                    <input inputMode="numeric" value={o.discountPercent ?? ""} onChange={(e) => patch(o.key, { discountPercent: num(e.target.value) })} placeholder="50" className={input} />
                  </label>
                </div>
                <label>
                  <span className={label}>Expires on</span>
                  <input type="date" min={collection.date} value={o.expiresOn} onChange={(e) => patch(o.key, { expiresOn: e.target.value })} className={cn(input, "[color-scheme:dark]")} />
                </label>
                <label>
                  <span className={label}>Promo code</span>
                  <input value={o.promoCode} onChange={(e) => patch(o.key, { promoCode: e.target.value.toUpperCase() })} placeholder="OPTIONAL" className={cn(input, "font-mono uppercase")} />
                </label>

                <div className="sm:col-span-2">
                  <span className={label}>Payment partners</span>
                  <div className="flex flex-wrap gap-1.5">
                    {banks.map((b) => {
                      const on = o.banks.some((x) => x.bankId === b.id);
                      return (
                        <button
                          key={b.id}
                          onClick={() => toggleBank(o, b.id)}
                          aria-pressed={on}
                          className={cn(
                            "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition",
                            on ? "border-deal-orange bg-deal-orange/15" : "border-white/15 text-white/70 hover:border-white/30",
                          )}
                        >
                          <span className="h-2 w-2 rounded-full" style={{ background: b.brand_color }} />
                          {b.short_name}
                          {on && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                  {o.banks.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {o.banks.map((ob) => {
                        const b = banks.find((x) => x.id === ob.bankId);
                        return (
                          <div key={ob.bankId} className="flex items-center gap-2 text-xs">
                            <span className="w-20 font-bold">{b?.short_name}</span>
                            <select
                              value={ob.cardType}
                              onChange={(e) =>
                                patch(o.key, { banks: o.banks.map((x) => (x.bankId === ob.bankId ? { ...x, cardType: e.target.value as CardType } : x)) })
                              }
                              className={cn(input, "h-8 w-auto text-xs")}
                            >
                              {(Object.keys(CARD_TYPE_LABELS) as CardType[]).map((t) => (
                                <option key={t} value={t}>
                                  {CARD_TYPE_LABELS[t].en}
                                </option>
                              ))}
                            </select>
                            <input
                              inputMode="numeric"
                              placeholder="% off"
                              value={ob.discountPercent ?? ""}
                              onChange={(e) =>
                                patch(o.key, { banks: o.banks.map((x) => (x.bankId === ob.bankId ? { ...x, discountPercent: num(e.target.value) } : x)) })
                              }
                              className={cn(input, "h-8 w-20 text-xs")}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <label className="sm:col-span-2">
                  <span className={label}>Terms &amp; conditions</span>
                  <input value={o.terms} onChange={(e) => patch(o.key, { terms: e.target.value })} placeholder="Valid for dine-in & takeaway. While stocks last." className={input} />
                </label>
              </div>
            </article>
          ))}

          {errors.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-deal-red/10 p-3 text-sm text-red-300 ring-1 ring-deal-red/40">
              {errors.map((e) => (
                <li key={e}>• {e}</li>
              ))}
            </ul>
          )}

          <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-white/10 bg-ink-900/95 px-4 py-3 backdrop-blur">
            <p className={cn("flex-1 text-sm", status.kind === "error" ? "text-red-300" : status.kind === "done" ? "text-emerald-300" : "text-white/60")}>
              {status.msg ?? `${offers.length} flyer${offers.length === 1 ? "" : "s"} ready`}
            </p>
            <button
              onClick={submit}
              disabled={status.kind === "busy"}
              className="flex items-center gap-2 rounded-xl bg-deal-red px-5 py-3 text-sm font-extrabold shadow-badge disabled:opacity-60"
            >
              {status.kind === "busy" && <Loader2 className="h-4 w-4 animate-spin" />}
              {collection.publish ? "Publish collection" : "Save draft"}
            </button>
          </div>

          {preview && (
            <details open className="rounded-xl bg-black/40 p-3 ring-1 ring-white/10">
              <summary className="cursor-pointer text-xs font-bold text-white/60">Payload preview (would be written to Supabase)</summary>
              <pre className="mt-2 max-h-96 overflow-auto text-[11px] text-white/80">{preview}</pre>
            </details>
          )}
        </main>
      </div>
    </div>
  );
}
