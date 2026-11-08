import { Feed } from "@/components/Feed";
import { getCatalog, getFeed } from "@/lib/data";
import { todayInColombo } from "@/lib/format";

// Re-generate the feed every 5 minutes (ISR); admins publishing new days show up quickly.
export const revalidate = 300;

export default async function HomePage() {
  const [collections, { brands, banks }] = await Promise.all([getFeed(), getCatalog()]);
  return <Feed collections={collections} brands={brands} banks={banks} today={todayInColombo()} />;
}
