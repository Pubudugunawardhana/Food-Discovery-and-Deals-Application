import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, CreditCard, ExternalLink, Info, Store } from "lucide-react";
import { getFeedData, getOffer } from "@/lib/data";
import { sourceSite } from "@/lib/catalog";
import { CARD_TYPE_LABELS, DEAL_TYPE_LABELS } from "@/lib/i18n";
import { cn, expiryLabel, formatLKR } from "@/lib/format";
import { DealVisual } from "@/components/DealVisual";
import { headline } from "@/lib/offerText";
import { CopyCode, DealActions } from "@/components/DealActions";
import { DealGrid } from "@/components/DealCard";

export const revalidate = 1800;

// Rendered on first visit, then cached until the next scrape (ISR).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const o = await getOffer(id);
  if (!o) return { title: "Deal ended" };
  const who = o.brand?.name_en ?? o.merchant_name ?? "";
  const title = `${headline(o)} · ${o.title_en}`;
  const description = [who, o.offer_price ? formatLKR(o.offer_price) : null, o.banks.map((b) => b.short_name).join(" / ") || null]
    .filter(Boolean)
    .join(" · ");
  // WhatsApp / Facebook previews use these.
  return {
    title,
    description,
    openGraph: { title, description, images: o.image_url ? [{ url: o.image_url }] : undefined },
  };
}

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) notFound();
  const { offers } = await getFeedData();
  const who = offer.brand?.name_en ?? offer.merchant_name;
  const expiry = expiryLabel(offer.expires_at);
  const related = offers
    .filter((o) => o.id !== offer.id && (offer.brand ? o.brand?.slug === offer.brand.slug : o.source === offer.source))
    .slice(0, 4);
  const site = sourceSite(offer.source);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-cocoa-500 hover:text-cocoa">
        <ArrowLeft className="h-4 w-4" /> All deals
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        <div className="relative self-start overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-cocoa/5">
          <DealVisual offer={offer} className="aspect-[4/3]" priority />
          <span className="absolute left-4 top-4 rounded-2xl bg-deal-red px-4 py-2 font-display text-3xl leading-none text-white shadow-badge">{headline(offer)}</span>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
            {offer.brand ? (
              <Link href={`/brand/${offer.brand.slug}`} className="rounded-full px-3 py-1 text-white" style={{ background: offer.brand.brand_color }}>
                {offer.brand.name_en}
              </Link>
            ) : (
              who && (
                <span className="flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-cocoa ring-1 ring-cocoa/10">
                  <Store className="h-3.5 w-3.5" /> {who}
                </span>
              )
            )}
            <span className="rounded-full bg-deal-amber px-3 py-1 text-night">{DEAL_TYPE_LABELS[offer.deal_type].en}</span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-[1.05] tracking-tight text-cocoa">{offer.title_en}</h1>
          {offer.title_si && <p className="mt-2 font-sinhala text-lg font-semibold text-cocoa-700">{offer.title_si}</p>}
          {offer.description_en && <p className="mt-3 text-cocoa-700">{offer.description_en}</p>}

          {offer.offer_price != null && (
            <div className="mt-5 flex items-end gap-3">
              <span className="font-display text-5xl leading-none text-cocoa">{formatLKR(offer.offer_price)}</span>
              {offer.original_price != null && offer.original_price > offer.offer_price && (
                <span className="mb-1 text-lg font-bold text-cocoa-300 line-through">{formatLKR(offer.original_price)}</span>
              )}
            </div>
          )}

          <div className="mt-6 space-y-3">
            {offer.promo_code && <CopyCode code={offer.promo_code} />}

            {offer.banks.length > 0 && (
              <div className="rounded-2xl bg-surface p-4 ring-1 ring-cocoa/10">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-cocoa-500">
                  <CreditCard className="h-4 w-4" /> Pay with
                </div>
                <ul className="space-y-2">
                  {offer.banks.map((b) => (
                    <li key={b.slug} className="flex items-center gap-3">
                      <Link href={`/bank-offers?bank=${b.slug}`} className="rounded-lg px-2.5 py-1 text-xs font-black text-white" style={{ background: b.brand_color }}>
                        {b.short_name}
                      </Link>
                      <span className="text-sm font-semibold text-cocoa">
                        {b.name_en} · {CARD_TYPE_LABELS[b.card_type].en} cards
                        {b.discount_percent ? ` · ${b.discount_percent}% off` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {expiry && (
              <div className={cn("flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold", expiry.urgent ? "bg-deal-red/10 text-deal-red" : "bg-surface text-cocoa ring-1 ring-cocoa/10")}>
                <CalendarClock className="h-4 w-4" />
                {expiry.text} · until{" "}
                {new Date(offer.expires_at!).toLocaleDateString("en-LK", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Colombo" })}
              </div>
            )}
          </div>

          <a
            href={offer.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-deal-red text-base font-extrabold text-white shadow-badge transition hover:-translate-y-0.5 hover:brightness-105"
          >
            Get this deal on {site} <ExternalLink className="h-4 w-4" />
          </a>

          <div className="mt-4">
            <DealActions offer={offer} />
          </div>

          {offer.terms && (
            <details className="mt-6 rounded-2xl bg-surface p-4 text-sm text-cocoa-700 ring-1 ring-cocoa/10">
              <summary className="cursor-pointer font-bold text-cocoa">Terms &amp; conditions</summary>
              <p className="mt-2 whitespace-pre-line">{offer.terms}</p>
            </details>
          )}
          <p className="mt-4 flex gap-1.5 text-xs text-cocoa-500">
            <Info className="h-4 w-4 shrink-0" />
            Collected automatically from {site}. Always confirm the price and terms on the official site.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 font-display text-2xl tracking-tight text-cocoa">More {who ? `from ${who}` : "like this"}</h2>
          <DealGrid offers={related} />
        </section>
      )}
    </div>
  );
}
