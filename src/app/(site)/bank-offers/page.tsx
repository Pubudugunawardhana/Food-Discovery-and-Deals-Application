import type { Metadata } from "next";
import { Suspense } from "react";
import { getFeedData } from "@/lib/data";
import { BANKS } from "@/lib/catalog";
import { sortOffers } from "@/lib/filters";
import { ListingBanner } from "@/components/ListingBanner";
import { BankOffersView } from "@/components/views/BankOffersView";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Bank card food offers",
  description: `Restaurant and food discounts with ${BANKS.map((b) => b.name_en).join(" and ")} credit and debit cards.`,
};

/** All bank card offers on one page; the bank is picked with the filter tabs (?bank=hnb). */
export default async function BankOffersPage() {
  const { offers } = await getFeedData();
  const list = sortOffers(
    offers.filter((o) => o.banks.length > 0),
    "discount",
  );

  return (
    <>
      <ListingBanner
        kicker="Bank card offers"
        title="Bank offers"
        subtitle="බැංකු කාඩ්පත් දීමනා"
        color="#E3262F"
        emoji=""
        count={list.length}
      />
      <Suspense>
        <BankOffersView offers={list} banks={BANKS} />
      </Suspense>
    </>
  );
}
