"use client";

import { useState } from "react";
import { BadgeCheck, Eye, EyeOff, Heart, Wallet } from "lucide-react";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";
import { Mascot } from "../Mascot";

/**
 * Two-panel auth layout: a bold brand panel (desktop) next to the form card.
 * On phones the brand panel collapses into a small gradient header.
 */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { lang } = useApp();
  const si = lang === "si";
  const perks = [
    { icon: <Wallet className="h-4 w-4" />, text: si ? "ඔබේ කාඩ්පත් වලට ගැලපෙන දීමනා" : "See offers that work with your cards" },
    { icon: <Heart className="h-4 w-4" />, text: si ? "සුරැකි දීමනා ඕනෑම device එකක" : "Saved deals on every device" },
    { icon: <BadgeCheck className="h-4 w-4" />, text: si ? "නොමිලේ — කාඩ්පත් විස්තර අවශ්‍ය නැහැ" : "Free — we never ask for card numbers" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid overflow-hidden rounded-[2rem] bg-surface shadow-card ring-1 ring-cocoa/5 md:grid-cols-[1fr_1.1fr]">
        {/* Brand panel */}
        <aside className="relative overflow-hidden bg-gradient-to-br from-deal-red via-[#F0442A] to-deal-orange p-6 text-white md:p-10">
          <div className="bg-dots absolute inset-0" />
          <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-deal-amber/40 blur-3xl" />
          <div className="relative flex items-center gap-4 md:block">
            <Mascot className="w-16 shrink-0 drop-shadow-xl md:w-28" />
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-white/80 md:mt-6">Offer Giraffe</p>
              <h2 className="font-display text-2xl leading-tight md:mt-2 md:text-4xl">
                {si ? "හැම ආහාර දීමනාවක්ම, එක තැනක." : "Every food deal. One place."}
              </h2>
            </div>
          </div>
          <ul className="relative mt-8 hidden space-y-3 md:block">
            {perks.map((p) => (
              <li key={p.text} className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 text-sm font-semibold backdrop-blur">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white text-deal-red">{p.icon}</span>
                {p.text}
              </li>
            ))}
          </ul>
        </aside>

        {/* Form */}
        <section className="p-6 sm:p-10">
          <h1 className="font-display text-3xl tracking-tight text-cocoa">{title}</h1>
          <p className="mt-1.5 text-sm text-cocoa-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </section>
      </div>
    </div>
  );
}

/** Text input with a leading icon; password inputs get a show / hide eye. */
export function AuthField({
  icon,
  label,
  value,
  onChange,
  type = "text",
  hint,
  invalid,
  ...rest
}: {
  icon: React.ReactElement;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: React.ReactNode;
  invalid?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-cocoa-700">{label}</span>
      <span className="relative block [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-1/2 [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:-translate-y-1/2 [&>svg]:text-cocoa-300">
        {icon}
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          className={cn(
            "h-12 w-full rounded-2xl bg-cream-100 pl-11 text-[15px] text-cocoa outline-none ring-1 transition placeholder:text-cocoa-300 focus:bg-surface focus:ring-2",
            isPassword ? "pr-12" : "pr-4",
            invalid ? "ring-deal-red/60 focus:ring-deal-red" : "ring-cocoa/10 focus:ring-deal-orange",
          )}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-cocoa-300 transition hover:bg-cream-200 hover:text-cocoa"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </span>
      {hint && <span className="mt-1.5 block text-xs">{hint}</span>}
    </label>
  );
}

/** 0–4 score: length 8+, 12+, mixed case, digit, symbol. */
export function passwordScore(p: string) {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}

export function StrengthMeter({ password, si }: { password: string; si: boolean }) {
  const score = passwordScore(password);
  if (!password) return null;
  const labels = si ? ["දුර්වලයි", "දුර්වලයි", "සාමාන්‍යයි", "හොඳයි", "ශක්තිමත්"] : ["Too weak", "Weak", "Okay", "Good", "Strong"];
  const colors = ["bg-deal-red", "bg-deal-red", "bg-deal-amber", "bg-deal-green", "bg-deal-green"];
  return (
    <span className="flex items-center gap-2">
      <span className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition", i < score ? colors[score] : "bg-cocoa/10")} />
        ))}
      </span>
      <span className="w-16 text-right font-bold text-cocoa-500">{labels[score]}</span>
    </span>
  );
}

export function AuthMessage({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "rounded-2xl p-3.5 text-sm font-semibold",
        kind === "error" ? "bg-deal-red/10 text-deal-red" : "bg-deal-green/10 text-deal-green",
      )}
    >
      {children}
    </p>
  );
}

export function AuthButton({ busy, disabled, children }: { busy?: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      disabled={busy || disabled}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-deal-red text-[15px] font-extrabold text-white shadow-badge transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50"
    >
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {children}
    </button>
  );
}
