"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useApp } from "@/lib/store";

/** Round "back to top" button that shows up once you've scrolled down a bit. */
export function BackToTop() {
  const { lang } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const label = lang === "si" ? "උඩටම යන්න" : "Back to top";
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.6, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 12 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
          }}
          aria-label={label}
          title={label}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-deal-red text-white shadow-badge transition hover:-translate-y-0.5 hover:brightness-110 sm:right-6 lg:bottom-6"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={2.6} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
