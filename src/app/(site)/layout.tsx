import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BackToTop } from "@/components/BackToTop";
import { getFeedData } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { sources } = await getFeedData();
  return (
    <>
      <SiteHeader />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter sources={sources} />
      <BackToTop />
    </>
  );
}
