const DAY = 86_400_000;
const HOUR = 3_600_000;
/** Sri Lanka is UTC+5:30 all year (no daylight saving). */
const LK_OFFSET = 5.5 * HOUR;

/**
 * Is a source with fixed check times due? `hours` are Sri Lankan hours (0–23).
 * True once per slot: the first run after the hour starts does the check, even if
 * that run is late, and later runs wait for the next slot (also after a failure).
 */
export function isSlotDue(hours: number[], lastRunAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastRunAt) return true;
  const midnight = Math.floor((now + LK_OFFSET) / DAY) * DAY - LK_OFFSET;
  const slots = hours.flatMap((h) => [midnight - DAY + h * HOUR, midnight + h * HOUR]).filter((t) => t <= now);
  return new Date(lastRunAt).getTime() < Math.max(...slots);
}
