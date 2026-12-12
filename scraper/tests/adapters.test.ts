import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ADAPTERS } from "../adapters";
import { cardTypeFrom, detectDealType, parsePercent, parsePrice, parseValidTill, tidyTitle } from "../lib/parse";
import { isHnbFood } from "../adapters/hnb";
import { parseDominosBanners } from "../adapters/dominos";
import { isSlotDue } from "../lib/schedule";

const fixture = (name: string) => readFileSync(join(__dirname, "..", "fixtures", name), "utf8");
const bySlug = (slug: string) => ADAPTERS.find((a) => a.slug === slug)!;

for (const a of ADAPTERS) {
  test(`${a.slug}: parses saved fixture`, () => {
    const offers = a.parseFixture(fixture(a.fixture));
    assert.ok(offers.length > 0, "no offers parsed — the site layout may have changed");
    assert.equal(new Set(offers.map((o) => o.externalId)).size, offers.length, "external ids must be unique");
    for (const o of offers) {
      assert.ok(o.title.length > 3, `bad title: ${o.title}`);
      // lankasathosa.org has no https version at all.
      assert.match(o.sourceUrl, a.slug === "sathosa" ? /^http:\/\/www\.lankasathosa\.org\// : /^https:\/\//);
      if (a.kind === "bank") assert.ok(o.banks.length > 0, "bank offers need a bank");
    }
  });
}

test("checkHours: once per slot, in Sri Lankan time", () => {
  const due = (last: string | null, now: string) => isSlotDue([12, 18], last && `2026-12-${last}+05:30`, Date.parse(`2026-12-${now}+05:30`));
  assert.equal(due(null, "12T09:00"), true, "never checked");
  assert.equal(due("12T11:47", "12T12:47"), true, "noon slot");
  assert.equal(due("12T12:47", "12T13:47"), false, "already done");
  assert.equal(due("12T12:47", "12T17:47"), false, "evening slot not started");
  assert.equal(due("12T12:47", "12T21:10"), true, "late run still does the evening slot");
  assert.equal(due("12T18:47", "13T11:47"), false, "nothing overnight");
  assert.equal(due("12T12:47", "13T02:00"), true, "evening slot missed, picked up after midnight");
});

test("kfc: real bucket deal with price", () => {
  const offers = bySlug("kfc").parseFixture(fixture("kfc.html"));
  const bucket = offers.find((o) => o.offerPrice === 5390);
  assert.ok(bucket, "expected the Rs. 5,390 bucket");
  assert.equal(bucket.dealType, "bucket");
  assert.match(bucket.imageUrl!, /^https:\/\/admin-kfc-web/);
});

test("pizza hut: % off detected, image url cleaned", () => {
  const offers = bySlug("pizza-hut").parseFixture(fixture("pizzahut-promo.json"));
  assert.ok(offers.some((o) => o.discountPercent === 20));
  assert.ok(offers.some((o) => o.dealType === "bogo" || o.dealType === "free_item"));
  assert.ok(offers.every((o) => !o.imageUrl || !/[^:]\/\//.test(o.imageUrl)));
});

test("dominos: coupon codes kept", () => {
  const offers = bySlug("dominos").parseFixture(fixture("dominos-offers.json"));
  assert.ok(offers.some((o) => o.promoCode === "25OFF" && o.discountPercent === 25));
});

test("sathosa: Promotions + Price Off tabs, prices, stable ids, served over our https", () => {
  const offers = bySlug("sathosa").parseFixture(fixture("sathosa.html"));
  const promo = offers.filter((o) => o.externalId.startsWith("sathosa-promotions-"));
  const off = offers.filter((o) => o.externalId.startsWith("sathosa-priceoff-"));
  assert.equal(promo.length, 16);
  assert.ok(off.length > 150, `price off: ${off.length}`);
  const sustagen = offers.find((o) => o.externalId === "sathosa-promotions-109533")!;
  assert.equal(sustagen.title, "Sustagen Vanila 400g");
  assert.equal(sustagen.originalPrice, 3900);
  assert.equal(sustagen.offerPrice, 3510);
  assert.equal(sustagen.discountPercent, 10);
  const pine = offers.find((o) => o.title === "Chris pine oil 750ml")!;
  assert.equal(pine.discountPercent, 30);
  assert.equal(pine.category, "household");
  // Their page says "Rs. 3,140 → Rs. 2.00, Save 30 %": keep the 30 %, drop the wrong price.
  const razor = offers.find((o) => o.title === "Razor Fusion 2N Cartridges - Gillette")!;
  assert.equal(razor.offerPrice, null);
  assert.equal(razor.discountPercent, 30);
  assert.ok(offers.filter((o) => o.category === "other").length < 10, "most items get an aisle");
  for (const o of offers) {
    if (o.offerPrice !== null) assert.ok(o.offerPrice < o.originalPrice!, o.title);
    assert.match(o.imageUrl ?? "", /^http:\/\/www\.lankasathosa\.org\/admin\/uploads\//);
    assert.equal(o.brandSlug, "sathosa");
  }
});

test("glomark: deal page items, deduped ids, % badge, aisles", () => {
  const offers = bySlug("glomark").parseFixture(fixture("glomark.html"));
  assert.ok(offers.length > 60, `items: ${offers.length}`);
  assert.equal(new Set(offers.map((o) => o.externalId)).size, offers.length, "ids are unique");
  const crush = offers.find((o) => o.externalId === "glomark-10692")!;
  assert.equal(crush.title, "Eh Orange Crush 1.5L");
  assert.equal(crush.originalPrice, 420);
  assert.equal(crush.offerPrice, 315);
  assert.equal(crush.discountPercent, 25);
  assert.equal(crush.category, "drinks");
  assert.match(crush.sourceUrl, /^https:\/\/glomark\.lk\/eh-orange-crush-1\.5l\/p\/10692$/);
  assert.ok(offers.filter((o) => o.category === "other").length < offers.length * 0.1, "most items get an aisle");
  for (const o of offers) {
    if (o.offerPrice !== null) assert.ok(o.offerPrice < o.originalPrice!, o.title);
    assert.match(o.imageUrl ?? "", /^https:\/\//);
    assert.equal(o.brandSlug, "glomark");
  }
});

test("dominos: home picture banners, stable ids, titles from the menu section", () => {
  const banners = parseDominosBanners(fixture("dominos-home.html"));
  assert.equal(banners.length, 3);
  assert.equal(new Set(banners.map((o) => o.externalId)).size, 3);
  for (const b of banners) {
    assert.ok(b.externalId.startsWith("banner-"), b.externalId);
    assert.doesNotMatch(b.externalId, /20\d{10}/, "id must not include the upload timestamps");
    assert.match(b.imageUrl ?? "", /^https:\/\/apis\.dominoslk\.com\//);
  }
  assert.ok(banners.some((b) => b.title === "3 Cheese deal"), banners.map((b) => b.title).join(" | "));
});

test("hnb: food deals + Keells / Cargills card offers, not installments or other supermarkets", () => {
  assert.equal(isHnbFood({ merchant: "Burger King", title: "20% off at Burger King outlets (Fridays)" }), true);
  assert.equal(isHnbFood({ merchant: "Lanka Grills", title: "Up to 06 months 0% installments at Lanka Grills" }), false);
  assert.equal(isHnbFood({ merchant: "CARGILLS FOOD CITY", title: "20% Off On Dairy Items" }), true);
  assert.equal(isHnbFood({ merchant: "Arpico Super Centre", title: "15% off on total bill" }), false);
  assert.equal(isHnbFood({ merchant: "Keells", title: "Up to 12 months 0% installments" }), false);
});

test("combank: food section + Keells / Cargills / Glomark from the supermarket section", () => {
  const offers = bySlug("combank").parseFixture(fixture("combank.html"));
  const food = offers.filter((o) => !o.brandSlug || !["keells", "cargills", "glomark"].includes(o.brandSlug));
  assert.equal(food.length, 8);
  assert.ok(offers.some((o) => o.merchantName === "Sheraton Colombo" && o.discountPercent === 30));
  assert.ok(offers.some((o) => o.brandSlug === "keells" && o.discountPercent === 25));
  assert.equal(offers.filter((o) => o.brandSlug === "cargills").length, 2);
  assert.equal(offers.filter((o) => o.brandSlug === "glomark").length, 2, "Glomark card offers show on the Glomark page");
  assert.ok(!offers.some((o) => /spar|arpico|laugfs/i.test(o.title)), "supermarkets we don't list are skipped");
  assert.ok(offers.every((o) => o.expiresAt));
});

test("peoples: separate credit and debit lists", () => {
  const offers = bySlug("peoples").parseFixture(fixture("peoples.json"));
  const credit = offers.filter((o) => o.banks[0].cardType === "credit");
  const debit = offers.filter((o) => o.banks[0].cardType === "debit");
  assert.ok(credit.length >= 30 && debit.length >= 3);
  assert.ok(offers.some((o) => o.merchantName === "Colombo Steak House" && o.discountPercent === 30));
  assert.ok(offers.every((o) => o.expiresAt));
});

test("ntb: dining tiles + Keells / Cargills / Glomark tiles, merchant in the title", () => {
  const offers = bySlug("ntb").parseFixture(fixture("ntb.html"));
  assert.equal(offers.length, 78 + 4);
  assert.equal(offers.filter((o) => o.brandSlug === "cargills").length, 2);
  assert.ok(offers.some((o) => o.brandSlug === "keells" && o.title === "25% Savings at Keells"));
  assert.equal(offers.filter((o) => o.brandSlug === "glomark").length, 1);
  const kfc = offers.find((o) => o.merchantName === "KFC");
  assert.ok(kfc, "NTB lists a KFC offer");
  assert.equal(kfc.brandSlug, "kfc", "bank offers at KFC also show on the KFC page");
  assert.ok(offers.some((o) => o.banks[0].cardType === "credit_debit"), "debit wording is detected");
});

test("seylan, ndb, boc: dining pages", () => {
  const seylan = bySlug("seylan").parseFixture(fixture("seylan.html"));
  assert.equal(seylan.length, 15);
  assert.ok(seylan.some((o) => o.title === "25% Off on Total Bill at Street Burger" && o.banks[0].cardType === "credit"));
  const ndb = bySlug("ndb").parseFixture(fixture("ndb.html"));
  assert.equal(ndb.length, 7);
  assert.ok(ndb.every((o) => o.expiresAt === "2026-12-31T23:59:00+05:30"));
  const boc = bySlug("boc").parseFixture(fixture("boc.html"));
  assert.ok(boc.some((o) => o.merchantName === "Mama Roma Cafe & Restaurant" && o.discountPercent === 20));
});

test("parse helpers", () => {
  assert.equal(parseValidTill("Till December 31, 2026"), "2026-12-31T23:59:00+05:30");
  assert.equal(cardTypeFrom("Enjoy 20% OFF with BOC Credit Cards & 10% OFF with BOC Debit Cards"), "credit_debit");
  assert.equal(cardTypeFrom("25% Savings", "credit"), "credit");
  assert.equal(parsePrice("+  Rs. 3,990"), 3990);
  assert.equal(parsePercent("Up to 30% Off"), 30);
  assert.equal(detectDealType("Buy 1 MP & Get 1 Cheesy Garlic Toast Free"), "bogo");
  assert.equal(detectDealType("Get 20% OFF on Classic Pan Pizzas"), "percentage_off");
  assert.equal(parseValidTill("every Friday from 30th October to 25th December 2026"), "2026-12-25T23:59:00+05:30");
  assert.equal(tidyTitle("8PCS H&C BUCKET+ZESTY FULL CHICKEN"), "8 Pcs H&C Bucket + Zesty Full Chicken");
});

test("keells: offer price from the promotion, biggest discounts first", () => {
  const offers = bySlug("keells").parseFixture(fixture("keells.json"));
  const flora = offers.find((o) => o.externalId === "keells-5654");
  assert.ok(flora, "expected the Flora tissue box");
  assert.equal(flora.originalPrice, 475);
  assert.equal(flora.offerPrice, 403);
  assert.equal(flora.discountPercent, 15);
  assert.equal(flora.brandSlug, "keells");
  assert.equal(flora.sourceUrl, "https://www.keellssuper.com/productDetail?itemcode=5654");
  assert.ok(flora.imageUrl!.startsWith("https://essstr.blob.core.windows.net/"));
  assert.ok(offers.every((o) => o.offerPrice! < o.originalPrice!));
  for (let i = 1; i < offers.length; i++) assert.ok((offers[i - 1].discountPercent ?? 0) >= (offers[i].discountPercent ?? 0));
});

test("cargills: only items below the normal price, absolute links", () => {
  const offers = bySlug("cargills").parseFixture(fixture("cargills.json"));
  const biscuit = offers.find((o) => o.externalId === "cargills-SC10330");
  assert.ok(biscuit, "expected Maliban Chocolate Cream Biscuit");
  assert.equal(biscuit.offerPrice, 360);
  assert.equal(biscuit.originalPrice, 480);
  assert.equal(biscuit.discountPercent, 25);
  assert.match(biscuit.title, /400g$/);
  assert.ok(biscuit.imageUrl!.startsWith("https://cargillsonline.com/VendorItems/"));
  assert.ok(biscuit.sourceUrl.startsWith("https://cargillsonline.com/ProductDetails/Deals-of-the-Month/Maliban-Chocolate-Cream-Biscuit?ID="));
  assert.ok(offers.every((o) => o.offerPrice! < o.originalPrice!));
});

test("cargills: category pages and the empty-site placeholder", () => {
  // Several category pages arrive as separate lists; "No Products Found" rows are ignored.
  const placeholder = { ItemName: "No Products Found", Id: 0, SKUCODE: null, Price: null, Mrp: null };
  const item = (sku: string, price: string, mrp: string) => ({ ItemName: `Item ${sku}`, SKUCODE: sku, Price: price, Mrp: mrp, DiscountAmount: null, EnId: sku, UnitSize: null, UOM: null, WebImage: null, ItemImage: null });
  const raw = JSON.stringify([[placeholder], [item("A1", "90.00", "100.00"), item("A2", "100.00", "100.00")], [item("A1", "90.00", "100.00")]]);
  const offers = bySlug("cargills").parseFixture(raw);
  assert.deepEqual(offers.map((o) => o.externalId), ["cargills-A1"], "only discounted, once each");
  assert.equal(bySlug("cargills").parseFixture(JSON.stringify([[placeholder]])).length, 0);
});

test("supermarket aisles from the stores' own category codes", async () => {
  const { keellsCategory, cargillsCategory } = await import("../lib/categories");
  assert.equal(keellsCategory("B", "B0H", "Watawala Tea 200g"), "drinks");
  assert.equal(keellsCategory("B", "B0G", "Ambewela Non-Fat Milk 1L"), "dairy");
  assert.equal(keellsCategory("G", "GBS", "Munchee Chocolate Chip Cookies 100g"), "snacks");
  assert.equal(keellsCategory("H", "H2L", "Vim Liquid Refill Pouch 500ml"), "household");
  assert.equal(keellsCategory("H", "H2A", "Pears Baby Cream 300ml"), "baby", "the name wins for baby items");
  assert.equal(keellsCategory("H", "H2H", "Friends Adult Diaper Medium 10S"), "personal");
  assert.equal(keellsCategory("Z", "Z99", "Bairaha Chicken Sausage 500g"), "meat", "unknown codes fall back to the name");
  assert.equal(cargillsCategory("SC", "Maliban Chocolate Cream Biscuit"), "snacks");
  assert.equal(cargillsCategory("HB", "Lux Magical Orchid Bodywash"), "personal");
  assert.equal(cargillsCategory("ST", "Atlas Drawing Book"), "other");
  const keells = bySlug("keells").parseFixture(fixture("keells.json"));
  const cargills = bySlug("cargills").parseFixture(fixture("cargills.json"));
  assert.ok([...keells, ...cargills].every((o) => o.category), "every store item gets an aisle");
  assert.ok(!keells.some((o) => o.title.includes("<(>")), "Keells' escaped & is cleaned");
});
