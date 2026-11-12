/** Supermarket aisles, used to browse Keells / Cargills promotions. Order = chip order. */
export const ITEM_CATEGORIES = [
  { key: "groceries", emoji: "🍚", en: "Rice & groceries", si: "සහල් සහ සිල්ලර" },
  { key: "snacks", emoji: "🍪", en: "Biscuits & snacks", si: "බිස්කට් සහ කෙටි කෑම" },
  { key: "drinks", emoji: "🥤", en: "Tea & drinks", si: "තේ සහ බීම" },
  { key: "dairy", emoji: "🥛", en: "Milk & dairy", si: "කිරි නිෂ්පාදන" },
  { key: "meat", emoji: "🍗", en: "Meat, fish & frozen", si: "මස්, මාළු සහ ශීත කළ" },
  { key: "fresh", emoji: "🥦", en: "Fruit & vegetables", si: "පලතුරු සහ එළවළු" },
  { key: "bakery", emoji: "🍞", en: "Bread & bakery", si: "පාන් සහ බේකරි" },
  { key: "baby", emoji: "🍼", en: "Baby", si: "ළදරු" },
  { key: "personal", emoji: "🧴", en: "Personal care & health", si: "පෞද්ගලික සත්කාර" },
  { key: "household", emoji: "🧽", en: "Household & cleaning", si: "ගෘහ සහ පිරිසිදු කිරීම" },
  { key: "other", emoji: "✏️", en: "Stationery & other", si: "ලිපි ද්‍රව්‍ය සහ වෙනත්" },
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number]["key"];
