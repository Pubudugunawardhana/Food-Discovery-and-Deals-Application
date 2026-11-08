import type { Metadata } from "next";
import { getFeedData } from "@/lib/data";
import { SavedView } from "@/components/views/SavedView";

export const metadata: Metadata = { title: "Saved deals", robots: { index: false } };
export const revalidate = 1800;

export default async function SavedPage() {
  const { offers } = await getFeedData();
  return <SavedView offers={offers} />;
}
