import type { Metadata } from "next";
import { getFeedData } from "@/lib/data";
import { BANKS } from "@/lib/catalog";
import { MyCardsView } from "@/components/views/MyCardsView";

export const metadata: Metadata = { title: "My cards", robots: { index: false } };
export const revalidate = 1800;

export default async function MyCardsPage() {
  const { offers } = await getFeedData();
  return <MyCardsView offers={offers.filter((o) => o.banks.length)} banks={BANKS} />;
}
