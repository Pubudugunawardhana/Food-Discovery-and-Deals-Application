"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, Mail, User } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { isEditorRole, safeNext, toEmail } from "@/lib/authHelpers";
import { DEV_ADMIN_BYPASS } from "@/lib/devAdmin";
import { AuthButton, AuthField, AuthMessage, AuthShell, StrengthMeter } from "@/components/auth/AuthShell";

type Mode = "signin" | "signup" | "forgot";
const MIN_PASSWORD = 8;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang } = useApp();
  const si = lang === "si";
  const supabase = getBrowserSupabase();
  const initial = params.get("mode");
  const [mode, setMode] = useState<Mode>(initial === "signup" || initial === "forgot" ? initial : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const next = safeNext(params.get("next"));
  // Coming from /admin: same form, but for editors and admins.
  const forAdmin = next.startsWith("/admin");
  const forbiddenMsg = si
    ? "මේ account එක editor හෝ admin එකක් නෙවෙයි. Admin කෙනෙක්ගෙන් editor role එක ඉල්ලන්න."
    : "This account isn't an editor or admin. Ask an admin to give it the editor role.";
  useEffect(() => {
    if (params.get("reason") === "forbidden") setError(forbiddenMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const go = (m: Mode) => {
    setMode(m);
    setError(null);
    setNotice(null);
    setPassword("");
    setConfirm("");
  };

  const mismatch = mode === "signup" && confirm.length > 0 && confirm !== password;
  const tooShort = mode === "signup" && password.length > 0 && password.length < MIN_PASSWORD;
  const canSubmit =
    mode === "forgot" ? !!email : mode === "signin" ? !!email && !!password : !!email && password.length >= MIN_PASSWORD && password === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !canSubmit) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const origin = window.location.origin;

    if (mode === "signin") {
      const { data, error } = await supabase.auth.signInWithPassword({ email: toEmail(email), password });
      if (error) {
        setBusy(false);
        return setError(/invalid/i.test(error.message) ? (si ? "Email හෝ මුරපදය වැරදියි." : "Wrong email or password.") : error.message);
      }
      if (forAdmin) {
        // Check the role here so a normal account gets a clear message instead of bouncing back.
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
        if (!isEditorRole(profile?.role)) {
          setBusy(false);
          return setError(forbiddenMsg);
        }
        // Full page load so the /admin middleware sees the new session cookie.
        return window.location.assign(next);
      }
      setBusy(false);
      return router.replace(next);
    }

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
      setBusy(false);
      if (error) return setError(error.message);
      return setNotice(
        si
          ? "Email එකක් එව්වා. ඒකේ link එක click කරලා අලුත් මුරපදයක් දාන්න."
          : "If that email has an account, we've sent a link to reset your password.",
      );
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() || undefined }, emailRedirectTo: `${origin}/` },
    });
    setBusy(false);
    if (error) return setError(error.message);
    // With email confirmation on, there is no session until the link is clicked.
    if (!data.session)
      return setNotice(
        si ? "ඔබේ email එකට ආපු link එක click කරලා account එක තහවුරු කරන්න." : "Almost done! Check your email and click the link to confirm your account.",
      );
    router.replace(next);
  };

  const copy = {
    signin: forAdmin
      ? { title: si ? "Admin ලොග් වීම" : "Admin sign in", sub: si ? "Editors සහ admins සඳහා. Username (උදා: admin) හෝ email එක දාන්න." : "For editors and admins. Use your username (e.g. admin) or email." }
      : { title: si ? "ආයුබෝවන්! 👋" : "Welcome back 👋", sub: si ? "ඔබේ account එකට ලොග් වන්න." : "Log in to see offers for your cards." },
    signup: { title: si ? "Account එකක් හදන්න" : "Create your account", sub: si ? "විනාඩියක් ඇතුළත, නොමිලේ." : "Takes a minute. Always free." },
    forgot: {
      title: si ? "මුරපදය අමතකද?" : "Forgot password?",
      sub: si ? "ඔබේ email එක දාන්න, අලුත් මුරපදයක් දාන්න link එකක් එවන්නම්." : "Enter your email and we'll send you a link to set a new one.",
    },
  }[mode];

  if (!supabase) {
    return (
      <AuthShell title={copy.title} subtitle={copy.sub}>
        <AuthMessage kind="ok">
          {si ? "Accounts තවම සක්‍රිය කර නැහැ. ඔබේ කාඩ්පත් මේ device එකේ save කරන්න පුළුවන්." : "Accounts aren't switched on yet. You can still save your cards on this device."}
        </AuthMessage>
        <Link href="/my-cards" className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-deal-red font-extrabold text-white shadow-badge">
          {si ? "මගේ කාඩ්පත් වෙත" : "Go to My cards"}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={copy.title} subtitle={copy.sub}>
      {mode !== "forgot" && !forAdmin && (
        <div role="tablist" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-cream-200 p-1">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => go(m)}
              className={cn(
                "rounded-xl py-2.5 text-sm font-extrabold transition",
                mode === m ? "bg-surface text-cocoa shadow-sm" : "text-cocoa-500 hover:text-cocoa",
              )}
            >
              {m === "signin" ? (si ? "ලොග් වන්න" : "Log in") : si ? "Account එකක් හදන්න" : "Create account"}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        {mode === "signup" && (
          <AuthField icon={<User />} label={si ? "නම" : "Your name"} value={name} onChange={setName} autoComplete="name" placeholder="Kasun Perera" />
        )}
        <AuthField
          icon={<Mail />}
          label={mode === "signin" ? (si ? "Email හෝ username" : "Email or username") : "Email"}
          type={mode === "signin" ? "text" : "email"}
          value={email}
          onChange={setEmail}
          autoComplete={mode === "signin" ? "username" : "email"}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={forAdmin ? "admin" : "you@example.com"}
          required
        />

        {mode !== "forgot" && (
          <div>
            <AuthField
              icon={<Lock />}
              label={si ? "මුරපදය" : "Password"}
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder={mode === "signup" ? (si ? `අවම අකුරු ${MIN_PASSWORD}` : `At least ${MIN_PASSWORD} characters`) : "••••••••"}
              invalid={tooShort}
              required
              hint={mode === "signup" ? <StrengthMeter password={password} si={si} /> : undefined}
            />
            {mode === "signin" && (
              <button
                type="button"
                onClick={() => go("forgot")}
                className="mt-2 block w-full text-right text-xs font-bold text-deal-red hover:underline"
              >
                {si ? "මුරපදය අමතකද?" : "Forgot password?"}
              </button>
            )}
          </div>
        )}

        {mode === "signup" && (
          <AuthField
            icon={<Lock />}
            label={si ? "මුරපදය නැවත" : "Confirm password"}
            type="password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            placeholder={si ? "ආයේ type කරන්න" : "Type it again"}
            invalid={mismatch}
            required
            hint={
              mismatch ? (
                <span className="font-bold text-deal-red">{si ? "මුරපද දෙක සමාන නැහැ." : "Passwords don't match."}</span>
              ) : confirm && confirm === password ? (
                <span className="font-bold text-deal-green">✓ {si ? "මුරපද සමානයි" : "Passwords match"}</span>
              ) : undefined
            }
          />
        )}

        {forAdmin && DEV_ADMIN_BYPASS && (
          <Link href="/admin" className="block rounded-xl bg-deal-amber/15 p-3 text-xs font-bold text-[#B7791F] hover:underline">
            Localhost only: open the admin panel without signing in (read-only) →
          </Link>
        )}
        {error && <AuthMessage kind="error">{error}</AuthMessage>}
        {notice && <AuthMessage kind="ok">{notice}</AuthMessage>}

        <AuthButton busy={busy} disabled={!canSubmit}>
          {mode === "signin" ? (si ? "ලොග් වන්න" : "Log in") : mode === "signup" ? (si ? "Account එක හදන්න" : "Create account") : si ? "Reset link එක එවන්න" : "Send reset link"}
        </AuthButton>

        {mode === "forgot" && (
          <button type="button" onClick={() => go("signin")} className="mx-auto flex items-center gap-1.5 text-sm font-bold text-cocoa-500 hover:text-cocoa">
            <ArrowLeft className="h-4 w-4" /> {si ? "ලොග් වීමට ආපසු" : "Back to log in"}
          </button>
        )}
      </form>

      {mode !== "forgot" && !forAdmin && (
        <p className="mt-6 text-center text-sm text-cocoa-500">
          {mode === "signin" ? (si ? "Account එකක් නැද්ද? " : "New here? ") : si ? "දැනටමත් account එකක් තියෙනවද? " : "Already have an account? "}
          <button type="button" onClick={() => go(mode === "signin" ? "signup" : "signin")} className="font-extrabold text-deal-red hover:underline">
            {mode === "signin" ? (si ? "හදන්න" : "Create an account") : si ? "ලොග් වන්න" : "Log in"}
          </button>
        </p>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
