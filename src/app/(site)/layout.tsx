import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BackToTop } from "@/components/BackToTop";
import { MobileTabBar } from "@/components/MobileTabBar";
import { AppBanner } from "@/components/AppBanner";
import { getFeedData } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { sources } = await getFeedData();
  return (
    // Phones: room at the bottom for the tab bar.
    <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <SiteHeader />
      <AppBanner />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter sources={sources} />
      <BackToTop />
      <MobileTabBar />
    </div>
  );
}
