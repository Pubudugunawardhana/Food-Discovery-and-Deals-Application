import type { CoverTheme, DailyCollection, Lang } from "@/lib/types";
import { parseISODate } from "@/lib/format";
import { Mascot } from "./Mascot";
import { cn } from "@/lib/format";

export const COVER_THEMES: Record<CoverTheme, { bg: string; ring: string; accent: string; text: string }> = {
  sunset: { bg: "from-[#FF7A1A] via-[#F04E23] to-[#C4161C]", ring: "bg-white/15", accent: "#FFE14D", text: "text-white" },
  chilli: { bg: "from-[#E3262F] via-[#B3121B] to-[#5E0A0E]", ring: "bg-black/15", accent: "#FFB21A", text: "text-white" },
  mango: { bg: "from-[#FFD23F] via-[#FFB21A] to-[#FF7A1A]", ring: "bg-white/25", accent: "#E3262F", text: "text-[#3A1A05]" },
  night: { bg: "from-[#2A1B4A] via-[#1A1030] to-[#0B0B0F]", ring: "bg-white/10", accent: "#FF7A1A", text: "text-white" },
};

/**
 * Auto-generated date cover thumbnail (3:4). Used in the grid and previewed live
 * in the admin CMS; /api/cover renders an equivalent SVG for storage.
 */
export function DateCover({
  collection,
  lang,
  compact = false,
  isToday = false,
  className,
}: {
  collection: Pick<DailyCollection, "collection_date" | "cover_theme" | "cover_image_url" | "title_en" | "title_si"> & { offerCount: number; brands?: string[] };
  lang: Lang;
  compact?: boolean;
  isToday?: boolean;
  className?: string;
}) {
  const d = parseISODate(collection.collection_date);
  const theme = COVER_THEMES[collection.cover_theme];

  if (collection.cover_image_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={collection.cover_image_url} alt="" className={cn("h-full w-full object-cover", className)} loading="lazy" />
    );
  }

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-gradient-to-br", theme.bg, theme.text, className)}>
      {/* sunburst rings */}
      <div className={cn("absolute -right-1/4 -top-1/4 aspect-square w-[110%] rounded-full", theme.ring)} />
      <div className={cn("absolute -right-[5%] -top-[5%] aspect-square w-[70%] rounded-full", theme.ring)} />

      <div className="relative flex h-full flex-col p-[7%]">
        <div className="flex items-start gap-1">
          <span
            className="rounded-sm px-1.5 py-0.5 text-[clamp(7px,2.1vw,11px)] font-black uppercase leading-none tracking-wider text-white shadow-badge"
            style={{ background: collection.cover_theme === "mango" ? "#E3262F" : "rgba(0,0,0,.35)" }}
          >
            {d.monthShort}
          </span>
          {isToday && (
            <span className="animate-pulse rounded-sm bg-white px-1.5 py-0.5 text-[clamp(7px,2.1vw,11px)] font-black uppercase leading-none tracking-wider text-deal-red">
              Today
            </span>
          )}
        </div>

        <div className="mt-[2%] font-display text-[clamp(30px,11vw,64px)] font-black leading-[0.85] tracking-tight drop-shadow-[0_3px_0_rgba(0,0,0,.18)]">
          {String(d.day).padStart(2, "0")}
        </div>
        <div className="mt-[3%] text-[clamp(8px,2.5vw,13px)] font-extrabold uppercase leading-tight tracking-wide">
          {d.weekday.en}
        </div>
        {lang !== "en" && (
          <div className="font-sinhala text-[clamp(8px,2.3vw,12px)] font-semibold leading-tight opacity-90">{d.weekday.si}</div>
        )}

        {!compact && (
          <div
            className="mt-auto w-fit max-w-[62%] -rotate-3 rounded-md px-1.5 py-1 text-[clamp(7px,2vw,11px)] font-black uppercase leading-tight text-[#3A1A05] shadow"
            style={{ background: theme.accent }}
          >
            {collection.offerCount} deals
            {lang !== "en" && <span className="block font-sinhala normal-case">දීමනා {collection.offerCount}</span>}
          </div>
        )}
      </div>

      <Mascot className="absolute -bottom-[6%] -right-[8%] w-[62%] drop-shadow-[0_6px_10px_rgba(0,0,0,.35)]" wink={d.day % 2 === 0} />
    </div>
  );
}
