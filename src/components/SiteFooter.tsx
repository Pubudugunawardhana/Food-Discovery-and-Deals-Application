import Link from "next/link";
import { ArrowRight, CreditCard, ExternalLink, Heart, Smartphone } from "lucide-react";
import type { SourceStatus } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { BANKS, RESTAURANTS, SUPERMARKETS } from "@/lib/catalog";
import { Mascot } from "./Mascot";

const linkCls = "group inline-flex items-center gap-2 py-1 text-sm text-white/70 transition hover:text-white";

export function SiteFooter({ sources }: { sources: SourceStatus[] }) {
  const brandSources = sources.filter((s) => s.kind === "brand");
  const bankSources = sources.filter((s) => s.kind === "bank");
  const allOk = sources.every((s) => !s.last_error);

  return (
    <footer className="mt-24 flow-root bg-night text-white/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Call to action */}
        <div className="relative -mt-10 overflow-hidden rounded-3xl bg-gradient-to-br from-deal-red via-[#EE4B2B] to-deal-amber p-6 shadow-lift sm:flex sm:items-center sm:gap-6 sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" aria-hidden />
          <div className="pointer-events-none absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-white/10" aria-hidden />
          <div className="relative flex-1">
            <p className="font-display text-2xl tracking-tight text-white sm:text-3xl">Never miss a deal you can use</p>
            <p className="mt-1.5 max-w-xl text-sm font-medium text-white/90">
              Add the bank cards in your wallet and we&apos;ll highlight every offer that works with them. ❤️ the ones you like to find them later.
            </p>
          </div>
          <div className="relative mt-5 flex flex-wrap gap-2 sm:mt-0 sm:shrink-0">
            <Link
              href="/my-cards"
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-deal-red shadow-md transition hover:-translate-y-0.5"
            >
              <CreditCard className="h-4 w-4" /> My cards
            </Link>
            <Link
              href="/saved"
              className="flex items-center gap-2 rounded-full bg-night/25 px-5 py-2.5 text-sm font-extrabold text-white ring-1 ring-white/40 transition hover:bg-night/40"
            >
              <Heart className="h-4 w-4" /> Saved deals
            </Link>
            <Link
              href="/app"
              className="flex items-center gap-2 rounded-full bg-night/25 px-5 py-2.5 text-sm font-extrabold text-white ring-1 ring-white/40 transition hover:bg-night/40"
            >
              <Smartphone className="h-4 w-4" /> Get the app
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 pb-12 pt-10 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Mascot className="w-14" />
              <span className="font-display text-2xl text-white">{BRAND.name}</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              Every food and supermarket deal in Sri Lanka — restaurant offers, grocery promotions and bank card discounts in one place,
              updated automatically.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/10">
              <span className="relative flex h-2 w-2">
                {allOk && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2BE07F] opacity-60" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${allOk ? "bg-[#2BE07F]" : "bg-deal-amber"}`} />
              </span>
              {sources.length} sources · checked every hour
            </div>
          </div>

          {/* Restaurants + supermarkets */}
          <div>
            <Heading>Restaurants</Heading>
            <ul>
              {RESTAURANTS.map((b) => (
                <li key={b.slug}>
                  <Link href={`/brand/${b.slug}`} className={linkCls}>
                    <Dot color={b.brand_color} /> {b.name_en}
                  </Link>
                </li>
              ))}
            </ul>
            <Heading className="mt-6">Supermarkets</Heading>
            <ul>
              {SUPERMARKETS.map((b) => (
                <li key={b.slug}>
                  <Link href={`/brand/${b.slug}`} className={linkCls}>
                    <Dot color={b.brand_color} /> {b.name_en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Bank offers */}
          <div>
            <Heading>Bank offers</Heading>
            <ul>
              {[
                ["/bank-offers", "All bank offers"],
                ["/bank-offers?card=credit", "Credit card offers"],
                ["/bank-offers?card=debit", "Debit card offers"],
                ["/app", "📱 Android app"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className={linkCls}>
                    {label}
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {BANKS.map((b) => (
                <Link
                  key={b.slug}
                  href={`/bank-offers?bank=${b.slug}`}
                  title={`${b.name_en} offers`}
                  className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white/90 ring-1 ring-white/15 transition hover:text-white hover:ring-white/40"
                  style={{ background: `${b.brand_color}33` }}
                >
                  {b.short_name}
                </Link>
              ))}
            </div>
          </div>

          {/* Source health */}
          <div className="col-span-2 lg:col-span-1">
            <Heading>Sources we watch</Heading>
            <ul className="space-y-1">
              {brandSources.map((s) => (
                <li key={s.slug}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className={linkCls}>
                    <Health ok={!s.last_error} />
                    <span className="truncate">{s.name}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-60" />
                  </a>
                </li>
              ))}
              {bankSources.length > 0 && (
                <li>
                  <Link href="/bank-offers" className={linkCls}>
                    <Health ok={bankSources.every((s) => !s.last_error)} />
                    Bank card offers · {bankSources.length} banks
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-white/45 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl leading-relaxed">
            Offers are collected automatically from official websites and link back to them. Prices and terms can change — always confirm on
            the official site before ordering. Not affiliated with any brand or bank listed.
          </p>
          {/* No public Admin link: editors sign in with the normal Log in and use "Admin panel" in the account menu. */}
          <p className="shrink-0">
            © {new Date().getFullYear()} {BRAND.name}
          </p>
        </div>
      </div>
    </footer>
  );
}

function Heading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`mb-2 text-[11px] font-black uppercase tracking-[0.18em] text-white ${className}`}>{children}</h3>;
}

function Dot({ color }: { color: string }) {
  return <span className="h-2 w-2 shrink-0 rounded-full ring-2 ring-white/10" style={{ background: color }} />;
}

function Health({ ok }: { ok: boolean }) {
  return (
    <span
      className={`h-2 w-2 shrink-0 rounded-full ${ok ? "bg-[#2BE07F] shadow-[0_0_8px_#2BE07F]" : "bg-deal-amber"}`}
      role="img"
      aria-label={ok ? "Working" : "Last check failed"}
    />
  );
}
