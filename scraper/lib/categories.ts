import type { ItemCategory } from "../../src/lib/categories";

/**
 * Supermarket items → shopper-facing aisles. Both stores send their own category
 * codes; those decide first, and the item name settles mixed or unknown codes.
 */

/** Names that override a code (a baby lotion filed under toiletries, etc.). */
function byName(name: string): ItemCategory | null {
  const n = name.toLowerCase();
  if (/\b(baby|babies|infant|pampers|nappy|nappies)\b/.test(n) && !/adult|baby ?corn|baby ?potato/.test(n)) return "baby";
  return null;
}

/** Last resort when a code is new to us. */
function guess(name: string): ItemCategory {
  const n = name.toLowerCase();
  if (/\b(tea|coffee|juice|soda|drink|cola|lemonade|water|nectar|milo|horlicks)\b/.test(n)) return "drinks";
  if (/\b(milk|yoghurt|yogurt|curd|cheese|butter|ghee|ice ?cream)\b/.test(n)) return "dairy";
  if (/\b(biscuit|cookie|cracker|wafer|chocolate|chips|snack|peanut|mixture|toffee|candy|jelly)\b/.test(n)) return "snacks";
  if (/\b(chicken|fish|prawn|sausage|meatball|mutton|beef|pork|nugget|ham)\b/.test(n)) return "meat";
  if (/\b(bread|bun|roti|paratha|cake|roll)\b/.test(n)) return "bakery";
  if (/\b(shampoo|soap|toothpaste|toothbrush|lotion|cream|deodorant|razor|face wash|napkin|balm|capsule)\b/.test(n)) return "personal";
  if (/\b(detergent|dish ?wash|cleaner|tissue|towel|garbage|freshener|freshner|mosquito|bleach|wipes|pine oil|toilet|softener|softner|clorex|disinfectant|polish)\b/.test(n)) return "household";
  if (/\b(rice|flour|dhal|dal|sugar|salt|oil|noodle|pasta|sauce|spice|powder|curry|chilli|pepper|soya)\b/.test(n)) return "groceries";
  return "other";
}

/** Keells: department (B, C, D, G, H, M…) and sub-department (B0G, H2A…). */
export function keellsCategory(dept: string | null | undefined, sub: string | null | undefined, name: string): ItemCategory {
  const named = byName(name);
  if (named) return named;
  const d = (dept ?? "").toUpperCase();
  const s = (sub ?? "").toUpperCase();
  switch (d) {
    case "B": // beverages, incl. UHT / powdered milk
      return s === "B0G" ? "dairy" : "drinks";
    case "C": // chilled
      return ["C0K", "CDE"].includes(s) ? "bakery" : "dairy";
    case "D": // frozen
      if (s === "D0Q") return "dairy"; // ice cream
      if (["D0Z", "D0T"].includes(s)) return "bakery"; // roti, paratha, cookie dough
      return "meat";
    case "G": // grocery
      return ["G12", "G1N", "GBS", "GSN"].includes(s) ? "snacks" : "groceries";
    case "H": // non-food
      if (["H23", "H26"].includes(s)) return "baby";
      if (["H2A", "H2B", "H2C", "H2D", "H2E", "H2F", "H2H", "H2I"].includes(s)) return "personal";
      if (s === "H51") return "other"; // stationery
      return "household";
    case "M": // meat & fish counter
    case "S":
      return "meat";
    case "F": // fruit & veg
    case "V":
      return "fresh";
    case "K": // bakery
      return "bakery";
    default:
      return guess(name);
  }
}

const CARGILLS: Record<string, ItemCategory> = {
  BK: "bakery",
  BP: "baby",
  BV: "drinks",
  TC: "drinks",
  CE: "groceries",
  DI: "groceries",
  FC: "groceries",
  SS: "groceries",
  RC: "groceries",
  DY: "dairy",
  FF: "meat",
  MT: "meat",
  FS: "meat",
  SF: "meat",
  FV: "fresh",
  VG: "fresh",
  FR: "fresh",
  SC: "snacks",
  CF: "snacks",
  HB: "personal",
  HH: "household",
  ST: "other",
};

/** Lanka Sathosa sends no category codes: decided from the item name. */
export function sathosaCategory(name: string): ItemCategory {
  return byName(name) ?? guess(name);
}

/** Cargills: two-letter CategoryCode (SC = snacks, HH = household…). */
export function cargillsCategory(code: string | null | undefined, name: string): ItemCategory {
  return byName(name) ?? CARGILLS[(code ?? "").trim().toUpperCase()] ?? guess(name);
}
