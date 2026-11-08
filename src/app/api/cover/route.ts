import { NextResponse, type NextRequest } from "next/server";
import { buildCoverSvg } from "@/lib/coverSvg";
import type { CoverTheme } from "@/lib/types";

/**
 * Auto-generated date cover thumbnail.
 *   GET /api/cover?date=2026-11-08&theme=sunset&count=5
 * Returns a 600×800 SVG. The admin CMS uploads this to Storage as the collection cover.
 */
export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const date = p.get("date") ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  const theme = (["sunset", "chilli", "mango", "night"].includes(p.get("theme") ?? "") ? p.get("theme") : "sunset") as CoverTheme;
  const count = Math.max(0, Math.min(99, Number(p.get("count") ?? 0) || 0));

  return new NextResponse(buildCoverSvg({ date, theme, count }), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
