import Link from "next/link";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import type { SourceStatus } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { BANKS, BRANDS } from "@/lib/catalog";
import { Mascot } from "./Mascot";

export function SiteFooter({ sources }: { sources: SourceStatus[] }) {
  const brandSources = sources.filter((s) => s.kind === "brand");
  const bankSources = sources.filter((s) => s.kind === "bank");
  return (
    <footer className="mt-20 bg-cocoa text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <Mascot className="w-12" />
            <span className="font-display text-xl text-white">{BRAND.name}</span>
          </div>
          <p className="mt-3 max-w-sm text-sm">{BRAND.taglineEn}</p>
          <p className="mt-6 text-xs text-white/50">
            Offers are collected automatically from the official websites and link back to them. Prices and terms can change — always
            confirm on the official site before ordering. Not affiliated with any brand or bank listed.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-black uppercase tracking-widest text-white">Browse</h3>
          <ul className="space-y-2 text-sm">
            {BRANDS.map((b) => (
              <li key={b.slug}>
                <Link href={`/brand/${b.slug}`} className="hover:text-white">
                  {b.name_en} deals
                </Link>
              </li>
            ))}
            {[
              ["/bank-offers", `Bank card offers (${BANKS.length} banks)`],
              ["/bank-offers?card=credit", "Credit card offers"],
              ["/bank-offers?card=debit", "Debit card offers"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/saved" className="hover:text-white">
                Saved deals
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-black uppercase tracking-widest text-white">Sources we watch</h3>
          <ul className="space-y-2 text-sm">
            {brandSources.map((s) => (
              <li key={s.slug} className="flex items-center gap-2">
                <Health ok={!s.last_error} />
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="truncate hover:text-white">
                  {s.name}
                </a>
              </li>
            ))}
            {bankSources.length > 0 && (
              <li className="flex items-center gap-2">
                <Health ok={bankSources.every((s) => !s.last_error)} />
                <Link href="/bank-offers" className="truncate hover:text-white">
                  Bank card offers · {bankSources.length} banks
                </Link>
              </li>
            )}
          </ul>
          <p className="mt-3 text-xs text-white/50">Checked every 30 minutes.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/40">
        © {new Date().getFullYear()} {BRAND.name} ·{" "}
        <Link href="/admin" className="hover:text-white/70">
          Admin
        </Link>
      </div>
    </footer>
  );
}

function Health({ ok }: { ok: boolean }) {
  return ok ? (
    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2BE07F]" aria-label="Working" />
  ) : (
    <AlertTriangle className="h-4 w-4 shrink-0 text-deal-amber" aria-label="Last check failed" />
  );
}
