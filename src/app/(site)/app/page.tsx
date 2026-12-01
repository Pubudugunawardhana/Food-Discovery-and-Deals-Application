import type { Metadata } from "next";
import QRCode from "qrcode";
import { APK_URL, getLatestRelease } from "@/lib/app";
import { BRAND } from "@/lib/brand";
import { AppView } from "@/components/views/AppView";

export const metadata: Metadata = {
  title: "Get the Android app",
  description: `Download the ${BRAND.name} app for Android: every food, supermarket and bank card deal in Sri Lanka, in your pocket.`,
};
export const revalidate = 3600;

export default async function AppPage() {
  const [release, qr] = await Promise.all([
    getLatestRelease(),
    // Scan from a computer screen to download on the phone.
    QRCode.toString(APK_URL, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#24140A", light: "#FFFFFF" } }),
  ]);
  return <AppView release={release} apkUrl={APK_URL} qrSvg={qr} />;
}
