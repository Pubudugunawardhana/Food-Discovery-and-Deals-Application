import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Admin (dark) surfaces
        ink: { DEFAULT: "#0B0B0F", 900: "#0B0B0F", 800: "#121218", 700: "#1A1A22", 600: "#24242E", 500: "#34343F" },
        // Public site
        // Theme-aware (light / dark) — values live in globals.css as RGB channels.
        cream: { DEFAULT: "rgb(var(--cream-100) / <alpha-value>)", 100: "rgb(var(--cream-100) / <alpha-value>)", 200: "rgb(var(--cream-200) / <alpha-value>)", 300: "rgb(var(--cream-300) / <alpha-value>)" },
        cocoa: { DEFAULT: "rgb(var(--cocoa) / <alpha-value>)", 700: "rgb(var(--cocoa-700) / <alpha-value>)", 500: "rgb(var(--cocoa-500) / <alpha-value>)", 300: "rgb(var(--cocoa-300) / <alpha-value>)" },
        /** Cards, inputs, sheets: white in light mode, warm dark brown in dark mode. */
        surface: "rgb(var(--surface) / <alpha-value>)",
        /** Always-dark brown (footer, buttons on the red hero) in both themes. */
        night: "#24140A",
        deal: { red: "#E3262F", orange: "#FF7A1A", amber: "#FFB21A", cream: "#FFF4E6", green: "#0F9D58" },
        giraffe: { DEFAULT: "#F5A623", dark: "#8A4B12", spot: "#B5651D" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-sinhala)", "system-ui", "sans-serif"],
        sinhala: ["var(--font-sinhala)", "var(--font-inter)", "sans-serif"],
        display: ["var(--font-display)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        badge: "0 4px 14px -2px rgba(227, 38, 47, 0.45)",
        card: "0 1px 2px rgba(36,20,10,.06), 0 8px 24px -12px rgba(36,20,10,.18)",
        lift: "0 2px 4px rgba(36,20,10,.06), 0 22px 40px -18px rgba(227,38,47,.35)",
      },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
        pop: { from: { opacity: "0", transform: "scale(.95) translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        "slide-in": { from: { opacity: "0", transform: "translateX(24px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { marquee: "marquee 40s linear infinite", fade: "fade 150ms ease-out", pop: "pop 180ms ease-out", "slide-in": "slide-in 200ms ease-out" },
    },
  },
  plugins: [],
};

export default config;
