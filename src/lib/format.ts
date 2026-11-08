import { DAY_NAMES, MONTHS_SHORT } from "./i18n";

const lkr = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

/** Rs. 5,390 */
export function formatLKR(value: number | null | undefined): string {
  if (value == null) return "";
  return `Rs. ${lkr.format(value)}`;
}

/** 12.4K, 1.2M */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/** Parse YYYY-MM-DD as a calendar date (no timezone drift). */
export function parseISODate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return {
    year: y,
    month: m,
    day: d,
    monthShort: MONTHS_SHORT[m - 1],
    weekday: DAY_NAMES[date.getUTCDay()],
  };
}

/** Today's date in Sri Lanka (Asia/Colombo) as YYYY-MM-DD. */
export function todayInColombo(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(now);
}

export function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + delta));
  return date.toISOString().slice(0, 10);
}

/** "Ends in 3 days" / "Ends today" / null when no expiry. */
export function expiryLabel(expiresAt: string | null, now = new Date()): { text: string; urgent: boolean; expired: boolean } | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - now.getTime();
  if (ms <= 0) return { text: "Expired", urgent: false, expired: true };
  const hours = ms / 36e5;
  if (hours < 24) return { text: `Ends in ${Math.max(1, Math.round(hours))}h`, urgent: true, expired: false };
  const days = Math.ceil(hours / 24);
  return { text: `Ends in ${days} day${days === 1 ? "" : "s"}`, urgent: days <= 2, expired: false };
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** "just now", "12 min ago", "3 h ago", "2 days ago" */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "—";
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

/** Offer first seen within the last 24 h. */
export function isNew(firstSeenAt: string, now = Date.now()) {
  return now - new Date(firstSeenAt).getTime() < 86_400_000;
}
