import type { Lang, Offer } from "@/lib/types";
import { CARD_TYPE_LABELS, DEAL_TYPE_LABELS, DEAL_TYPE_SHORT } from "@/lib/i18n";
import { cn, formatLKR } from "@/lib/format";

const FOOD_EMOJI: Record<string, string[]> = {
  kfc: ["🍗", "🍗", "🍟"],
  "pizza-hut": ["🍕", "🍕", "🥤"],
  dominos: ["🍕", "🍕", "🧄"],
  "burger-king": ["🍔", "🍟", "🥤"],
  mcdonalds: ["🍔", "🍟", "🍦"],
  "taco-bell": ["🌮", "🌯", "🥤"],
  "perera-sons": ["🥐", "🥧", "🎂"],
  "java-lounge": ["☕", "🧋", "🥪"],
  "the-fab": ["🍰", "🧁", "☕"],
  "pickme-food": ["🛵", "🍱", "🍛"],
};

/**
 * A promo flyer. Uses the uploaded flyer image when present; otherwise renders a
 * designed flyer from the structured offer data (used by the prototype & as a
 * placeholder while editors upload artwork).
 */
export function OfferFlyer({
  offer,
  lang,
  priority = false,
  chrome = true,
}: {
  offer: Offer;
  lang: Lang;
  priority?: boolean;
  /** true = leave room for the viewer's header, caption and action rail */
  chrome?: boolean;
}) {
  if (offer.flyer_image_url) {
    return (
      <div className="relative h-full w-full bg-black">
        {/* blurred backdrop fills letterbox like TikTok photo mode */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={offer.flyer_image_url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={offer.flyer_image_url}
          alt={`${offer.brand.name_en}: ${offer.title_en}`}
          className="relative h-full w-full object-contain"
          loading={priority ? "eager" : "lazy"}
          draggable={false}
        />
      </div>
    );
  }

  const color = offer.brand.brand_color;
  const foods = FOOD_EMOJI[offer.brand.slug] ?? ["🍽️", "🍽️", "🥤"];
  const showSi = lang !== "en" && offer.title_si;
  const showEn = lang !== "si" || !offer.title_si;
  const isBogo = offer.deal_type === "bogo";
  const headline =
    offer.deal_type === "percentage_off" || offer.deal_type === "card_offer"
      ? `${offer.discount_percent ?? ""}% OFF`
      : offer.deal_type === "flat_off" && offer.original_price && offer.offer_price
        ? `SAVE ${formatLKR(offer.original_price - offer.offer_price)}`
        : isBogo
          ? "1 + 1"
          : DEAL_TYPE_SHORT[offer.deal_type];

  // Sized with container-query units (cqw/cqh) so the flyer fits any frame:
  // full-screen viewer, short phones, desktop modal or a grid thumbnail.
  return (
    <div
      className={cn(
        "relative flex h-full w-full select-none flex-col overflow-hidden text-white",
        chrome ? "pb-[27cqh] pt-[12cqh]" : "pb-[6cqh] pt-[5cqh]",
      )}
      style={{
        containerType: "size",
        background: `radial-gradient(120% 70% at 50% 38%, ${color} 0%, ${shade(color, -35)} 55%, #0B0B0F 100%)`,
      }}
    >
      {/* sunburst */}
      <div
        className="pointer-events-none absolute left-1/2 top-[38%] aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 opacity-[0.12]"
        style={{ background: "repeating-conic-gradient(#fff 0deg 7deg, transparent 7deg 18deg)" }}
      />

      {/* brand band */}
      <div className="relative z-10 flex items-center justify-between px-[5cqw]">
        <div
          className="rounded-[1.5cqw] bg-white px-[3cqw] py-[1cqh] font-display text-[min(6cqw,3.4cqh)] font-black uppercase leading-none tracking-tight shadow-lg"
          style={{ color }}
        >
          {offer.brand.name_en}
        </div>
        <div className={cn("rotate-6 rounded-[1cqw] bg-deal-amber px-[2cqw] py-[0.6cqh] text-[min(3cqw,1.8cqh)] font-black uppercase text-ink-900 shadow", chrome && "mr-[14cqw]")}>
          {DEAL_TYPE_LABELS[offer.deal_type].en}
        </div>
      </div>

      {/* hero */}
      <div className={cn("relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-[6cqw]", chrome && "pr-[16cqw]")}>
        <div className="relative">
          <div className="flex items-end justify-center gap-[1cqw] text-[min(30cqw,17cqh)] leading-none drop-shadow-[0_12px_18px_rgba(0,0,0,.45)]">
            <span className="-rotate-12">{foods[0]}</span>
            {isBogo && <span className="rotate-12">{foods[1]}</span>}
          </div>
          <span className="absolute -right-[6cqw] -top-[2cqh] text-[min(11cqw,6.5cqh)] drop-shadow-lg">{foods[2]}</span>
        </div>

        <div className="mt-[2cqh] -rotate-2 rounded-[4cqw] bg-deal-red px-[5cqw] py-[1.2cqh] text-center font-display font-black uppercase leading-none text-white shadow-badge ring-[1cqw] ring-white">
          <span className="text-[min(15cqw,8.5cqh)] tracking-tight">{headline}</span>
          {isBogo && <span className="mt-[0.5cqh] block text-[min(3.2cqw,1.9cqh)] tracking-[0.2em]">Buy 1 Get 1 Free</span>}
        </div>
        {isBogo && lang !== "en" && (
          <div className="mt-[1.2cqh] rounded-[1cqw] bg-white px-[2cqw] font-sinhala text-[min(3.6cqw,2.1cqh)] font-bold text-deal-red">එකක් ගත්තොත් එකක් නොමිලේ!</div>
        )}

        <div className="mt-[2cqh] text-center">
          {showEn && <h3 className="line-clamp-2 text-[min(7cqw,4cqh)] font-black leading-tight drop-shadow">{offer.title_en}</h3>}
          {showSi && (
            <h3 className={cn("line-clamp-2 font-sinhala font-bold leading-snug drop-shadow", showEn ? "mt-[0.5cqh] text-[min(4.2cqw,2.5cqh)] text-white/90" : "text-[min(6cqw,3.4cqh)]")}>
              {offer.title_si}
            </h3>
          )}
        </div>

        {offer.offer_price != null && (
          <div className="mt-[2cqh] flex items-end gap-[3cqw]">
            {offer.original_price != null && offer.original_price > offer.offer_price && (
              <span className="mb-[0.5cqh] text-[min(4.5cqw,2.6cqh)] font-bold text-white/60 line-through decoration-deal-red decoration-2">{formatLKR(offer.original_price)}</span>
            )}
            <span className="rounded-[3cqw] bg-white px-[3cqw] py-[0.6cqh] font-display text-[min(11cqw,6.2cqh)] font-black leading-tight tracking-tight text-ink-900 shadow-xl">
              <span className="mr-[1cqw] align-top text-[0.45em]">Rs.</span>
              {new Intl.NumberFormat("en-LK").format(offer.offer_price)}
            </span>
          </div>
        )}

        {/* partner strip */}
        {offer.banks.length > 0 && (
          <div className="mt-[2cqh] flex flex-wrap items-center justify-center gap-[1.5cqw]">
            {offer.banks.map((b) => (
              <span
                key={b.slug}
                className="flex items-center gap-[1.5cqw] rounded-full bg-white py-[0.5cqh] pl-[1cqw] pr-[2.5cqw] text-[min(3.4cqw,2cqh)] font-extrabold text-ink-900 shadow"
              >
                <span className="grid h-[min(5cqw,3cqh)] min-w-[min(5cqw,3cqh)] place-items-center rounded-full px-[1cqw] text-[0.8em] text-white" style={{ background: b.brand_color }}>
                  {b.short_name.slice(0, 3).toUpperCase()}
                </span>
                {b.short_name} · {CARD_TYPE_LABELS[b.card_type].en}
                {b.discount_percent ? ` ${b.discount_percent}%` : ""}
              </span>
            ))}
          </div>
        )}
        {offer.promo_code && (
          <div className="mt-[1.5cqh] rounded-[2cqw] border-2 border-dashed border-deal-amber px-[3cqw] py-[0.5cqh] font-mono text-[min(3.4cqw,2cqh)] font-bold tracking-widest text-deal-amber">
            CODE: {offer.promo_code}
          </div>
        )}
      </div>
    </div>
  );
}

/** Darken/lighten a hex colour by `pct` (-100..100). */
function shade(hex: string, pct: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (pct / 100) * (pct < 0 ? c : 255 - c))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
