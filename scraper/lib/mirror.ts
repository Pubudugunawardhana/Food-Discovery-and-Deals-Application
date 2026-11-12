import type { SupabaseClient } from "@supabase/supabase-js";
import type { ScrapedOffer } from "./types";
import { USER_AGENT } from "./http";

export const MIRROR_BUCKET = "offer-images";

/**
 * Copies offer pictures into our own Supabase Storage bucket, for sites whose
 * image server is too slow (or http-only) for the website to load from directly.
 * Already-copied pictures are reused without downloading again. New ones are
 * downloaded a few at a time within a time budget; any not done yet keep their
 * original URL and are copied on a later run.
 */
export async function mirrorImages(
  sb: SupabaseClient,
  folder: string,
  offers: ScrapedOffer[],
  { budgetMs = 4 * 60_000, concurrency = 6, timeoutMs = 90_000 } = {},
): Promise<{ reused: number; copied: number; failed: number; left: number }> {
  const storage = sb.storage.from(MIRROR_BUCKET);
  const { data: listed, error } = await storage.list(folder, { limit: 10_000 });
  if (error) throw new Error(`storage bucket "${MIRROR_BUCKET}" not readable (${error.message}) — run supabase/migrations/008_sathosa.sql`);
  const have = new Set((listed ?? []).map((f) => f.name));

  const fileName = (url: string, id: string) => {
    const ext = (url.match(/\.(png|jpe?g|webp|gif)(?:$|\?)/i)?.[1] ?? "png").toLowerCase().replace("jpeg", "jpg");
    return `${id.replace(/[^a-z0-9-]+/gi, "-")}.${ext}`;
  };
  const publicUrl = (name: string) => storage.getPublicUrl(`${folder}/${name}`).data.publicUrl;

  let reused = 0;
  const todo: { o: ScrapedOffer; name: string }[] = [];
  for (const o of offers) {
    if (!o.imageUrl) continue;
    const name = fileName(o.imageUrl, o.externalId);
    if (have.has(name)) {
      o.imageUrl = publicUrl(name);
      reused++;
    } else todo.push({ o, name });
  }

  const deadline = Date.now() + budgetMs;
  let copied = 0;
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < todo.length && Date.now() < deadline) {
      const { o, name } = todo[next++];
      try {
        const res = await fetch(o.imageUrl!, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
        const type = res.headers.get("content-type") ?? "";
        if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
        const body = new Uint8Array(await res.arrayBuffer());
        const { error: upErr } = await storage.upload(`${folder}/${name}`, body, { contentType: type, upsert: true, cacheControl: "604800" });
        if (upErr) throw upErr;
        o.imageUrl = publicUrl(name);
        copied++;
      } catch {
        failed++; // keeps the original URL; tried again next run
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return { reused, copied, failed, left: Math.max(0, todo.length - next) };
}
