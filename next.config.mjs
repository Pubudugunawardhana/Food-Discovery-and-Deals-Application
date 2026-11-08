/** Image hosts of the official sites we collect offers from. Images are fetched
 *  by our server (Next.js image optimizer), resized and cached, so visitors
 *  never depend on the brands' image servers accepting their browser. */
export const OFFER_IMAGE_HOSTS = [
  "admin-kfc-web.azurewebsites.net", // KFC
  "adminsc.pizzahut.lk", // Pizza Hut
  "**.dominoslk.com", // Domino's
  "assets.hnb.lk", // HNB
  "s3.ap-southeast-1.amazonaws.com", // Commercial Bank
  "**.supabase.co",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: OFFER_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // offer images rarely change
  },
};

export default nextConfig;
