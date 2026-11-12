import type { Offer } from "./types";

/**
 * Bank card dining offers, grouped by the kind of place. Decided from the merchant
 * name and offer title. The first matching group wins, so cuisine beats location
 * ("Thai Rasa by Pullman" is Asian, "Pullman Colombo" itself is a hotel).
 */
export const DINING_CATEGORIES = [
  { key: "fastfood", emoji: "🍔", en: "Fast food & pizza", si: "ෆාස්ට් ෆුඩ් සහ පීසා" },
  { key: "asian", emoji: "🥢", en: "Chinese, Japanese & Asian", si: "චීන, ජපන් සහ ආසියානු" },
  { key: "indian", emoji: "🍛", en: "Indian & Sri Lankan", si: "ඉන්දියානු සහ ලාංකීය" },
  { key: "seafood", emoji: "🦐", en: "Seafood", si: "මුහුදු ආහාර" },
  { key: "bars", emoji: "🍹", en: "Bars & pubs", si: "බාර් සහ පබ්" },
  { key: "hotels", emoji: "🏨", en: "Hotels & resorts", si: "හෝටල් සහ රිසෝට්" },
  { key: "cafes", emoji: "☕", en: "Cafés, tea & desserts", si: "කැෆේ, තේ සහ අතුරුපස" },
  { key: "restaurants", emoji: "🍽️", en: "Other restaurants", si: "වෙනත් අවන්හල්" },
] as const;

export type DiningCategory = (typeof DINING_CATEGORIES)[number]["key"];

const RULES: [DiningCategory, RegExp][] = [
  ["fastfood", /\b(kfc|burger|popeyes|subway|pizza|domino|harpo|pastamania|mc ?donald'?s|food studio|street burger)/i],
  [
    "asian",
    /\b(chinese|china|lotus|jade|great ?wall|dragon|shanghai|emperor'?s den|red orchids|japanese|sushi|samurai|tenkai|yamato|shikisen|kobe|thai|malay|yazu|asiana|ayu\b|korean|bayu|monsoon)/i,
  ],
  ["indian", /\b(indian|india|adityaa|maharaja|dindigul|thalappakatti|mango tree|darbar|curry|amudham|biryani|kottu|ceylon|thuna paha|sri lankan)/i],
  ["seafood", /\b(seafood|sea food|fish|crab|prawn|marine spice|tilapiya)/i],
  ["bars", /\b(bar|pub|resto-?bar|restobar|sports lounge|allstars|all stars|brewery|tavern)\b/i],
  [
    "hotels",
    /\b(hotel|resort|hilton|cinnamon|shangri|marriott|sheraton|pullman|radisson|ramada|taj|galle face|jetwing|anantara|avani|amari|citrus|best western|elyon|nh collection|itc|ratnadipa|morven|blue water|grand oriental|thimbiriwewa|maradha|waters edge|me colombo|sofia colombo|kingsbury|hyatt|buffet)/i,
  ],
  ["cafes", /\b(caf[eéè]|caff[eè]|coffee|tea avenue|daily brew|tea tang|halpe tea|high tea|barista|bakery|cake|baskin|ice ?cream|delifrance|brewtique|kingsbru|dessert)/i],
];

/**
 * Kind of place for a restaurant deal (KFC, Pizza Hut… → fast food) or a bank card
 * dining offer. Null for supermarket offers and anything that isn't a dining deal.
 */
export function diningCategory(o: Pick<Offer, "merchant_name" | "title_en" | "brand" | "banks">): DiningCategory | null {
  if (o.brand?.category === "supermarket" || (!o.banks.length && !o.brand)) return null;
  const text = `${o.merchant_name ?? o.brand?.name_en ?? ""} ${o.title_en}`;
  return RULES.find(([, re]) => re.test(text))?.[0] ?? "restaurants";
}
