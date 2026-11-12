import type { Browser, Response } from "playwright";

const SITE = process.env.SITE_URL || "https://github.com/Pubudugunawardhana/Food-Discovery-and-Deals-Application";
/** Honest identification: a normal browser string plus our bot name and contact link. */
export const USER_AGENT = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36 OfferGiraffeBot/1.0 (+${SITE})`;

const robotsCache = new Map<string, string[]>();

/** Disallow rules that apply to us (the `*` group and any OfferGiraffeBot group). */
async function disallowed(origin: string): Promise<string[]> {
  if (robotsCache.has(origin)) return robotsCache.get(origin)!;
  let rules: string[] = [];
  try {
    const res = await fetch(`${origin}/robots.txt`, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    if (res.ok && (res.headers.get("content-type") ?? "").includes("text/plain")) {
      let applies = false;
      for (const raw of (await res.text()).split(/\r?\n/)) {
        const line = raw.replace(/#.*/, "").trim();
        const [key, ...rest] = line.split(":");
        const value = rest.join(":").trim();
        if (/^user-agent$/i.test(key)) applies = value === "*" || /offergiraffe/i.test(value);
        else if (applies && /^disallow$/i.test(key) && value) rules.push(value);
      }
    }
  } catch {
    rules = []; // robots.txt unreachable → treat as allowed (standard behaviour)
  }
  robotsCache.set(origin, rules);
  return rules;
}

export async function assertAllowed(url: string) {
  const u = new URL(url);
  const rules = await disallowed(u.origin);
  const blocked = rules.find((r) => u.pathname.startsWith(r));
  if (blocked) throw new Error(`robots.txt disallows ${u.pathname} (rule: ${blocked})`);
}

/** GET with robots.txt check, timeout and one retry. */
export async function fetchText(url: string, init: RequestInit = {}, timeoutMs = 30_000): Promise<string> {
  await assertAllowed(url);
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/json;q=0.9,*/*;q=0.8", ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw lastErr;
}

let browserPromise: Promise<Browser> | null = null;

/**
 * Shared headless browser. Uses the installed Google Chrome by default: the
 * bundled headless shell is rejected by the bot protection on some sites.
 */
export function getBrowser(): Promise<Browser> {
  browserPromise ??= (async () => {
    const { chromium } = await import("playwright");
    const channel = process.env.SCRAPER_BROWSER_CHANNEL ?? "chrome";
    try {
      return await chromium.launch({ channel: channel === "bundled" ? undefined : channel });
    } catch (e) {
      console.warn(`[browser] channel "${channel}" unavailable, falling back to bundled Chromium:`, (e as Error).message.split("\n")[0]);
      return chromium.launch();
    }
  })();
  return browserPromise;
}

export async function closeBrowser() {
  if (browserPromise) await (await browserPromise).close().catch(() => {});
  browserPromise = null;
}

/**
 * Open `pageUrl` in the browser and return the JSON body of the first response
 * whose URL matches `match` (the site's own API call, made with its own token).
 */
export async function captureJson<T>(pageUrl: string, match: RegExp, timeoutMs = 60_000): Promise<T> {
  await assertAllowed(pageUrl);
  const browser = await getBrowser();
  const ctx = await browser.newContext({ userAgent: USER_AGENT, viewport: { width: 1280, height: 900 }, locale: "en-US" });
  const page = await ctx.newPage();
  try {
    // Read every matching response as it arrives: the first one can be lost when
    // the page redirects (its body is discarded), so keep the first readable one.
    const result = new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no readable response matching ${match} within ${timeoutMs / 1000}s`)), timeoutMs);
      page.on("response", async (r: Response) => {
        if (!match.test(r.url()) || r.status() !== 200 || r.request().method() === "OPTIONS") return;
        try {
          const body = (await r.json()) as T;
          clearTimeout(timer);
          resolve(body);
        } catch {
          /* body discarded or not JSON — wait for the next one */
        }
      });
    });
    page.goto(pageUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs }).catch(() => {
      /* the response wait reports the real failure */
    });
    return await result;
  } finally {
    await ctx.close();
  }
}

/**
 * Like captureJson, but keeps every matching JSON response: for pages that load
 * their list in batches as you scroll (infinite scroll). `prepare` can move the
 * page first (e.g. follow a link whose id changes monthly). Scrolls until no new
 * batch arrives for `idleMs`, or `maxResponses` batches were read.
 */
export async function captureJsonAll<T>(
  pageUrl: string,
  match: RegExp,
  opts: {
    scroll?: boolean;
    maxResponses?: number;
    idleMs?: number;
    timeoutMs?: number;
    prepare?: (page: import("playwright").Page) => Promise<void>;
    /** True when this batch is the end of the list (e.g. fewer items than a full page). */
    isLast?: (body: T) => boolean;
  } = {},
): Promise<T[]> {
  const { scroll = false, maxResponses = 30, idleMs = 6_000, timeoutMs = 90_000 } = opts;
  await assertAllowed(pageUrl);
  const browser = await getBrowser();
  const ctx = await browser.newContext({ userAgent: USER_AGENT, viewport: { width: 1280, height: 900 }, locale: "en-US" });
  const page = await ctx.newPage();
  const bodies: T[] = [];
  let last = Date.now();
  page.on("response", async (r: Response) => {
    if (!match.test(r.url()) || r.status() !== 200 || r.request().method() === "OPTIONS") return;
    try {
      bodies.push((await r.json()) as T);
      last = Date.now();
    } catch {
      /* body discarded or not JSON */
    }
  });
  try {
    await page.goto(pageUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs });
    if (opts.prepare) await opts.prepare(page);
    const started = Date.now();
    // Wait for the first batch.
    while (!bodies.length && Date.now() - started < timeoutMs) await page.waitForTimeout(500);
    if (!bodies.length) throw new Error(`no readable response matching ${match} within ${timeoutMs / 1000}s`);
    if (scroll) {
      last = Date.now();
      let nudges = 0;
      const ended = () => !!opts.isLast && bodies.length > 0 && opts.isLast(bodies[bodies.length - 1]);
      while (bodies.length < maxResponses && !ended() && Date.now() - started < timeoutMs * 3) {
        if (Date.now() - last >= idleMs) {
          // A slow batch looks like the end of the list. Scroll up a little and back
          // down so the page asks again, a few times before giving up.
          if (++nudges > 3) break;
          await page.mouse.wheel(0, -2500);
          await page.waitForTimeout(800);
          last = Date.now();
        }
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.mouse.wheel(0, 1500);
        await page.waitForTimeout(1200); // gentle: one batch at a time
      }
    } else {
      await page.waitForTimeout(1500);
    }
    return bodies;
  } finally {
    await ctx.close();
  }
}
