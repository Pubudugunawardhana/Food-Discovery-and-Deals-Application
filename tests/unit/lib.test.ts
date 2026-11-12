/**
 * Unit tests for the site's pure logic (filters, sorting, formatting).
 * Each test follows Arrange → Act → Assert.   Run: npm run test:unit
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cardMatches, isFiltering, offerMatches, sortOffers, usableWith } from "../../src/lib/filters";
import { expiryLabel, formatCount, formatLKR, timeAgo } from "../../src/lib/format";
import { EMPTY_FILTERS, type FeedFilters, type Offer, type OfferBank } from "../../src/lib/types";

// ---------- test data builders ----------
const bank = (slug: string, card_type: OfferBank["card_type"]): OfferBank => ({
  id: slug, slug, name_en: slug.toUpperCase(), name_si: null, short_name: slug.toUpperCase(), brand_color: "#000", card_type, discount_percent: 20,
});

const offer = (over: Partial<Offer> = {}): Offer => ({
  id: "o1", source: "kfc", source_kind: "brand", title_en: "Hot & Crispy bucket", title_si: null,
  description_en: null, description_si: null, deal_type: "bucket", original_price: 4000, offer_price: 2990,
  discount_percent: 25, promo_code: null, image_url: null, source_url: "https://kfc.lk", terms: null,
  valid_from: null, expires_at: null, first_seen_at: "2026-11-01T00:00:00Z", last_seen_at: "2026-11-01T00:00:00Z",
  is_pinned: false, save_count: 0, share_count: 0, merchant_name: null, item_category: null,
  brand: { id: "b1", slug: "kfc", name_en: "KFC", name_si: null, category: "fast_food", logo_url: null, brand_color: "#E4002B" } as Offer["brand"],
  banks: [],
  ...over,
});

const filters = (over: Partial<FeedFilters> = {}): FeedFilters => ({ ...EMPTY_FILTERS, ...over });

// ---------- filters ----------
test("UT-01 search matches every word, case-insensitive", () => {
  // Arrange
  const o = offer({ title_en: "Hot & Crispy Bucket for 4" });
  // Act
  const hit = offerMatches(o, filters({ query: "crispy BUCKET" }));
  const miss = offerMatches(o, filters({ query: "crispy pizza" }));
  // Assert
  assert.equal(hit, true);
  assert.equal(miss, false);
});

test("UT-02 search aliases: 'combank' finds Commercial Bank offers", () => {
  const o = offer({ source: "combank", source_kind: "bank", deal_type: "card_offer", banks: [bank("commercial", "credit")] });
  assert.equal(offerMatches(o, filters({ query: "combank" })), true);
});

test("UT-03 special characters and blank queries don't break search", () => {
  const o = offer();
  assert.equal(offerMatches(o, filters({ query: "   " })), true, "blank = no filter");
  assert.equal(offerMatches(o, filters({ query: "<script>alert(1)</script>" })), false);
  assert.equal(offerMatches(o, filters({ query: "' OR 1=1 --" })), false);
});

test("UT-04 credit_debit offers match both credit and debit filters", () => {
  const o = offer({ banks: [bank("hnb", "credit_debit")] });
  assert.equal(cardMatches(o, "credit"), true);
  assert.equal(cardMatches(o, "debit"), true);
});

test("UT-05 an offer without a bank never matches a card filter", () => {
  assert.equal(cardMatches(offer(), "credit"), false);
});

test("UT-06 'My cards': credit-only offer is not usable with a debit card", () => {
  const o = offer({ banks: [bank("hnb", "credit")] });
  assert.equal(usableWith(o, [{ bank: "hnb", card: "debit" }]), false);
  assert.equal(usableWith(o, [{ bank: "hnb", card: "credit" }]), true);
  assert.equal(usableWith(o, []), false);
});

test("UT-07 price buckets: boundaries and offers without a price", () => {
  assert.equal(offerMatches(offer({ offer_price: 999 }), filters({ price: "under-1000" })), true);
  assert.equal(offerMatches(offer({ offer_price: 1000 }), filters({ price: "under-1000" })), false);
  assert.equal(offerMatches(offer({ offer_price: 1000 }), filters({ price: "1000-3000" })), true);
  assert.equal(offerMatches(offer({ offer_price: null }), filters({ price: "1000-3000" })), false);
});

test("UT-08 supermarket aisle filter; bank card offers are in no aisle", () => {
  const biscuit = offer({ item_category: "snacks" });
  const cardOffer = offer({ item_category: null, banks: [bank("ntb", "credit")] });
  const uncategorised = offer({ item_category: null, brand: null });
  assert.equal(offerMatches(biscuit, filters({ category: "snacks" })), true);
  assert.equal(offerMatches(biscuit, filters({ category: "dairy" })), false);
  assert.equal(offerMatches(cardOffer, filters({ category: "other" })), false);
  assert.equal(offerMatches(uncategorised, filters({ category: "other" })), true);
});

test("UT-09 isFiltering is false only for empty filters", () => {
  assert.equal(isFiltering(EMPTY_FILTERS), false);
  assert.equal(isFiltering(filters({ category: "baby" })), true);
  assert.equal(isFiltering(filters({ query: "  " })), false);
});

// ---------- sorting ----------
test("UT-10 sort by discount: biggest first, 1+1 counts as 50%", () => {
  // Arrange
  const list = [
    offer({ id: "a", discount_percent: 10 }),
    offer({ id: "b", discount_percent: null, deal_type: "bogo" }),
    offer({ id: "c", discount_percent: 30 }),
  ];
  // Act
  const ids = sortOffers(list, "discount").map((o) => o.id);
  // Assert
  assert.deepEqual(ids, ["b", "c", "a"]);
  assert.deepEqual(list.map((o) => o.id), ["a", "b", "c"], "input array is not mutated");
});

test("UT-11 sort by price: cheapest first, no price last", () => {
  const list = [offer({ id: "a", offer_price: null }), offer({ id: "b", offer_price: 500 }), offer({ id: "c", offer_price: 100 })];
  assert.deepEqual(sortOffers(list, "price").map((o) => o.id), ["c", "b", "a"]);
});

test("UT-12 sort newest: pinned offers stay on top", () => {
  const list = [
    offer({ id: "old-pinned", is_pinned: true, first_seen_at: "2026-01-01T00:00:00Z" }),
    offer({ id: "new", first_seen_at: "2026-11-05T00:00:00Z" }),
  ];
  assert.deepEqual(sortOffers(list, "newest").map((o) => o.id), ["old-pinned", "new"]);
});

// ---------- formatting ----------
test("UT-13 formatLKR", () => {
  assert.equal(formatLKR(5390), "Rs. 5,390");
  assert.equal(formatLKR(0), "Rs. 0");
  assert.equal(formatLKR(null), "");
});

test("UT-14 formatCount", () => {
  assert.equal(formatCount(999), "999");
  assert.equal(formatCount(1200), "1.2K");
  assert.equal(formatCount(1000), "1K");
  assert.equal(formatCount(2_500_000), "2.5M");
});

test("UT-15 expiryLabel: expired, hours, days", () => {
  const now = new Date("2026-11-09T12:00:00Z");
  assert.equal(expiryLabel(null, now), null);
  assert.deepEqual(expiryLabel("2026-11-09T11:00:00Z", now), { text: "Expired", urgent: false, expired: true });
  assert.equal(expiryLabel("2026-11-09T15:00:00Z", now)?.text, "Ends in 3h");
  assert.equal(expiryLabel("2026-11-12T12:00:00Z", now)?.text, "Ends in 3 days");
});

test("UT-16 timeAgo", () => {
  const now = Date.parse("2026-11-09T12:00:00Z");
  assert.equal(timeAgo(null, now), "—");
  assert.equal(timeAgo("2026-11-09T11:59:30Z", now), "just now");
  assert.equal(timeAgo("2026-11-09T11:48:00Z", now), "12 min ago");
  assert.equal(timeAgo("2026-11-08T12:00:00Z", now), "1 day ago");
  assert.equal(timeAgo("2026-11-09T12:05:00Z", now), "just now", "future dates don't go negative");
});

test("UT-17 bank dining offers are grouped by kind of place", async () => {
  // Arrange
  const { diningCategory } = await import("../../src/lib/diningCategories");
  const at = (merchant_name: string) => offer({ merchant_name, brand: null, title_en: `20% off at ${merchant_name}`, banks: [bank("hnb", "credit")] });
  // Act + Assert: cuisine beats location, hotels beat cafés, unknown → other restaurants
  assert.equal(diningCategory(at("Burger King")), "fastfood");
  assert.equal(diningCategory(at("Thai Rasa by Pullman Colombo Downtown")), "asian");
  assert.equal(diningCategory(at("Pullman Colombo Downtown")), "hotels");
  assert.equal(diningCategory(at("Dindigul Thalappakatti")), "indian");
  assert.equal(diningCategory(at("Fish & Co")), "seafood");
  assert.equal(diningCategory(at("Treehouse Rooftop Bar by Morven Colombo")), "bars");
  assert.equal(diningCategory(at("The Verandah - High Tea and Dinner (Buffet)- At Galle Face Hotel")), "hotels");
  assert.equal(diningCategory(at("Tea Avenue")), "cafes");
  assert.equal(diningCategory(at("Colombo Steak House")), "restaurants");
  assert.equal(diningCategory(offer()), "fastfood", "restaurant deals (KFC) count too");
  assert.equal(diningCategory(offer({ brand: null })), null, "neither a restaurant nor a bank offer");
});

test("UT-18 popular bank offers: saves count, max per bank, one per place", async () => {
  // Arrange
  const { popularBankOffers } = await import("../../src/lib/filters");
  const at = (id: string, bankSlug: string, merchant_name: string, over: Partial<Offer> = {}) =>
    offer({ id, merchant_name, brand: null, source_kind: "bank", banks: [bank(bankSlug, "credit")], discount_percent: 15, ...over });
  const list = [
    at("a1", "ntb", "Pullman", { discount_percent: 50 }),
    at("a2", "ntb", "Pullman", { discount_percent: 45 }), // same place → skipped
    at("a3", "ntb", "Hilton", { discount_percent: 40 }),
    at("a4", "ntb", "Cinnamon", { discount_percent: 35 }), // third NTB with perBank 2 → skipped
    at("b1", "hnb", "Grillo's", { save_count: 20 }), // popular beats a bigger discount
  ];
  // Act
  const ids = popularBankOffers(list, 3, 2).map((o) => o.id);
  // Assert
  assert.deepEqual(ids, ["b1", "a1", "a3"]);
  assert.equal(popularBankOffers(list, 5, 2).length, 5, "tops up when there isn't enough variety");
});
