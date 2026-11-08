import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B0B0F", 900: "#0B0B0F", 800: "#121218", 700: "#1A1A22", 600: "#24242E", 500: "#34343F" },
        deal: { red: "#E3262F", orange: "#FF7A1A", amber: "#FFB21A", cream: "#FFF4E6" },
        giraffe: { DEFAULT: "#F5A623", dark: "#8A4B12", spot: "#B5651D" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-sinhala)", "system-ui", "sans-serif"],
        sinhala: ["var(--font-sinhala)", "var(--font-inter)", "sans-serif"],
        display: ["var(--font-display)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        badge: "0 4px 14px -2px rgba(227, 38, 47, 0.55)",
      },
      keyframes: {
        pop: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.35)" }, "100%": { transform: "scale(1)" } },
      },
      animation: { pop: "pop 320ms ease-out" },
    },
  },
  plugins: [],
};

export default config;
