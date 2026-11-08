import { HomeView } from "@/components/views/HomeView";
import { getFeedData } from "@/lib/data";
import { BANKS, BRANDS } from "@/lib/catalog";

// Pages are rebuilt at most every 30 min; the scraper also triggers /api/revalidate after each run.
export const revalidate = 1800;

export default async function HomePage() {
  const data = await getFeedData();
  return <HomeView data={data} brands={BRANDS} banks={BANKS} />;
}
