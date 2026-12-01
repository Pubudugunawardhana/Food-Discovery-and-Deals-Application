"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/lib/store";

const KEY = "og.appBannerClosed";

/** Android phones only: a slim "Get the app" bar under the header, until closed. */
export function AppBanner() {
  const { lang } = useApp();
  const path = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let closed = false;
    try {
      closed = localStorage.getItem(KEY) === "1";
    } catch {
      /* storage blocked: just show it */
    }
    // Decided after mount: the server can't know the device.
    setShow(!closed && /Android/i.test(navigator.userAgent));
  }, []);

  if (!show || path === "/app") return null;

  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* fine: it just shows again next visit */
    }
  };

  return (
    <div className="border-b border-cocoa/10 bg-cream-200">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
        <span className="text-xl" aria-hidden>
          📱
        </span>
        <p className="min-w-0 flex-1 text-sm font-bold leading-tight text-cocoa">
          {lang === "si" ? "Offer Giraffe app එක ගන්න" : "Get the Offer Giraffe app"}
          <span className="block text-xs font-semibold text-cocoa-500">{lang === "si" ? "Android සඳහා නොමිලේ" : "Free for Android"}</span>
        </p>
        <Link href="/app" className="shrink-0 rounded-full bg-deal-red px-4 py-1.5 text-sm font-extrabold text-white shadow-badge">
          {lang === "si" ? "ගන්න" : "Get"}
        </Link>
        <button onClick={close} aria-label={lang === "si" ? "වසන්න" : "Close"} className="shrink-0 rounded-full p-1.5 text-cocoa-500 hover:bg-cream-300">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
