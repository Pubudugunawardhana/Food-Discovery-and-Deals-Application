"use client";

import { Languages } from "lucide-react";
import { useApp } from "@/lib/store";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/format";

const OPTIONS: { id: Lang; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "si", label: "සිං" },
  { id: "both", label: "EN+සිං" },
];

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useApp();
  return (
    <div role="radiogroup" aria-label="Language" className={cn("flex items-center gap-0.5 rounded-full bg-cream-200 p-0.5 text-[11px] font-bold", className)}>
      <Languages className="mx-1 h-3.5 w-3.5 text-cocoa-500" aria-hidden />
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={lang === o.id}
          onClick={() => setLang(o.id)}
          className={cn(
            "rounded-full px-2 py-1 transition",
            lang === o.id ? "bg-white text-cocoa shadow-sm" : "text-cocoa-500 hover:text-cocoa",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
