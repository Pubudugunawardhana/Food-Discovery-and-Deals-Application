"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/format";

export function SaveButton({ offerId, className, label = false }: { offerId: string; className?: string; label?: boolean }) {
  const { saved, toggleSave, lang, needsLogin } = useApp();
  const router = useRouter();
  const on = saved.has(offerId);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        // Saved deals live in the visitor's account: log in first, then come back here.
        if (needsLogin) return router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        toggleSave(offerId);
      }}
      aria-pressed={on}
      aria-label={on ? "Remove from saved" : "Save deal"}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-full transition",
        label ? "h-11 px-4 text-sm font-bold ring-1" : "h-9 w-9 bg-surface/95 shadow-md backdrop-blur hover:scale-105",
        label && (on ? "bg-deal-red/10 text-deal-red ring-deal-red/30" : "bg-surface text-cocoa ring-cocoa/15 hover:ring-cocoa/30"),
        className,
      )}
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
        <Heart className={cn("h-[18px] w-[18px]", on ? "fill-deal-red text-deal-red" : "text-cocoa")} strokeWidth={2.4} />
      </motion.span>
      {label && (on ? (lang === "si" ? "සුරැකිණි" : "Saved") : lang === "si" ? "සුරකින්න" : "Save")}
    </motion.button>
  );
}
