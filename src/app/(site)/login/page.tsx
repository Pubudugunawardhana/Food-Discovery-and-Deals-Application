"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, User } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { Mascot } from "@/components/Mascot";

type Mode = "signin" | "signup";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang } = useApp();
  const si = lang === "si";
  const supabase = getBrowserSupabase();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/profile";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setError(error.message);
      router.replace(next);
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() || undefined }, emailRedirectTo: `${window.location.origin}/profile` },
    });
    setBusy(false);
    if (error) return setError(error.message);
    // With email confirmation on, there is no session until the link is clicked.
    if (!data.session) return setNotice(si ? "ඔබේ email එකට ආපු link එක click කරලා account එක තහවුරු කරන්න." : "Check your email and click the link to confirm your account.");
    router.replace(next);
  };

  const T = {
    signin: si ? "ලොග් වන්න" : "Log in",
    signup: si ? "Account එකක් හදන්න" : "Create account",
    name: si ? "නම" : "Name",
    email: "Email",
    password: si ? "මුරපදය" : "Password",
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-10">
      <div className="w-full rounded-3xl bg-surface p-6 shadow-card ring-1 ring-cocoa/5 sm:p-8">
        <Mascot className="mx-auto mb-2 w-20" />
        <h1 className="text-center font-display text-2xl tracking-tight text-cocoa">
          {mode === "signin" ? (si ? "ආයුබෝවන්!" : "Welcome back") : si ? "එකතු වෙන්න" : "Join Offer Giraffe"}
        </h1>
        <p className="mt-1 text-center text-sm text-cocoa-500">
          {si ? "ඔබේ කාඩ්පත් සහ සුරැකි දීමනා ඕනෑම device එකක." : "Keep your cards and saved deals on every device."}
        </p>

        {!supabase ? (
          <div className="mt-6 rounded-2xl bg-cream-200 p-4 text-sm text-cocoa-700">
            {si
              ? "Accounts තවම සක්‍රිය කර නැහැ. ඔබේ කාඩ්පත් මේ device එකේ save කරන්න පුළුවන්."
              : "Accounts aren't switched on yet. You can still save your cards on this device."}
            <Link href="/profile" className="mt-3 flex h-11 items-center justify-center rounded-full bg-deal-red font-extrabold text-white shadow-badge">
              {si ? "මගේ කාඩ්පත් වෙත" : "Go to My cards"}
            </Link>
          </div>
        ) : (
          <>
            <div role="tablist" className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-cream-200 p-1">
              {(["signin", "signup"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setError(null);
                    setNotice(null);
                  }}
                  className={cn(
                    "rounded-xl py-2 text-sm font-extrabold transition",
                    mode === m ? "bg-surface text-cocoa shadow-sm" : "text-cocoa-500 hover:text-cocoa",
                  )}
                >
                  {T[m]}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-5 space-y-3">
              {mode === "signup" && <Field icon={<User />} label={T.name} value={name} onChange={setName} autoComplete="name" />}
              <Field icon={<Mail />} label={T.email} type="email" value={email} onChange={setEmail} autoComplete="email" required />
              <Field
                icon={<Lock />}
                label={T.password}
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={6}
              />
              {error && <p className="rounded-xl bg-deal-red/10 p-3 text-sm font-semibold text-deal-red">{error}</p>}
              {notice && <p className="rounded-xl bg-deal-green/10 p-3 text-sm font-semibold text-deal-green">{notice}</p>}
              <button
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-deal-red font-extrabold text-white shadow-badge transition hover:brightness-105 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {T[mode]}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function Field({
  icon,
  label,
  value,
  onChange,
  type = "text",
  ...rest
}: {
  icon: React.ReactElement;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-cocoa-500">{label}</span>
      <span className="relative block [&>svg]:absolute [&>svg]:left-3.5 [&>svg]:top-1/2 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:-translate-y-1/2 [&>svg]:text-cocoa-300">
        {icon}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full rounded-2xl bg-cream-100 pl-10 pr-3 text-sm text-cocoa outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-orange"
          {...rest}
        />
      </span>
    </label>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
