import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Sinhala, Archivo_Black } from "next/font/google";
import { AppProvider } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sinhala = Noto_Sans_Sinhala({ subsets: ["sinhala"], weight: ["400", "600", "700"], variable: "--font-sinhala", display: "swap" });
const display = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: { default: `${BRAND.name} — Daily Food Deals in Sri Lanka`, template: `%s · ${BRAND.name}` },
  description: `${BRAND.taglineEn} ${BRAND.taglineSi}`,
  openGraph: { title: BRAND.name, description: BRAND.taglineEn, type: "website", locale: "en_LK", alternateLocale: ["si_LK"] },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${sinhala.variable} ${display.variable}`}>
      <body className="font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
