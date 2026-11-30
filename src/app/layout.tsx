import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Sinhala, Archivo_Black } from "next/font/google";
import { AppProvider } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sinhala = Noto_Sans_Sinhala({ subsets: ["sinhala"], weight: ["400", "600", "700"], variable: "--font-sinhala", display: "swap" });
const display = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: { default: `${BRAND.name} — All Food Deals in Sri Lanka`, template: `%s · ${BRAND.name}` },
  description: `${BRAND.taglineEn} ${BRAND.taglineSi}`,
  openGraph: { title: BRAND.name, description: BRAND.taglineEn, type: "website", locale: "en_LK", alternateLocale: ["si_LK"] },
  appleWebApp: { capable: true, title: BRAND.name },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF8F0" },
    { media: "(prefers-color-scheme: dark)", color: "#140E0A" },
  ],
  width: "device-width",
  initialScale: 1,
  // Lets the phone tab bar sit above the iPhone home indicator (env(safe-area-inset-bottom)).
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sinhala.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="overflow-x-clip font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
