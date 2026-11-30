import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

export function ListingBanner({
  kicker,
  title,
  subtitle,
  color,
  emoji,
  count,
  officialUrl,
  officialLabel,
  fresh,
}: {
  kicker: string;
  title: string;
  subtitle?: string | null;
  color: string;
  emoji: string;
  count: number;
  officialUrl?: string;
  officialLabel?: string;
  /** "Updated 4 min ago" pills. */
  fresh?: React.ReactNode;
}) {
  return (
    <section
      className="relative overflow-hidden text-white"
      style={{
        background: `linear-gradient(120deg, ${color}, ${color}dd 50%, #24140a)`,
      }}
    >
      <div className="bg-dots absolute inset-0" />
      <span className="pointer-events-none absolute -bottom-8 right-2 select-none text-[7.5rem] sm:-bottom-10 sm:text-[11rem] leading-none opacity-90 drop-shadow-2xl sm:right-16">
        {emoji}
      </span>
      <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1 rounded-full bg-black/20 px-3 py-1.5 text-xs font-bold backdrop-blur hover:bg-black/30"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All deals
        </Link>
        <div className="text-xs font-black uppercase tracking-[0.2em] opacity-80">
          {kicker}
        </div>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,6vw,4rem)] leading-none tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 font-sinhala text-lg opacity-90">{subtitle}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-surface px-4 py-2 text-sm font-extrabold text-cocoa shadow-lg">
            {count} live {count === 1 ? "deal" : "deals"}
          </span>
          {fresh}
          {officialUrl && (
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-white/25"
            >
              {officialLabel} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
