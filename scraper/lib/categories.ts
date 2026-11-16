import type { ItemCategory } from "../../src/lib/categories";

/**
 * Supermarket items → shopper-facing aisles. Both stores send their own category
 * codes; those decide first, and the item name settles mixed or unknown codes.
 */

/** Names that override a code (a baby lotion filed under toiletries, etc.). */
function byName(name: string): ItemCategory | null {
  const n = name.toLowerCase();
  if (/\b(baby|babies|infant|pampers|nappy|nappies|diapers?|ezy pant|cuddles)\b/.test(n) && !/adult|baby ?corn|baby ?potato/.test(n)) return "baby";
  return null;
}

/** Last resort when a code is new to us. */
function guess(name: string): ItemCategory {
  const n = name.toLowerCase();
  // Words match singular or plural ("noodle" and "noodles").
  const has = (words: string) => new RegExp(`\\b(${words})s?\\b`).test(n);
  // Names whose words would otherwise point to the wrong aisle ("cream corn", "dishwash bar", "gel pen").
  if (has("pen|pencil|marker|exercise book|cr book|eraser|crayon|stationery")) return "other";
  if (has("cream of tartar|cream of tata|cream corn|goraka|whip|whipping|topping")) return "groceries";
  if (has("dishwash|dishwashing|teepol|vim|air freshener|a/freshener|cream cleanser|fab conditione|fabric")) return "household";
  if (has("tea|tea ?bag|kahata|coffee|juice|soda|drink|cola|pepsi|mirinda|7 ?up|lemonade|crush|fizz|sprite|fanta|coke|water|nectar|cordial|milo|horlicks|viva|bogawan?th?alawa|thalawakelle|barista|cof|kurumba|milkshake|chai|dilmah|bfresh")) return "drinks";
  if (has("milk|milk powder|yoghurt|yogurt|curd|cheese|butter|margarine|astra|ghee|ice ?cream|sustagen|sustaagen|anlene|anchor|deer mark|spread|gelato|condensed|nuga|cone|heavenly")) return "dairy";
  if (has("biscuit|cookie|cracker|wafer|marie|chocolate|choc|chips|snack|peanut|nutt?|mixture|toffee|candy|jelly|jujube|m-?mallow|marshmallow|puff|fingers|savoury|tetos|munchee|maliban|cuttlefish|jam|kisses|crisp|murukku|popcorn|cashew|rock|bites|oats bar|cereal bar|assortment|choco|chocolat|cheesy|fruity ball|panda|rollon|bite|pnut|chc|crm|kunafa")) return "snacks";
  if (has("chicken|fish|prawn|sausage|meatball|mutton|beef|pork|nugget|ham|bacon|meat ?ball|sprat|spratshead|tuna|sardine|mahi mahi|seafood|bairaha")) return "meat";
  if (has("bread|bun|roti|paratha|cake|roll(?! ?on)|tortilla|shawarma")) return "bakery";
  // Body care before household, so "hand wash" / "face wash" aren't counted as cleaning.
  if (has("shampoo|conditioner|soap|toothpaste|toothbrush|lotion|cream|deodorant|razor|face ?wash|hand ?wash|body ?wash|scrub|napkin|balm|capsule|vaporub|vicks|pears|lifebuoy|asamodagam|conditnr|condit|conditioner|cotton bud|cotton pad|pad|perfume|body spray|body mist|deo|deo spray|shower gel|t/paste|tooth ?paste|shaving|cartridge|condom|face pack|foot soak|face crem|gel|f/wsh|whisper|eva|shampo|hair mask|mask|sanitary|serum|cologne|skin")) return "personal";
  if (has("detergent|dish ?wash|dishwashing|washing liquid|wash|wax|cleaner|clean|tissue|towel|garbage|freshener|freshner|mosquito|vaporizer|aerosol|aerasol|joss stick|bleach|wipes|pine oil|toilet|softener|softner|comfort|surf|teepol|clorex|disinfectant|polish|cockroach|vapourizer|refill|harpic|disinfectnt|serviette|servitte|toothpick|incense|sambrani|a/f|laundry|detrgnt|fab|cockroaches|paper cup|paper straw|wooden spoon|straw|cup|spoon")) return "household";
  if (has("rice|flour|dhal|dal|sugar|salt|oil|noodle|pasta|sauce|spice|powder|curry|chilli|chillie|pepper|cumin|cummin|soya|soy|lankasoy|malusoy|samaposha|yahaposha|vinegar|vinigar|semolina|plum|barley|essence|colouring|gelatine|c/flake|flake|paste|cinnamon|seasoning|cube|sambol|corn|olive|ketchup|mayonnaise|mayonniase|bean|mushroom|tamarind|fennel|fenugreek|cowpea|penne|spaghetti|cannelloni|cous cous|passata|pomodoro|tomato|pesto|sugo|topping|soup|honey|porridge|gram|dosa mix|mix|thyme|cocoa|kasa kasa|oats|grain|nutrimix|wattalappan|dessert|seed|mee|biryani|biriyani|kimchi|bibimen|kokomen|gango|basmathi|basmati|linguine|fusilli|fettuccine|lasange|lasagne|capers|capperi|ginger|marinade|mustard|breadcrumb|asparagus|peas|syrup|cocktail|lychee|halves|suger|coconut")) return "groceries";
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

/** Stores that send no category codes (Lanka Sathosa, Glomark): decided from the item name. */
export function nameCategory(name: string): ItemCategory {
  return byName(name) ?? guess(name);
}

/** Cargills: two-letter CategoryCode (SC = snacks, HH = household…). */
export function cargillsCategory(code: string | null | undefined, name: string): ItemCategory {
  return byName(name) ?? CARGILLS[(code ?? "").trim().toUpperCase()] ?? guess(name);
}
