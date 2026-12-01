"use client";

import Image from "next/image";
import Link from "next/link";
import { Apple, Bell, CreditCard, Download, Globe, Heart, ShieldCheck, ShoppingCart, UtensilsCrossed } from "lucide-react";
import type { AppRelease } from "@/lib/app";
import { useApp } from "@/lib/store";
import { Mascot } from "../Mascot";

const SHOTS = [
  { src: "/app/home.png", en: "Home", si: "මුල් පිටුව" },
  { src: "/app/stores.png", en: "Supermarkets", si: "සුපර්මාර්කට්" },
  { src: "/app/brand.png", en: "Store page", si: "වෙළඳසැල" },
  { src: "/app/banks.png", en: "Bank offers", si: "බැංකු දීමනා" },
  { src: "/app/deal.png", en: "Deal", si: "දීමනාව" },
];

export function AppView({ release, apkUrl, qrSvg }: { release: AppRelease; apkUrl: string; qrSvg: string }) {
  const { lang } = useApp();
  const si = lang === "si";
  const s = (en: string, sin: string) => (si ? sin : en);
  const meta = [`v${release.version}`, release.sizeMB ? `${release.sizeMB} MB` : null, "Android 7.0+"].filter(Boolean).join(" · ");

  const steps = [
    { en: "Tap Download APK on your Android phone.", si: "ඔබේ Android දුරකථනයේ APK බාගන්න ඔබන්න." },
    {
      en: "Open the file. If Android asks, allow “Install unknown apps” for your browser.",
      si: "ගොනුව විවෘත කරන්න. Android ඇසුවොත්, browser එකට “Install unknown apps” ඉඩ දෙන්න.",
    },
    { en: "Tap Install, then open Offer Giraffe 🦒", si: "Install ඔබා, Offer Giraffe 🦒 විවෘත කරන්න" },
  ];
  const features = [
    { icon: UtensilsCrossed, en: "Restaurants", si: "අවන්හල්", den: "KFC, Pizza Hut and Domino's deals, newest first.", dsi: "KFC, Pizza Hut සහ Domino's දීමනා, අලුත්ම ඒවා මුලින්." },
    {
      icon: ShoppingCart,
      en: "Supermarkets",
      si: "සුපර්මාර්කට්",
      den: "Keells, Cargills, Sathosa and Glomark, biggest discounts first, by aisle.",
      dsi: "Keells, Cargills, Sathosa සහ Glomark, ලොකුම වට්ටම් මුලින්, කාණ්ඩ අනුව.",
    },
    {
      icon: CreditCard,
      en: "Bank offers",
      si: "බැංකු දීමනා",
      den: "Filter by bank, credit or debit, or only the cards you own.",
      dsi: "බැංකුව, ණය හෝ හර කාඩ්, හෝ ඔබ සතු කාඩ් අනුව පෙරන්න.",
    },
    { icon: Heart, en: "Saved deals", si: "සුරැකි දීමනා", den: "The same free account as this website.", dsi: "මෙම වෙබ් අඩවියේම නොමිලේ ගිණුම." },
    { icon: Bell, en: "Card offer alerts", si: "කාඩ් දීමනා දැනුම්දීම්", den: "Coming in the next update.", dsi: "ඊළඟ යාවත්කාලීනයේ." },
    { icon: Globe, en: "English & සිංහල", si: "English සහ සිංහල", den: "Plus dark mode that follows your phone.", dsi: "දුරකථනයට ගැළපෙන dark mode එකද." },
  ];

  return (
    <div className={si ? "font-sinhala" : undefined}>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-deal-red via-[#EE3D24] to-deal-orange text-white">
        <div className="bg-dots absolute inset-0" />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-deal-amber/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:py-20">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-black/15 px-3 py-1.5 text-xs font-bold">
              <ShieldCheck className="h-4 w-4" /> {s("Free · No ads · Official app", "නොමිලේ · දැන්වීම් නැත · නිල app එක")}
            </div>
            <h1 className="font-display text-[clamp(2.3rem,6vw,4.2rem)] leading-[0.95] tracking-tight">
              {si ? <span className="font-bold leading-tight">Offer Giraffe Android app එක</span> : (
                <>
                  Offer Giraffe
                  <br />
                  <span className="text-deal-amber">for Android</span>
                </>
              )}
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/90 sm:text-lg">
              {s(
                "Every food, supermarket and bank card deal in Sri Lanka, in your pocket. Updated every hour.",
                "ලංකාවේ හැම කෑම, සුපර්මාර්කට් සහ බැංකු කාඩ් දීමනාවක්ම ඔබේ අතේ. පැයෙන් පැයට යාවත්කාලීන වේ.",
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={apkUrl}
                download
                className="flex items-center gap-3 rounded-2xl bg-night px-6 py-4 text-white shadow-2xl transition hover:-translate-y-0.5 hover:bg-black"
              >
                <Download className="h-6 w-6" />
                <span className="text-left leading-tight">
                  <span className="block text-lg font-extrabold">{s("Download APK", "APK බාගන්න")}</span>
                  <span className="block text-xs font-semibold text-white/70">{meta}</span>
                </span>
              </a>
              <a href="#install" className="text-sm font-bold text-white/90 underline-offset-4 hover:underline">
                {s("How to install ↓", "Install කරන හැටි ↓")}
              </a>
            </div>
          </div>

          {/* Desktop: scan with the phone */}
          <div className="relative mx-auto hidden w-full max-w-sm lg:block">
            <Mascot className="absolute -left-12 -top-14 z-10 w-28 -rotate-12 drop-shadow-xl" />
            <div className="rounded-[28px] bg-surface p-6 text-center text-cocoa shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] ring-4 ring-white/30">
              <div className="mx-auto w-56 rounded-2xl bg-white p-2 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <p className="mt-4 font-extrabold">{s("Scan with your Android phone", "Android දුරකථනයෙන් scan කරන්න")}</p>
              <p className="mt-1 text-sm text-cocoa-500">{s("The download starts on your phone.", "බාගැනීම දුරකථනයේ ආරම්භ වේ.")}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Install steps */}
        <section id="install" className="scroll-mt-24 pt-14">
          <h2 className="font-display text-3xl tracking-tight text-cocoa">{s("Install in 3 steps", "පියවර 3කින් install කරන්න")}</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {steps.map((st, n) => (
              <li key={n} className="flex gap-4 rounded-2xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-deal-red font-display text-lg text-white shadow-badge">{n + 1}</span>
                <p className="font-semibold leading-snug text-cocoa">{s(st.en, st.si)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-cocoa-500">
            {s(
              "Updates install the same way: download the newest APK and install it over the old one. Your account and saved deals stay.",
              "යාවත්කාලීන කිරීමත් එලෙසමයි: අලුත්ම APK එක බාගෙන පරණ එක උඩින් install කරන්න. ඔබේ ගිණුම සහ සුරැකි දීමනා එලෙසම පවතී.",
            )}
          </p>
        </section>

        {/* Screenshots */}
        <section className="pt-14">
          <h2 className="font-display text-3xl tracking-tight text-cocoa">{s("A look inside", "ඇතුළත බලන්න")}</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {SHOTS.map((shot) => (
              <figure key={shot.src} className="overflow-hidden rounded-[22px] bg-surface shadow-card ring-1 ring-cocoa/10">
                <Image src={shot.src} alt={shot.en} width={390} height={660} className="h-auto w-full" />
                <figcaption className="py-2 text-center text-xs font-bold text-cocoa-500">{s(shot.en, shot.si)}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="pt-14">
          <h2 className="font-display text-3xl tracking-tight text-cocoa">{s("What's in the app", "App එකේ ඇති දේ")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.en} className="flex gap-4 rounded-2xl bg-surface p-5 shadow-card ring-1 ring-cocoa/5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cream-200 text-deal-red">
                  <f.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-extrabold text-cocoa">{s(f.en, f.si)}</h3>
                  <p className="mt-0.5 text-sm text-cocoa-500">{s(f.den, f.dsi)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* iPhone */}
        <section className="pt-14">
          <div className="flex flex-col gap-4 rounded-3xl bg-cocoa p-6 text-cream sm:flex-row sm:items-center sm:p-8">
            <Apple className="h-10 w-10 shrink-0" />
            <div className="flex-1">
              <h2 className="text-xl font-extrabold">{s("Using an iPhone?", "iPhone එකක්ද?")}</h2>
              <p className="mt-1 text-sm text-cream/80">
                {s(
                  "The iPhone app is coming later. For now, open this website in Safari and tap Share → Add to Home Screen.",
                  "iPhone app එක පසුව ලැබේ. දැනට මෙම වෙබ් අඩවිය Safari එකේ විවෘත කර Share → Add to Home Screen ඔබන්න.",
                )}
              </p>
            </div>
            <Link href="/" className="shrink-0 rounded-full bg-cream px-5 py-2.5 text-center text-sm font-extrabold text-cocoa transition hover:bg-white">
              {s("Browse deals", "දීමනා බලන්න")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
