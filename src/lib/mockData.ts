// Realistic Sri Lankan mock data used when Supabase isn't configured ("demo mode").
// Prices are in LKR. Brand/bank names are used descriptively; flyers are rendered
// in-app (no third-party logos/artwork are bundled).

import type { Bank, Brand, CardType, CoverTheme, DailyCollection, DealType, Offer, OfferBank } from "./types";
import { addDays } from "./format";

export const BRANDS: Brand[] = [
  { id: "b-kfc", slug: "kfc", name_en: "KFC", name_si: "කේඑෆ්සී", category: "fast_food", logo_url: null, brand_color: "#E4002B" },
  { id: "b-ph", slug: "pizza-hut", name_en: "Pizza Hut", name_si: "පීසා හට්", category: "pizza", logo_url: null, brand_color: "#C8102E" },
  { id: "b-dom", slug: "dominos", name_en: "Domino's", name_si: "ඩොමිනෝස්", category: "pizza", logo_url: null, brand_color: "#006491" },
  { id: "b-bk", slug: "burger-king", name_en: "Burger King", name_si: "බර්ගර් කිං", category: "fast_food", logo_url: null, brand_color: "#D62300" },
  { id: "b-mcd", slug: "mcdonalds", name_en: "McDonald's", name_si: "මැක්ඩොනල්ඩ්ස්", category: "fast_food", logo_url: null, brand_color: "#DA291C" },
  { id: "b-tb", slug: "taco-bell", name_en: "Taco Bell", name_si: "ටැකෝ බෙල්", category: "fast_food", logo_url: null, brand_color: "#702082" },
  { id: "b-ps", slug: "perera-sons", name_en: "Perera & Sons", name_si: "පෙරේරා ඇන්ඩ් සන්ස්", category: "bakery", logo_url: null, brand_color: "#B8202E" },
  { id: "b-jl", slug: "java-lounge", name_en: "Java Lounge", name_si: "ජාවා ලවුන්ජ්", category: "cafe", logo_url: null, brand_color: "#4B2E1E" },
  { id: "b-fab", slug: "the-fab", name_en: "The Fab", name_si: "ද ෆැබ්", category: "dessert", logo_url: null, brand_color: "#C2185B" },
  { id: "b-pm", slug: "pickme-food", name_en: "PickMe Food", name_si: "පික්මී ෆුඩ්", category: "delivery_app", logo_url: null, brand_color: "#E89B00" },
];

export const BANKS: Bank[] = [
  { id: "k-hnb", slug: "hnb", name_en: "Hatton National Bank", name_si: "හැටන් නැෂනල් බැංකුව", short_name: "HNB", brand_color: "#F9A01B" },
  { id: "k-com", slug: "commercial", name_en: "Commercial Bank", name_si: "කොමර්ෂල් බැංකුව", short_name: "ComBank", brand_color: "#0057A8" },
  { id: "k-sam", slug: "sampath", name_en: "Sampath Bank", name_si: "සම්පත් බැංකුව", short_name: "Sampath", brand_color: "#F26522" },
  { id: "k-boc", slug: "boc", name_en: "Bank of Ceylon", name_si: "ලංකා බැංකුව", short_name: "BOC", brand_color: "#D9A400" },
  { id: "k-peo", slug: "peoples", name_en: "People's Bank", name_si: "මහජන බැංකුව", short_name: "People's", brand_color: "#E31B23" },
  { id: "k-ntb", slug: "ntb-amex", name_en: "NTB American Express", name_si: "එන්ටීබී ඇමෙක්ස්", short_name: "NTB Amex", brand_color: "#2E77BC" },
  { id: "k-sey", slug: "seylan", name_en: "Seylan Bank", name_si: "සෙලාන් බැංකුව", short_name: "Seylan", brand_color: "#E5007E" },
  { id: "k-dfcc", slug: "dfcc", name_en: "DFCC Bank", name_si: "ඩීඑෆ්සීසී බැංකුව", short_name: "DFCC", brand_color: "#7A1F5C" },
];

const brand = (slug: string) => BRANDS.find((b) => b.slug === slug)!;
const bank = (slug: string, card_type: CardType = "credit_debit", discount_percent: number | null = null): OfferBank => ({
  ...BANKS.find((b) => b.slug === slug)!,
  card_type,
  discount_percent,
});

interface OfferSeed {
  brand: string;
  deal: DealType;
  title_en: string;
  title_si: string;
  desc_en: string;
  desc_si: string;
  price?: number;
  was?: number;
  pct?: number;
  code?: string;
  banks?: OfferBank[];
  /** days the offer stays valid after the collection date */
  validDays: number;
  likes: number;
  terms?: string;
}

interface CollectionSeed {
  daysAgo: number;
  theme: CoverTheme;
  views: number;
  title_en?: string;
  title_si?: string;
  offers: OfferSeed[];
}

const SEEDS: CollectionSeed[] = [
  {
    daysAgo: 0,
    theme: "sunset",
    views: 48210,
    title_en: "Weekend Bucket Bonanza",
    title_si: "සති අන්ත බකට් උත්සවය",
    offers: [
      {
        brand: "kfc", deal: "bogo",
        title_en: "BOGO Hot & Crispy Bucket", title_si: "හොට් ඇන්ඩ් ක්‍රිස්පි බකට් — එකක් ගත්තොත් එකක් නොමිලේ",
        desc_en: "Buy one 9-pc Hot & Crispy bucket, get the second FREE. Dine-in, takeaway & delivery.",
        desc_si: "කෑලි 9 බකට් එකක් මිලදී ගන්න, දෙවැන්න නොමිලේ.",
        price: 5390, was: 10780, banks: [bank("hnb", "credit"), bank("commercial", "credit_debit")],
        validDays: 2, likes: 12840, terms: "Valid Fri–Sun. HNB credit & ComBank cards only. While stocks last.",
      },
      {
        brand: "pizza-hut", deal: "bogo",
        title_en: "Large Pan Pizza 1+1", title_si: "ලාර්ජ් පෑන් පීසා 1+1",
        desc_en: "Any large pan pizza + a second large FREE on online orders.",
        desc_si: "ඕනෑම ලාර්ජ් පෑන් පීසාවක් සමඟ දෙවැන්න නොමිලේ.",
        price: 4990, was: 9980, banks: [bank("sampath", "credit")], code: "PHBOGO",
        validDays: 3, likes: 8420,
      },
      {
        brand: "dominos", deal: "card_offer",
        title_en: "30% Off with ComBank Cards", title_si: "කොමර්ෂල් කාඩ්පත් සමඟ 30% වට්ටම්",
        desc_en: "Flat 30% off the total bill every Saturday.",
        desc_si: "සෑම සෙනසුරාදාවකම මුළු බිලෙන් 30% වට්ටම්.",
        pct: 30, banks: [bank("commercial", "credit_debit", 30)], validDays: 7, likes: 5120,
      },
      {
        brand: "burger-king", deal: "combo",
        title_en: "Whopper Duo Combo", title_si: "වොපර් ඩුවෝ කොම්බෝ",
        desc_en: "2 Whoppers, 2 regular fries & 2 drinks.",
        desc_si: "වොපර් 2ක්, ෆ්‍රයිස් 2ක් සහ බීම 2ක්.",
        price: 3450, was: 4380, validDays: 4, likes: 3310,
      },
      {
        brand: "the-fab", deal: "percentage_off",
        title_en: "20% Off Celebration Cakes", title_si: "සැමරුම් කේක් සඳහා 20% වට්ටම්",
        desc_en: "Pre-order any whole cake with your NTB Amex card.",
        desc_si: "NTB Amex කාඩ්පත සමඟ ඕනෑම කේක් එකක් ඇණවුම් කරන්න.",
        pct: 20, banks: [bank("ntb-amex", "credit", 20)], validDays: 14, likes: 1980,
      },
    ],
  },
  {
    daysAgo: 1,
    theme: "chilli",
    views: 61377,
    offers: [
      {
        brand: "kfc", deal: "bucket",
        title_en: "Family Feast Bucket", title_si: "පවුලේ මංගල්‍ය බකට්",
        desc_en: "12 pcs chicken, 4 rice, 2 large fries & a 1.5L Pepsi.",
        desc_si: "කුකුළු මස් කෑලි 12, බත් 4, ලාර්ජ් ෆ්‍රයිස් 2 සහ පෙප්සි 1.5L.",
        price: 8990, was: 11250, banks: [bank("hnb", "credit", 15)], validDays: 5, likes: 9930,
      },
      {
        brand: "mcdonalds", deal: "free_item",
        title_en: "Free McFlurry with Any Meal", title_si: "ඕනෑම මීල් එකක් සමඟ McFlurry නොමිලේ",
        desc_en: "Upsize any Extra Value Meal and get a McFlurry free.",
        desc_si: "ඕනෑම Extra Value Meal එකක් සමඟ McFlurry එකක් නොමිලේ.",
        price: 1890, validDays: 3, likes: 4410,
      },
      {
        brand: "pickme-food", deal: "free_delivery",
        title_en: "Free Delivery Weekend", title_si: "නොමිලේ බෙදාහැරීමේ සති අන්තය",
        desc_en: "Zero delivery fee on orders above Rs. 2,000 with BOC cards.",
        desc_si: "BOC කාඩ්පත් සමඟ රු. 2,000ට වැඩි ඇණවුම් සඳහා බෙදාහැරීම නොමිලේ.",
        banks: [bank("boc", "debit")], code: "BOCFREE", validDays: 2, likes: 2750,
      },
      {
        brand: "taco-bell", deal: "flat_off",
        title_en: "Rs. 750 Off Party Box", title_si: "පාටි බොක්ස් සඳහා රු. 750 වට්ටම්",
        desc_en: "Crunchy taco party box for 4.",
        desc_si: "4 දෙනෙකු සඳහා ක්‍රන්චි ටැකෝ පාටි බොක්ස්.",
        price: 4250, was: 5000, banks: [bank("seylan", "credit")], validDays: 6, likes: 1630,
      },
    ],
  },
  {
    daysAgo: 2,
    theme: "mango",
    views: 39804,
    offers: [
      {
        brand: "pizza-hut", deal: "card_offer",
        title_en: "25% Off with HNB Cards", title_si: "HNB කාඩ්පත් සමඟ 25% වට්ටම්",
        desc_en: "Every Thursday, dine-in & takeaway.",
        desc_si: "සෑම බ්‍රහස්පතින්දාවකම, ආපනශාලාවේ සහ රැගෙන යාමට.",
        pct: 25, banks: [bank("hnb", "credit_debit", 25)], validDays: 30, likes: 7020,
      },
      {
        brand: "perera-sons", deal: "combo",
        title_en: "Tea-Time Short Eats Box", title_si: "තේ වේලාවේ කෙටි කෑම පෙට්ටිය",
        desc_en: "10 assorted short eats — fish buns, rolls, patties & more.",
        desc_si: "මාළු පාන්, රෝල්ස්, පැටිස් ඇතුළු කෙටි කෑම 10ක්.",
        price: 1350, was: 1600, validDays: 1, likes: 3890,
      },
      {
        brand: "java-lounge", deal: "bogo",
        title_en: "Iced Coffee 1+1", title_si: "අයිස් කෝපි 1+1",
        desc_en: "Buy any iced coffee and get one free, 2–5 pm.",
        desc_si: "ප.ව. 2–5 අතර ඕනෑම අයිස් කෝපියක් සමඟ තවත් එකක් නොමිලේ.",
        price: 1150, was: 2300, banks: [bank("dfcc", "credit")], validDays: 7, likes: 2210,
      },
    ],
  },
  {
    daysAgo: 3,
    theme: "night",
    views: 52990,
    offers: [
      {
        brand: "kfc", deal: "combo",
        title_en: "Zinger Tower Meal for 2", title_si: "දෙදෙනෙකු සඳහා Zinger Tower මීල්",
        desc_en: "2 Zinger Towers, 2 fries, 2 drinks & 2 sundaes.",
        desc_si: "Zinger Tower 2ක්, ෆ්‍රයිස් 2ක්, බීම 2ක් සහ සන්ඩේ 2ක්.",
        price: 3990, was: 4980, banks: [bank("peoples", "debit", 10)], validDays: 4, likes: 6540,
      },
      {
        brand: "dominos", deal: "bogo",
        title_en: "Medium Pizza Buy 1 Get 1", title_si: "මීඩියම් පීසා එකක් ගත්තොත් එකක් නොමිලේ",
        desc_en: "Valid on all medium hand-tossed pizzas, Tuesdays.",
        desc_si: "අඟහරුවාදා දිනවල සියලුම මීඩියම් පීසා සඳහා.",
        price: 3850, was: 7700, banks: [bank("commercial", "credit")], code: "TUE1PLUS1", validDays: 7, likes: 5870,
      },
      {
        brand: "burger-king", deal: "card_offer",
        title_en: "Sampath Cards: 20% Off", title_si: "සම්පත් කාඩ්පත්: 20% වට්ටම්",
        desc_en: "On the total bill, max discount Rs. 2,000.",
        desc_si: "මුළු බිලෙන්, උපරිම වට්ටම රු. 2,000.",
        pct: 20, banks: [bank("sampath", "credit_debit", 20)], validDays: 10, likes: 2040,
      },
      {
        brand: "the-fab", deal: "bogo",
        title_en: "Pastry BOGO Hour", title_si: "පේස්ට්‍රි BOGO පැය",
        desc_en: "6–8 pm, all pastries buy 1 get 1.",
        desc_si: "ප.ව. 6–8, සියලුම පේස්ට්‍රි එකක් ගත්තොත් එකක් නොමිලේ.",
        price: 690, was: 1380, validDays: 1, likes: 1720,
      },
    ],
  },
  {
    daysAgo: 4,
    theme: "sunset",
    views: 33120,
    offers: [
      {
        brand: "mcdonalds", deal: "bucket",
        title_en: "McShare Box (20 Nuggets)", title_si: "McShare බොක්ස් (නගට්ස් 20)",
        desc_en: "20 McNuggets, 2 large fries & 4 dips.",
        desc_si: "McNuggets 20ක්, ලාර්ජ් ෆ්‍රයිස් 2ක් සහ ඩිප්ස් 4ක්.",
        price: 4590, was: 5420, banks: [bank("hnb", "credit")], validDays: 5, likes: 3980,
      },
      {
        brand: "pickme-food", deal: "percentage_off",
        title_en: "40% Off First 3 Orders", title_si: "පළමු ඇණවුම් 3 සඳහා 40% වට්ටම්",
        desc_en: "New users, max Rs. 600 off per order.",
        desc_si: "නව පරිශීලකයින්ට, ඇණවුමකට උපරිම රු. 600.",
        pct: 40, code: "NEW40", validDays: 30, likes: 2860,
      },
      {
        brand: "taco-bell", deal: "bogo",
        title_en: "Burrito Tuesday 1+1", title_si: "බුරිටෝ අඟහරුවාදා 1+1",
        desc_en: "Any burrito, second one free.",
        desc_si: "ඕනෑම බුරිටෝ එකක් සමඟ දෙවැන්න නොමිලේ.",
        price: 1690, was: 3380, banks: [bank("ntb-amex", "credit")], validDays: 2, likes: 1490,
      },
    ],
  },
  {
    daysAgo: 5,
    theme: "chilli",
    views: 70455,
    title_en: "Payday Mega Deals",
    title_si: "පඩි දින මෙගා දීමනා",
    offers: [
      {
        brand: "kfc", deal: "bogo",
        title_en: "BOGO Bucket — Payday Special", title_si: "පඩි දින විශේෂ BOGO බකට්",
        desc_en: "Second 9-pc bucket FREE with ComBank credit cards.",
        desc_si: "කොමර්ෂල් ණය කාඩ්පත් සමඟ දෙවන බකට් එක නොමිලේ.",
        price: 5390, was: 10780, banks: [bank("commercial", "credit"), bank("hnb", "credit")], validDays: 1, likes: 15210,
      },
      {
        brand: "pizza-hut", deal: "bucket",
        title_en: "Pizza Party Bucket", title_si: "පීසා පාටි බකට්",
        desc_en: "2 medium pizzas, garlic bread, 8 wings & 1.5L drink.",
        desc_si: "මීඩියම් පීසා 2ක්, ගාර්ලික් බ්‍රෙඩ්, විංග්ස් 8ක් සහ බීම 1.5L.",
        price: 6490, was: 8350, banks: [bank("boc", "credit_debit", 15)], validDays: 3, likes: 6120,
      },
      {
        brand: "java-lounge", deal: "flat_off",
        title_en: "Rs. 500 Off Brunch for 2", title_si: "දෙදෙනෙකුගේ බ්‍රන්ච් සඳහා රු. 500 වට්ටම්",
        desc_en: "Weekend brunch platters.",
        desc_si: "සති අන්ත බ්‍රන්ච් ප්ලැටර්.",
        price: 3900, was: 4400, validDays: 3, likes: 990,
      },
      {
        brand: "dominos", deal: "free_delivery",
        title_en: "Free Delivery All Day", title_si: "දවස පුරා නොමිලේ බෙදාහැරීම",
        desc_en: "Orders above Rs. 2,500, Colombo & suburbs.",
        desc_si: "රු. 2,500ට වැඩි ඇණවුම්, කොළඹ සහ තදාසන්න.",
        validDays: 1, likes: 2380,
      },
      {
        brand: "burger-king", deal: "bogo",
        title_en: "Whopper Jr. 1+1", title_si: "වොපර් ජූනියර් 1+1",
        desc_en: "Buy one Whopper Jr., get one free with Seylan cards.",
        desc_si: "සෙලාන් කාඩ්පත් සමඟ වොපර් ජූනියර් එකක් නොමිලේ.",
        price: 1190, was: 2380, banks: [bank("seylan", "credit_debit")], validDays: 2, likes: 2730,
      },
      {
        brand: "perera-sons", deal: "percentage_off",
        title_en: "15% Off Birthday Cakes", title_si: "උපන්දින කේක් සඳහා 15% වට්ටම්",
        desc_en: "With People's Bank debit cards.",
        desc_si: "මහජන බැංකු හර කාඩ්පත් සමඟ.",
        pct: 15, banks: [bank("peoples", "debit", 15)], validDays: 10, likes: 1150,
      },
    ],
  },
  {
    daysAgo: 6,
    theme: "mango",
    views: 28740,
    offers: [
      {
        brand: "mcdonalds", deal: "card_offer",
        title_en: "DFCC: 25% Off Weekdays", title_si: "DFCC: සතියේ දිනවල 25% වට්ටම්",
        desc_en: "Mon–Thu, max Rs. 1,500 per transaction.",
        desc_si: "සඳුදා–බ්‍රහස්පතින්දා, ගනුදෙනුවකට උපරිම රු. 1,500.",
        pct: 25, banks: [bank("dfcc", "credit", 25)], validDays: 20, likes: 1870,
      },
      {
        brand: "kfc", deal: "flat_off",
        title_en: "Rs. 1,000 Off Mega Bucket", title_si: "මෙගා බකට් සඳහා රු. 1,000 වට්ටම්",
        desc_en: "Order on the app with code MEGA1000.",
        desc_si: "MEGA1000 කේතය සමඟ ඇප් එකෙන් ඇණවුම් කරන්න.",
        price: 6790, was: 7790, code: "MEGA1000", validDays: 3, likes: 4320,
      },
      {
        brand: "the-fab", deal: "free_item",
        title_en: "Free Ice Coffee with Lunch", title_si: "දිවා ආහාරය සමඟ අයිස් කෝපි නොමිලේ",
        desc_en: "Any rice & curry lunch packet, 12–3 pm.",
        desc_si: "ඕනෑම බත් පැකට් එකක් සමඟ, ප.ව. 12–3.",
        price: 990, validDays: 5, likes: 860,
      },
    ],
  },
  {
    daysAgo: 7,
    theme: "night",
    views: 44602,
    offers: [
      {
        brand: "pizza-hut", deal: "combo",
        title_en: "Midnight Craving Combo", title_si: "මධ්‍යම රාත්‍රී කොම්බෝ",
        desc_en: "Personal pan pizza, cheesy bites & a drink. 10 pm – 2 am.",
        desc_si: "පර්සනල් පෑන් පීසාවක්, චීසි බයිට්ස් සහ බීමක්.",
        price: 1990, was: 2650, banks: [bank("hnb", "debit")], validDays: 7, likes: 3550,
      },
      {
        brand: "taco-bell", deal: "card_offer",
        title_en: "BOC Cards: 20% Off", title_si: "BOC කාඩ්පත්: 20% වට්ටම්",
        desc_en: "All outlets, dine-in only.",
        desc_si: "සියලුම ශාඛා, ආපනශාලාවේ පමණි.",
        pct: 20, banks: [bank("boc", "credit_debit", 20)], validDays: 14, likes: 1210,
      },
      {
        brand: "dominos", deal: "bucket",
        title_en: "Wings & Pizza Bucket", title_si: "විංග්ස් සහ පීසා බකට්",
        desc_en: "Large pizza, 12 wings & 2 dips.",
        desc_si: "ලාර්ජ් පීසාවක්, විංග්ස් 12ක් සහ ඩිප්ස් 2ක්.",
        price: 5690, was: 6900, banks: [bank("commercial", "debit")], validDays: 5, likes: 2990,
      },
    ],
  },
  {
    daysAgo: 8,
    theme: "sunset",
    views: 25318,
    offers: [
      {
        brand: "burger-king", deal: "bucket",
        title_en: "King Box Bucket", title_si: "කිං බොක්ස් බකට්",
        desc_en: "4 burgers, 8 nuggets, 2 large fries.",
        desc_si: "බර්ගර් 4ක්, නගට්ස් 8ක්, ලාර්ජ් ෆ්‍රයිස් 2ක්.",
        price: 5990, was: 7600, banks: [bank("hnb", "credit", 10)], validDays: 2, likes: 2480,
      },
      {
        brand: "perera-sons", deal: "bogo",
        title_en: "Chicken Pie 1+1", title_si: "චිකන් පයි 1+1",
        desc_en: "After 7 pm at all city outlets.",
        desc_si: "ප.ව. 7න් පසු සියලුම නගර ශාඛාවල.",
        price: 380, was: 760, validDays: 1, likes: 1340,
      },
    ],
  },
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** Build the mock feed relative to `today` (YYYY-MM-DD, Asia/Colombo). */
export function buildMockCollections(today: string): DailyCollection[] {
  return SEEDS.map((seed) => {
    const date = addDays(today, -seed.daysAgo);
    const offers: Offer[] = seed.offers.map((o, i) => {
      const id = `o-${date}-${i}`;
      const h = hash(id);
      // Offers start at 08:00 SL time (UTC+05:30) and end at 23:59 on the last valid day.
      const validFrom = `${date}T08:00:00+05:30`;
      const expiresAt = `${addDays(date, o.validDays)}T23:59:00+05:30`;
      return {
        id,
        position: i,
        title_en: o.title_en,
        title_si: o.title_si,
        description_en: o.desc_en,
        description_si: o.desc_si,
        deal_type: o.deal,
        original_price: o.was ?? null,
        offer_price: o.price ?? null,
        discount_percent: o.pct ?? (o.price && o.was ? Math.round((1 - o.price / o.was) * 100) : null),
        promo_code: o.code ?? null,
        flyer_image_url: "",
        terms: o.terms ?? "Terms & conditions apply. Images for illustration purposes only.",
        valid_from: validFrom,
        expires_at: expiresAt,
        like_count: o.likes,
        save_count: Math.round(o.likes * 0.31),
        comment_count: 12 + (h % 240),
        share_count: Math.round(o.likes * 0.18),
        brand: brand(o.brand),
        banks: o.banks ?? [],
      };
    });
    return {
      id: `c-${date}`,
      collection_date: date,
      title_en: seed.title_en ?? "Today's Food Deals",
      title_si: seed.title_si ?? "අද දින ආහාර දීමනා",
      cover_image_url: null,
      cover_theme: seed.theme,
      view_count: seed.views,
      offers,
    };
  });
}

export const MOCK_COMMENTS = [
  { user: "kasun_eats", text: "Went yesterday with HNB card, worked perfectly 🔥", ago: "2h" },
  { user: "nethmi.foodie", text: "මේක Kandy outlet එකෙත් තියෙනවද?", ago: "3h" },
  { user: "dilan_lk", text: "BOGO bucket is the best deal this month 🍗🍗", ago: "5h" },
  { user: "shehani_r", text: "ComBank debit වලටත් හරියනවා ✅", ago: "8h" },
  { user: "colombo_cravings", text: "Delivery took 40 mins but totally worth it", ago: "1d" },
];
