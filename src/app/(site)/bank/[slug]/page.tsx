import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFeedData } from "@/lib/data";
import { BANK_SOURCE, BANKS, BRANDS, SOURCES } from "@/lib/catalog";
import { sortOffers } from "@/lib/filters";
import { ListingBanner } from "@/components/ListingBanner";
import { ListingView } from "@/components/views/ListingView";

export const revalidate = 1800;
export const dynamicParams = false;

export function generateStaticParams() {
  return BANKS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const bank = BANKS.find((b) => b.slug === slug);
  return bank ? { title: `${bank.short_name} card food offers`, description: `Restaurant and food discounts with ${bank.name_en} credit and debit cards.` } : {};
}

export default async function BankPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const bank = BANKS.find((b) => b.slug === slug);
  if (!bank) notFound();
  const { offers } = await getFeedData();
  const list = sortOffers(offers.filter((o) => o.banks.some((b) => b.slug === slug)), "discount");
  const source = SOURCES[BANK_SOURCE[slug]];

  return (
    <>
      <ListingBanner
        kicker="Bank card offers"
        title={`${bank.short_name} food offers`}
        subtitle={bank.name_si}
        color={bank.brand_color}
        emoji="💳"
        count={list.length}
        officialUrl={source.url}
        officialLabel={`All ${source.site} promotions`}
      />
      <ListingView offers={list} brands={BRANDS} banks={[]} />
    </>
  );
}
