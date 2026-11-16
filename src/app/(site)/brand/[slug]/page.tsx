import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFeedData } from "@/lib/data";
import { BANKS, BRANDS, SOURCES } from "@/lib/catalog";
import { sortOffers } from "@/lib/filters";
import { ListingBanner } from "@/components/ListingBanner";
import { ListingView } from "@/components/views/ListingView";
import { Freshness } from "@/components/Freshness";
import type { SourceSlug } from "@/lib/types";

export const revalidate = 1800;
export const dynamicParams = false;

const EMOJI: Record<string, string> = { kfc: "🍗", "pizza-hut": "🍕", dominos: "🍕", keells: "🛒", cargills: "🛒", sathosa: "🛒", glomark: "🛒" };

export function generateStaticParams() {
  return BRANDS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = BRANDS.find((b) => b.slug === slug);
  if (!brand) return {};
  return brand.category === "supermarket"
    ? { title: `${brand.name_en} promotions today`, description: `Every current ${brand.name_en} Sri Lanka promotion and discount, biggest savings first.` }
    : { title: `${brand.name_en} offers today`, description: `All current ${brand.name_en} Sri Lanka deals, plus bank card discounts at ${brand.name_en}.` };
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = BRANDS.find((b) => b.slug === slug);
  if (!brand) notFound();
  const { offers, sources } = await getFeedData();
  // Includes bank card offers at this brand (e.g. "HNB: 50% off @ Pizza Hut").
  const market = brand.category === "supermarket";
  // Supermarkets list hundreds of items: biggest savings first is the useful order there.
  const list = sortOffers(offers.filter((o) => o.brand?.slug === slug), market ? "discount" : "newest");
  const source = SOURCES[slug as SourceSlug];

  return (
    <>
      <ListingBanner
        kicker={market ? "Supermarket deals" : "Restaurant deals"}
        title={market ? `${brand.name_en} promotions` : `${brand.name_en} offers`}
        color={brand.brand_color}
        emoji={EMOJI[slug] ?? "🍽️"}
        count={list.length}
        officialUrl={source.url}
        officialLabel={`Open ${source.site}`}
        fresh={<Freshness sources={sources} only={[slug as SourceSlug]} tone="dark" />}
      />
      <ListingView offers={list} brands={[]} banks={BANKS} market={market} />
    </>
  );
}
