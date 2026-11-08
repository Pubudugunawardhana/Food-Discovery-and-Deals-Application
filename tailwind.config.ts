import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Admin (dark) surfaces
        ink: { DEFAULT: "#0B0B0F", 900: "#0B0B0F", 800: "#121218", 700: "#1A1A22", 600: "#24242E", 500: "#34343F" },
        // Public site
        cream: { DEFAULT: "#FFF8F0", 100: "#FFF8F0", 200: "#FFEFDC", 300: "#FFE2C2" },
        cocoa: { DEFAULT: "#24140A", 700: "#3D2615", 500: "#7A5B44", 300: "#B59A85" },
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
      },
      animation: { marquee: "marquee 40s linear infinite" },
    },
  },
  plugins: [],
};

export default config;
