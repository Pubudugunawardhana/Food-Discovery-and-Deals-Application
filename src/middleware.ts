import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { DEV_ADMIN_BYPASS } from "@/lib/devAdmin";

/**
 * Refreshes the Supabase session cookie and guards /admin.
 * Only users whose profiles.role is 'editor' or 'admin' get through; RLS enforces
 * the same rule on every write, so this is UX, not the only line of defence.
 * In demo mode (no Supabase env) /admin is open so the prototype can be explored.
 */
export async function middleware(req: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        toSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // /admin/login just redirects to /login, so it needs no guard.
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin") && !req.nextUrl.pathname.startsWith("/admin/login");
  if (!isAdminRoute) return res;
  // localhost only: the page itself falls back to a read-only demo for non-editors.
  if (DEV_ADMIN_BYPASS) return res;

  const redirect = (reason: string) => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}&reason=${reason}`;
    return NextResponse.redirect(url);
  };

  if (!user) return redirect("signin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["editor", "admin"].includes(profile.role)) return redirect("forbidden");
  return res;
}

export const config = {
  matcher: ["/admin/:path*"],
};
