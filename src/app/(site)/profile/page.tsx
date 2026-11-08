import type { Metadata } from "next";
import { getFeedData } from "@/lib/data";
import { BANKS } from "@/lib/catalog";
import { ProfileView } from "@/components/views/ProfileView";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
export const revalidate = 1800;

export default async function ProfilePage() {
  const { offers } = await getFeedData();
  // Only bank offers matter here (counts per card); keep the payload small.
  const bankOffers = offers.filter((o) => o.banks.length).map((o) => ({ id: o.id, banks: o.banks }));
  return <ProfileView offers={bankOffers} banks={BANKS} />;
}
