/**
 * "New offer for your card" push notifications for the mobile app.
 *
 * After a scrape, offers that are new this run and carry a bank card are matched
 * against each signed-in user's "My cards" (profiles.my_cards). Each user gets at
 * most ONE notification per run, on every phone that turned alerts on
 * (push_tokens). Sent through the Expo push service; dead tokens are removed.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { BANKS } from "../../src/lib/catalog";
import { usableWith } from "../../src/lib/filters";
import type { CardType, MyCard, Offer } from "../../src/lib/types";

export interface NewOffer {
  id: string;
  title: string;
  merchant: string | null;
  banks: { slug: string; card_type: CardType }[];
}

export interface PushMessage {
  to: string[];
  title: string;
  body: string;
  data: { url: string };
  sound: "default";
  channelId: "deals";
  priority: "high";
}

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

const isCard = (c: unknown): c is MyCard =>
  !!c && typeof c === "object" && typeof (c as MyCard).bank === "string" && ["credit", "debit"].includes((c as MyCard).card);

const shortName = (slug: string) => BANKS.find((b) => b.slug === slug)?.short_name ?? slug.toUpperCase();
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Pure: who gets what. One message per user, sent to all of that user's phones. */
export function planNotifications(
  offers: NewOffer[],
  devices: { token: string; user_id: string }[],
  profiles: { id: string; my_cards: unknown }[],
): PushMessage[] {
  if (!offers.length || !devices.length) return [];
  const tokens = new Map<string, string[]>();
  for (const d of devices) tokens.set(d.user_id, [...(tokens.get(d.user_id) ?? []), d.token]);

  const messages: PushMessage[] = [];
  for (const p of profiles) {
    const to = tokens.get(p.id);
    const cards = Array.isArray(p.my_cards) ? p.my_cards.filter(isCard) : [];
    if (!to?.length || !cards.length) continue;

    // usableWith only looks at each bank's slug and card_type.
    const mine = offers.filter((o) => usableWith({ banks: o.banks as unknown as Offer["banks"] }, cards));
    if (!mine.length) continue;

    if (mine.length === 1) {
      const o = mine[0];
      const bank = o.banks.find((b) => cards.some((c) => c.bank === b.slug)) ?? o.banks[0];
      messages.push({
        to,
        title: `💳 New ${shortName(bank.slug)} card offer`,
        body: clip(o.merchant && !o.title.includes(o.merchant) ? `${o.merchant}: ${o.title}` : o.title, 160),
        data: { url: `/deal/${o.id}` },
        sound: "default",
        channelId: "deals",
        priority: "high",
      });
    } else {
      const names = mine.slice(0, 2).map((o) => o.merchant ?? o.title);
      messages.push({
        to,
        title: `💳 ${mine.length} new offers for your cards`,
        body: clip(`${names.join(" · ")}${mine.length > 2 ? ` and ${mine.length - 2} more` : ""}`, 160),
        data: { url: "/banks?mine=1" },
        sound: "default",
        channelId: "deals",
        priority: "high",
      });
    }
  }
  return messages;
}

/** Find users for the new offers, send, and clean up tokens Expo says are gone. */
export async function notifyNewOffers(sb: SupabaseClient, offers: NewOffer[]): Promise<void> {
  if (!offers.length) return;
  const { data: devices, error } = await sb.from("push_tokens").select("token, user_id");
  if (error) {
    // Migration 010 not run yet: nothing to send, the scrape itself is fine.
    console.warn(`push: skipped (${error.message})`);
    return;
  }
  if (!devices?.length) return console.log(`push: ${offers.length} new card offer(s), no phones with alerts on`);

  const ids = [...new Set(devices.map((d) => d.user_id))];
  const { data: profiles, error: pErr } = await sb.from("profiles").select("id, my_cards").in("id", ids);
  if (pErr) return console.warn(`push: skipped (${pErr.message})`);

  const messages = planNotifications(offers, devices, profiles ?? []);
  if (!messages.length) return console.log(`push: ${offers.length} new card offer(s), nobody has those cards`);

  // Expo takes up to 100 notifications per request; each token counts as one.
  const flat = messages.flatMap((m) => m.to.map((to) => ({ ...m, to })));
  const dead: string[] = [];
  let sent = 0;
  for (let i = 0; i < flat.length; i += 100) {
    const batch = flat.slice(i, i + 100);
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(20_000),
      });
      const json = (await res.json().catch(() => null)) as { data?: { status: string; details?: { error?: string } }[] } | null;
      if (!res.ok || !json?.data) {
        console.warn(`push: Expo answered HTTP ${res.status}`);
        continue;
      }
      json.data.forEach((ticket, n) => {
        if (ticket.status === "ok") sent++;
        else if (ticket.details?.error === "DeviceNotRegistered") dead.push(batch[n].to);
      });
    } catch (e) {
      console.warn(`push: send failed (${e instanceof Error ? e.message : e})`);
    }
  }
  if (dead.length) await sb.from("push_tokens").delete().in("token", dead);
  console.log(`push: ${offers.length} new card offer(s) → ${messages.length} user(s), ${sent} phone(s) notified${dead.length ? `, ${dead.length} old token(s) removed` : ""}`);
}
