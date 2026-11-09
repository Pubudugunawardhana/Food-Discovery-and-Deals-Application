/** Image hosts of the official sites we collect offers from. Images are fetched
 *  by our server (Next.js image optimizer), resized and cached, so visitors
 *  never depend on the brands' image servers accepting their browser. */
export const OFFER_IMAGE_HOSTS = [
  "admin-kfc-web.azurewebsites.net", // KFC
  "adminsc.pizzahut.lk", // Pizza Hut
  "**.dominoslk.com", // Domino's
  "assets.hnb.lk", // HNB
  "s3.ap-southeast-1.amazonaws.com", // Commercial Bank, BOC
  "www.peoplesbank.lk", // People's Bank
  "www.seylan.lk", // Seylan
  "assets.nationstrust.com", // Nations Trust
  "ndbbankweb.ndbbank.com", // NDB
  "**.supabase.co",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Bank pages were merged into one /bank-offers page with a bank filter.
  async redirects() {
    return [
      { source: "/bank/:slug", destination: "/bank-offers?bank=:slug", permanent: true },
      // The profile page was folded into the header account panel.
      { source: "/profile", destination: "/my-cards", permanent: false },
    ];
  },
  images: {
    remotePatterns: OFFER_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // offer images rarely change
  },
};

export default nextConfig;
