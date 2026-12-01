/**
 * The Android app download. APKs are published as GitHub releases in a public repo with
 * the same file name every time, so this one link always gives the newest version.
 */
const RELEASES_REPO = "Pubudugunawardhana/offer-giraffe-releases";

export const APK_URL =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL || `https://github.com/${RELEASES_REPO}/releases/latest/download/offer-giraffe.apk`;
export const RELEASES_URL = `https://github.com/${RELEASES_REPO}/releases`;

export interface AppRelease {
  version: string;
  /** Size of the APK in MB, when known. */
  sizeMB: number | null;
  publishedAt: string | null;
}

/** Version and size of the newest APK (checked at most once an hour). */
export async function getLatestRelease(): Promise<AppRelease> {
  const fallback: AppRelease = { version: "1.0.0", sizeMB: null, publishedAt: null };
  try {
    const res = await fetch(`https://api.github.com/repos/${RELEASES_REPO}/releases/latest`, {
      headers: { accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return fallback;
    const r = (await res.json()) as { tag_name?: string; published_at?: string; assets?: { name: string; size: number }[] };
    const apk = r.assets?.find((a) => a.name.endsWith(".apk"));
    return {
      version: (r.tag_name ?? fallback.version).replace(/^v/, ""),
      sizeMB: apk ? Math.round(apk.size / 1_000_000) : null,
      publishedAt: r.published_at ?? null,
    };
  } catch {
    return fallback;
  }
}
