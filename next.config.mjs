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
  "essstr.blob.core.windows.net", // Keells
  "cargillsonline.com", // Cargills
  "objectstorage.ap-mumbai-1.oraclecloud.com", // Glomark
  "**.supabase.co",
];
/** Sites that only serve plain http (no https at all). Our server fetches the
 *  image and serves it over https, so visitors never load http content. */
export const HTTP_ONLY_IMAGE_HOSTS = [
  "www.lankasathosa.org", // Lanka Sathosa
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Bank pages were merged into one /bank-offers page with a bank filter.
  async redirects() {
    return [
      { source: "/bank/:slug", destination: "/bank-offers?bank=:slug", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      ...OFFER_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
      ...HTTP_ONLY_IMAGE_HOSTS.map((hostname) => ({ protocol: "http", hostname })),
    ],
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // offer images rarely change
  },
};

export default nextConfig;
