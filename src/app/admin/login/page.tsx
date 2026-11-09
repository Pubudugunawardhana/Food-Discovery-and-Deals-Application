"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, User } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Mascot } from "@/components/Mascot";
import { BRAND } from "@/lib/brand";
import { DEV_ADMIN_BYPASS } from "@/lib/devAdmin";

/**
 * Editors can sign in with a short username: "admin" → admin@offergiraffe.lk.
 * Anything with an "@" is used as the email as-is. Override the domain with
 * NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN.
 */
const USERNAME_DOMAIN = process.env.NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN || "offergiraffe.lk";
const toEmail = (login: string) => {
  const v = login.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${USERNAME_DOMAIN}`;
};

const FORBIDDEN = "Signed in, but this account isn't an editor or admin. Ask an admin to give it the editor role.";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const reason = params.get("reason");
  const [error, setError] = useState<string | null>(null);
  const supabase = getBrowserSupabase();
  // Only allow a same-site path after sign-in (no "//evil.com" or "/\evil.com").
  const nextRaw = params.get("next") || "/admin";
  const next = /^\/(?![/\\])/.test(nextRaw) ? nextRaw : "/admin";

  // The middleware sends signed-in users without the editor role back here with ?reason=forbidden.
  useEffect(() => {
    if (reason === "forbidden") setError(FORBIDDEN);
  }, [reason]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return router.push("/admin");
    // localhost: Sign in with empty fields goes straight to the (read-only) panel.
    if (DEV_ADMIN_BYPASS && !email && !password) return router.push(next);
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email: toEmail(email), password });
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    // Check the role here so a non-editor gets a clear message instead of bouncing back.
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (!profile || !["editor", "admin"].includes(profile.role)) {
      setBusy(false);
      return setError(FORBIDDEN);
    }
    router.replace(next);
    router.refresh();
  };

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-cream px-4 text-cocoa">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-surface shadow-card p-6 ring-1 ring-cocoa/10">
        <Mascot className="mx-auto mb-2 w-20" />
        <h1 className="text-center text-xl font-black">{BRAND.name} CMS</h1>
        <p className="mb-6 text-center text-sm text-cocoa-500">Editors &amp; admins only</p>

        {!supabase && (
          <p className="mb-4 rounded-xl bg-deal-amber/15 p-3 text-xs text-[#B7791F]">
            Demo mode — Supabase isn&apos;t configured, so sign-in is skipped. Press continue.
          </p>
        )}

        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-bold text-cocoa-500">Username or email</span>
          <span className="relative block">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cocoa-300" />
            <input type="text" required={!!supabase && !DEV_ADMIN_BYPASS} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username"
              autoCapitalize="none" spellCheck={false} placeholder="admin"
              className="h-11 w-full rounded-xl bg-cream-200 pl-9 pr-3 text-sm outline-none ring-deal-orange/60 focus:ring-2" />
          </span>
        </label>
        <label className="mb-4 block">
          <span className="mb-1 block text-xs font-bold text-cocoa-500">Password</span>
          <span className="relative block">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cocoa-300" />
            <input type="password" required={!!supabase && !DEV_ADMIN_BYPASS} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
              className="h-11 w-full rounded-xl bg-cream-200 pl-9 pr-3 text-sm outline-none ring-deal-orange/60 focus:ring-2" />
          </span>
        </label>
        {DEV_ADMIN_BYPASS && (
          <p className="mb-3 rounded-xl bg-deal-amber/15 p-3 text-xs text-[#B7791F]">
            Localhost: press Sign in with the fields empty to open the panel (read-only). The live site always needs an editor account.
          </p>
        )}
        {error && <p className="mb-3 text-sm text-deal-red">{error}</p>}
        <button disabled={busy} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-deal-red font-extrabold text-white shadow-badge disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {supabase ? "Sign in" : "Continue"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
