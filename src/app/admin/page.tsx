import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getCatalog, getFeed } from "@/lib/data";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { todayInColombo } from "@/lib/format";

export const metadata: Metadata = { title: "Admin CMS", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Defence in depth: re-check the session server-side (middleware already guards this route).
  const supabase = await getServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) redirect("/admin/login?next=/admin");
  }
  const [{ brands, banks }, recent] = await Promise.all([getCatalog(), getFeed(14)]);
  return <AdminDashboard brands={brands} banks={banks} recent={recent} today={todayInColombo()} demo={!isSupabaseConfigured} />;
}
