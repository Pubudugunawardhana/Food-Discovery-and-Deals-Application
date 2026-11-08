"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { AuthButton, AuthField, AuthMessage, AuthShell, StrengthMeter } from "@/components/auth/AuthShell";

const MIN_PASSWORD = 8;

/**
 * Landing page for the "reset password" email link. The Supabase browser client
 * swaps the link's code for a short recovery session on load; we then let the
 * visitor choose a new password. The link only works in the browser that asked for it.
 */
export default function ResetPasswordPage() {
  const router = useRouter();
  const { lang } = useApp();
  const si = lang === "si";
  const supabase = getBrowserSupabase();
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return setState("invalid");
    let settled = false;
    const ready = () => {
      settled = true;
      setState((s) => (s === "checking" ? "ready" : s));
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && event === "SIGNED_IN")) ready();
    });
    void supabase.auth.getSession().then(({ data }) => data.session && ready());
    // The code exchange happens on load; if no session shows up, the link is old or opened elsewhere.
    const timer = setTimeout(() => !settled && setState((s) => (s === "checking" ? "invalid" : s)), 4000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, [supabase]);

  const mismatch = confirm.length > 0 && confirm !== password;
  const canSubmit = password.length >= MIN_PASSWORD && password === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !canSubmit) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    setState("done");
    setTimeout(() => router.replace("/profile"), 1500);
  };

  return (
    <AuthShell
      title={si ? "අලුත් මුරපදයක්" : "Set a new password"}
      subtitle={si ? "මතක තියාගන්න පුළුවන්, ශක්තිමත් මුරපදයක් තෝරන්න." : "Choose a strong password you'll remember."}
    >
      {state === "checking" && (
        <div className="flex h-24 items-center justify-center">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-cocoa/20 border-t-deal-red" />
        </div>
      )}

      {state === "invalid" && (
        <div className="space-y-4">
          <AuthMessage kind="error">
            {si
              ? "මේ link එක පරණයි, නැත්නම් වෙන browser එකක ඇරලා. අලුත් link එකක් ඉල්ලන්න."
              : "This link has expired or was opened in a different browser. Please ask for a new one."}
          </AuthMessage>
          <Link href="/login?mode=forgot" className="flex h-12 items-center justify-center rounded-2xl bg-deal-red font-extrabold text-white shadow-badge">
            {si ? "අලුත් link එකක් ඉල්ලන්න" : "Send a new link"}
          </Link>
        </div>
      )}

      {state === "done" && <AuthMessage kind="ok">{si ? "✓ මුරපදය වෙනස් කළා. ඔබව profile එකට ගෙනියනවා…" : "✓ Password changed. Taking you to your profile…"}</AuthMessage>}

      {state === "ready" && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <AuthField
            icon={<Lock />}
            label={si ? "අලුත් මුරපදය" : "New password"}
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder={si ? `අවම අකුරු ${MIN_PASSWORD}` : `At least ${MIN_PASSWORD} characters`}
            invalid={password.length > 0 && password.length < MIN_PASSWORD}
            hint={<StrengthMeter password={password} si={si} />}
            autoFocus
          />
          <AuthField
            icon={<Lock />}
            label={si ? "මුරපදය නැවත" : "Confirm new password"}
            type="password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            invalid={mismatch}
            hint={
              mismatch ? (
                <span className="font-bold text-deal-red">{si ? "මුරපද දෙක සමාන නැහැ." : "Passwords don't match."}</span>
              ) : confirm && confirm === password ? (
                <span className="font-bold text-deal-green">✓ {si ? "මුරපද සමානයි" : "Passwords match"}</span>
              ) : undefined
            }
          />
          {error && <AuthMessage kind="error">{error}</AuthMessage>}
          <AuthButton busy={busy} disabled={!canSubmit}>
            {si ? "මුරපදය save කරන්න" : "Save new password"}
          </AuthButton>
        </form>
      )}
    </AuthShell>
  );
}
