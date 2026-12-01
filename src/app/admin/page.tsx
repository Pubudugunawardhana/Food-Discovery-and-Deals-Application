import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboard, type AdminOffer, type AdminSource } from "@/components/admin/AdminDashboard";
import { getFeedData } from "@/lib/data";
import { getServerSupabase } from "@/lib/supabase/server";
import { DEV_ADMIN_BYPASS } from "@/lib/devAdmin";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await getServerSupabase();

  // Demo mode: read-only view of the snapshot. Also used on localhost for non-editors.
  const editor = supabase ? await isEditor(supabase) : false;
  if (!supabase || (DEV_ADMIN_BYPASS && !editor)) {
    const data = await getFeedData();
    const offers: AdminOffer[] = data.offers.map((o) => ({
      id: o.id,
      source: o.source,
      title_en: o.title_en,
      title_si: o.title_si,
      who: o.brand?.name_en ?? o.merchant_name ?? "",
      status: "live",
      is_pinned: o.is_pinned,
      image_url: o.image_url,
      source_url: o.source_url,
      first_seen_at: o.first_seen_at,
      last_seen_at: o.last_seen_at,
      expires_at: o.expires_at,
    }));
    const sources: AdminSource[] = data.sources.map((s) => ({ ...s, is_enabled: true, last_run: null }));
    return <AdminDashboard offers={offers} sources={sources} demo />;
  }

  // Defence in depth: the middleware already guards /admin.
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/admin");

  // Supabase returns at most 1000 rows per request, so live and hidden offers are read
  // page by page (all of them: the per-source counts need every one). Expired offers
  // only grow, so just the newest 1000 are listed and the total is counted.
  const OFFER_COLUMNS =
    "id, title_en, title_si, status, is_pinned, image_url, source_url, first_seen_at, last_seen_at, expires_at, merchant_name, brands(name_en), sources!inner(slug)";
  const PAGE = 1000;
  const current = async () => {
    const rows: unknown[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("offers")
        .select(OFFER_COLUMNS)
        .in("status", ["live", "hidden"])
        .order("first_seen_at", { ascending: false })
        .order("id")
        .range(from, from + PAGE - 1);
      if (error || !data) break;
      rows.push(...data);
      if (data.length < PAGE || from >= 20 * PAGE) break; // stop at 21k rows, just in case
    }
    return rows;
  };
  const [currentRows, expiredRes, sourcesRes, runsRes] = await Promise.all([
    current(),
    supabase
      .from("offers")
      .select(OFFER_COLUMNS, { count: "exact" })
      .eq("status", "expired")
      .order("last_seen_at", { ascending: false })
      .limit(PAGE),
    supabase.from("sources").select("id, slug, name, kind, url, is_enabled, last_success_at, last_error").order("slug"),
    supabase.from("scrape_runs").select("source_id, started_at, found, inserted, expired, error").order("started_at", { ascending: false }).limit(100),
  ]);

  type Row = {
    id: string;
    title_en: string;
    title_si: string | null;
    status: AdminOffer["status"];
    is_pinned: boolean;
    image_url: string | null;
    source_url: string | null;
    first_seen_at: string;
    last_seen_at: string;
    expires_at: string | null;
    merchant_name: string | null;
    brands: { name_en: string } | null;
    sources: { slug: AdminOffer["source"] };
  };
  const offers: AdminOffer[] = ([...currentRows, ...(expiredRes.data ?? [])] as unknown as Row[]).map((r) => ({
    id: r.id,
    source: r.sources.slug,
    title_en: r.title_en,
    title_si: r.title_si,
    who: r.brands?.name_en ?? r.merchant_name ?? "",
    status: r.status,
    is_pinned: r.is_pinned,
    image_url: r.image_url,
    source_url: r.source_url ?? "",
    first_seen_at: r.first_seen_at,
    last_seen_at: r.last_seen_at,
    expires_at: r.expires_at,
  }));
  const runs = runsRes.data ?? [];
  const sources: AdminSource[] = (sourcesRes.data ?? []).map((s) => ({
    ...s,
    last_run: runs.find((r) => r.source_id === s.id) ?? null,
  }));

  return <AdminDashboard offers={offers} sources={sources} expiredTotal={expiredRes.count ?? undefined} demo={false} />;
}

async function isEditor(supabase: NonNullable<Awaited<ReturnType<typeof getServerSupabase>>>) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  return !!data && ["editor", "admin"].includes(data.role);
}
