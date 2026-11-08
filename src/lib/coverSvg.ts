import type { CoverTheme } from "./types";
import { parseISODate } from "./format";

const THEMES: Record<CoverTheme, { from: string; via: string; to: string; ink: string; accent: string }> = {
  sunset: { from: "#FF7A1A", via: "#F04E23", to: "#C4161C", ink: "#FFFFFF", accent: "#FFE14D" },
  chilli: { from: "#E3262F", via: "#B3121B", to: "#5E0A0E", ink: "#FFFFFF", accent: "#FFB21A" },
  mango: { from: "#FFD23F", via: "#FFB21A", to: "#FF7A1A", ink: "#3A1A05", accent: "#E3262F" },
  night: { from: "#2A1B4A", via: "#1A1030", to: "#0B0B0F", ink: "#FFFFFF", accent: "#FF7A1A" },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Standalone SVG version of <DateCover/> for uploading to Storage / OG images. */
export function buildCoverSvg({ date, theme, count }: { date: string; theme: CoverTheme; count: number }): string {
  const t = THEMES[theme];
  const d = parseISODate(date);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.from}"/><stop offset=".5" stop-color="${t.via}"/><stop offset="1" stop-color="${t.to}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="800" fill="url(#bg)"/>
  <circle cx="560" cy="60" r="330" fill="#fff" fill-opacity=".12"/>
  <circle cx="520" cy="120" r="210" fill="#fff" fill-opacity=".12"/>
  <rect x="42" y="42" rx="6" width="110" height="44" fill="${theme === "mango" ? "#E3262F" : "#000"}" fill-opacity="${theme === "mango" ? 1 : 0.35}"/>
  <text x="97" y="74" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="26" fill="#fff" letter-spacing="2">${d.monthShort}</text>
  <text x="38" y="300" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="250" fill="${t.ink}" letter-spacing="-10">${String(d.day).padStart(2, "0")}</text>
  <text x="46" y="360" font-family="Arial, sans-serif" font-weight="800" font-size="44" fill="${t.ink}" letter-spacing="2">${esc(d.weekday.en.toUpperCase())}</text>
  <text x="46" y="412" font-family="'Noto Sans Sinhala', 'Iskoola Pota', sans-serif" font-weight="700" font-size="38" fill="${t.ink}" fill-opacity=".9">${esc(d.weekday.si)}</text>
  <g transform="rotate(-4 160 690)">
    <rect x="44" y="640" rx="12" width="250" height="96" fill="${t.accent}"/>
    <text x="70" y="684" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="34" fill="#3A1A05">${count} DEALS</text>
    <text x="70" y="722" font-family="'Noto Sans Sinhala', sans-serif" font-weight="700" font-size="26" fill="#3A1A05">දීමනා ${count}</text>
  </g>
  <g transform="translate(300 420) scale(3.1)">
    <path d="M44 96 L40 140 H80 L76 96 Z" fill="#F5A623"/>
    <rect x="40" y="10" width="7" height="22" rx="3.5" fill="#E8961A"/><rect x="73" y="10" width="7" height="22" rx="3.5" fill="#E8961A"/>
    <circle cx="43.5" cy="10" r="7" fill="#8A4B12"/><circle cx="76.5" cy="10" r="7" fill="#8A4B12"/>
    <ellipse cx="22" cy="44" rx="15" ry="8" transform="rotate(-25 22 44)" fill="#F5A623"/>
    <ellipse cx="98" cy="44" rx="15" ry="8" transform="rotate(25 98 44)" fill="#F5A623"/>
    <ellipse cx="60" cy="56" rx="34" ry="32" fill="#F5A623"/>
    <path d="M36 40 q6 -8 14 -2 q-2 8 -10 8 q-6 0 -4 -6Z" fill="#B5651D"/><circle cx="86" cy="62" r="4" fill="#B5651D"/>
    <ellipse cx="60" cy="80" rx="27" ry="19" fill="#FFE2B8"/>
    <ellipse cx="51" cy="76" rx="3" ry="2.2" fill="#8A4B12"/><ellipse cx="69" cy="76" rx="3" ry="2.2" fill="#8A4B12"/>
    <path d="M48 86 q12 10 24 0" stroke="#8A4B12" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="46" cy="54" r="7" fill="#fff"/><circle cx="47.5" cy="55" r="4" fill="#1A1A22"/>
    <circle cx="74" cy="54" r="7" fill="#fff"/><circle cx="72.5" cy="55" r="4" fill="#1A1A22"/>
    <g transform="rotate(-14 98 108)"><path d="M84 96 h26 a4 4 0 0 1 4 4 v18 a4 4 0 0 1 -4 4 h-26 l-9 -13 Z" fill="#E3262F"/>
    <text x="98" y="114" text-anchor="middle" font-size="11" font-weight="900" fill="#fff" font-family="Arial">%</text></g>
  </g>
</svg>`;
}
