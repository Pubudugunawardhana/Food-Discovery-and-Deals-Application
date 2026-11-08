"use client";

import type { CardType, CoverTheme, DealType } from "./types";
import { getBrowserSupabase } from "./supabase/client";

export interface DraftBank {
  bankId: string;
  cardType: CardType;
  discountPercent: number | null;
}

export interface DraftOffer {
  key: string;
  file: File | null;
  previewUrl: string | null;
  brandId: string;
  dealType: DealType;
  titleEn: string;
  titleSi: string;
  descriptionEn: string;
  descriptionSi: string;
  originalPrice: number | null;
  offerPrice: number | null;
  discountPercent: number | null;
  promoCode: string;
  terms: string;
  expiresOn: string; // YYYY-MM-DD
  banks: DraftBank[];
}

export interface DraftCollection {
  date: string;
  titleEn: string;
  titleSi: string;
  theme: CoverTheme;
  publish: boolean;
}

export function toPayload(c: DraftCollection, offers: DraftOffer[]) {
  return {
    daily_collection: {
      collection_date: c.date,
      title_en: c.titleEn,
      title_si: c.titleSi || null,
      cover_theme: c.theme,
      is_published: c.publish,
      published_at: c.publish ? new Date().toISOString() : null,
    },
    offers: offers.map((o, position) => ({
      position,
      brand_id: o.brandId,
      deal_type: o.dealType,
      title_en: o.titleEn,
      title_si: o.titleSi || null,
      description_en: o.descriptionEn || null,
      description_si: o.descriptionSi || null,
      original_price: o.originalPrice,
      offer_price: o.offerPrice,
      discount_percent: o.discountPercent,
      promo_code: o.promoCode || null,
      terms: o.terms || null,
      valid_from: `${c.date}T00:00:00+05:30`,
      expires_at: o.expiresOn ? `${o.expiresOn}T23:59:00+05:30` : null,
      flyer: o.file ? `${o.file.name} (${Math.round(o.file.size / 1024)} KB)` : null,
      banks: o.banks.map((b) => ({ bank_id: b.bankId, card_type: b.cardType, discount_percent: b.discountPercent })),
    })),
  };
}

export function validate(c: DraftCollection, offers: DraftOffer[]): string[] {
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date)) errors.push("Pick a collection date.");
  if (!c.titleEn.trim()) errors.push("Collection title (English) is required.");
  if (!offers.length) errors.push("Add at least one flyer.");
  offers.forEach((o, i) => {
    const n = `Flyer ${i + 1}`;
    if (!o.file) errors.push(`${n}: upload an image.`);
    if (!o.brandId) errors.push(`${n}: choose a brand.`);
    if (!o.titleEn.trim()) errors.push(`${n}: English title is required.`);
    if (o.originalPrice != null && o.offerPrice != null && o.offerPrice > o.originalPrice)
      errors.push(`${n}: offer price can't exceed the original price.`);
    if (o.expiresOn && o.expiresOn < c.date) errors.push(`${n}: expiry is before the collection date.`);
  });
  return errors;
}

const ext = (f: File) => (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Uploads flyers + generated cover to Storage and writes the rows.
 * RLS restricts every step to editors/admins.
 */
export async function publishCollection(
  c: DraftCollection,
  offers: DraftOffer[],
  onProgress: (msg: string) => void,
): Promise<{ collectionId: string }> {
  const sb = getBrowserSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) throw new Error("You are signed out.");

  // 1) Auto-generate the cover thumbnail and upload it.
  onProgress("Generating cover…");
  const svg = await fetch(`/api/cover?date=${c.date}&theme=${c.theme}&count=${offers.length}`).then((r) => r.blob());
  const coverPath = `covers/${c.date}-${c.theme}.svg`;
  const cover = await sb.storage.from("flyers").upload(coverPath, svg, { upsert: true, contentType: "image/svg+xml" });
  if (cover.error) throw cover.error;
  const coverUrl = sb.storage.from("flyers").getPublicUrl(coverPath).data.publicUrl;

  // 2) Upsert the daily collection (one per date).
  onProgress("Saving collection…");
  const { data: row, error: colErr } = await sb
    .from("daily_collections")
    .upsert(
      {
        collection_date: c.date,
        title_en: c.titleEn,
        title_si: c.titleSi || null,
        cover_theme: c.theme,
        cover_image_url: coverUrl,
        is_published: c.publish,
        published_at: c.publish ? new Date().toISOString() : null,
        created_by: auth.user.id,
      },
      { onConflict: "collection_date" },
    )
    .select("id")
    .single();
  if (colErr) throw colErr;

  // 3) Upload flyers in parallel.
  const urls = await Promise.all(
    offers.map(async (o, i) => {
      onProgress(`Uploading flyer ${i + 1}/${offers.length}…`);
      const path = `${c.date}/${crypto.randomUUID()}.${ext(o.file!)}`;
      const up = await sb.storage.from("flyers").upload(path, o.file!, { contentType: o.file!.type, cacheControl: "31536000" });
      if (up.error) throw up.error;
      return sb.storage.from("flyers").getPublicUrl(path).data.publicUrl;
    }),
  );

  // 4) Insert offers, then bank tags.
  onProgress("Saving offers…");
  const payload = toPayload(c, offers).offers;
  const { data: inserted, error: offErr } = await sb
    .from("offers")
    .insert(
      payload.map(({ banks: _banks, flyer: _flyer, ...o }, i) => ({ ...o, collection_id: row.id, flyer_image_url: urls[i] })),
    )
    .select("id, position");
  if (offErr) throw offErr;

  const bankRows = inserted.flatMap((ins) =>
    payload[ins.position].banks.map((b) => ({ offer_id: ins.id, ...b })),
  );
  if (bankRows.length) {
    const { error } = await sb.from("offer_banks").insert(bankRows);
    if (error) throw error;
  }
  onProgress("Done!");
  return { collectionId: row.id };
}
