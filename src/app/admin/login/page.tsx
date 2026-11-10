import { redirect } from "next/navigation";
import { safeNext } from "@/lib/authHelpers";

/** Old admin login URL: everyone signs in on /login now. Kept so bookmarks still work. */
export default async function AdminLoginRedirect({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const { next, reason } = await searchParams;
  const q = new URLSearchParams({ next: safeNext(next, "/admin") });
  if (reason) q.set("reason", reason);
  redirect(`/login?${q}`);
}
