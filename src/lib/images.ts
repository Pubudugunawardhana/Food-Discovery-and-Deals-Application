/** Hosts allowed in next.config.mjs (OFFER_IMAGE_HOSTS) → served through the Next.js image optimizer. */
export const OPTIMIZED_HOST =
  /^https:\/\/(admin-kfc-web\.azurewebsites\.net|adminsc\.pizzahut\.lk|([a-z0-9-]+\.)*dominoslk\.com|assets\.hnb\.lk|s3\.ap-southeast-1\.amazonaws\.com|[a-z0-9-]+\.supabase\.co|objectstorage\.ap-mumbai-1\.oraclecloud\.com)\/|^http:\/\/www\.lankasathosa\.org\//;

/** Small thumbnail URL fetched by our server (works even when a brand's CDN blocks browsers). */
export function thumbSrc(url: string, width: 128 | 256 = 128) {
  return OPTIMIZED_HOST.test(url) ? `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=70` : url;
}
