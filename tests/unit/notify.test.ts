/**
 * Push notification planning: who gets told about which new card offers.
 * Run: npm run test:unit
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { planNotifications, type NewOffer } from "../../scraper/lib/notify";

const offer = (id: string, banks: NewOffer["banks"], merchant: string | null = null): NewOffer => ({
  id,
  title: `${id} 20% off`,
  merchant,
  banks,
});

const devices = [
  { token: "ExponentPushToken[a1]", user_id: "alice" },
  { token: "ExponentPushToken[a2]", user_id: "alice" },
  { token: "ExponentPushToken[b1]", user_id: "bob" },
  { token: "ExponentPushToken[c1]", user_id: "carol" },
];

test("only users whose cards match get a notification, on all their phones", () => {
  const offers = [offer("o1", [{ slug: "hnb", card_type: "credit" }], "Pizza Hut")];
  const profiles = [
    { id: "alice", my_cards: [{ bank: "hnb", card: "credit" }] },
    { id: "bob", my_cards: [{ bank: "hnb", card: "debit" }] }, // wrong card type
    { id: "carol", my_cards: [] }, // no cards
  ];

  const msgs = planNotifications(offers, devices, profiles);

  assert.equal(msgs.length, 1);
  assert.deepEqual(msgs[0].to, ["ExponentPushToken[a1]", "ExponentPushToken[a2]"]);
  assert.equal(msgs[0].title, "💳 New HNB card offer");
  assert.equal(msgs[0].body, "Pizza Hut: o1 20% off");
  assert.deepEqual(msgs[0].data, { url: "/deal/o1" });
});

test("credit & debit offers match either card", () => {
  const offers = [offer("o1", [{ slug: "boc", card_type: "credit_debit" }])];
  const profiles = [{ id: "bob", my_cards: [{ bank: "boc", card: "debit" }] }];

  assert.equal(planNotifications(offers, devices, profiles).length, 1);
});

test("several new offers become one summary notification per user", () => {
  const offers = [
    offer("o1", [{ slug: "ntb", card_type: "credit" }], "KFC"),
    offer("o2", [{ slug: "ntb", card_type: "credit" }], "Keells"),
    offer("o3", [{ slug: "ntb", card_type: "credit" }], "Domino's"),
    offer("o4", [{ slug: "hnb", card_type: "credit" }], "Cargills"), // not alice's bank
  ];
  const profiles = [{ id: "alice", my_cards: [{ bank: "ntb", card: "credit" }] }];

  const msgs = planNotifications(offers, devices, profiles);

  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].title, "💳 3 new offers for your cards");
  assert.equal(msgs[0].body, "KFC · Keells and 1 more");
  assert.equal(msgs[0].data.url, "/banks?mine=1");
});

test("users without a phone, or bad my_cards data, are skipped", () => {
  const offers = [offer("o1", [{ slug: "hnb", card_type: "credit" }])];
  const profiles = [
    { id: "dave", my_cards: [{ bank: "hnb", card: "credit" }] }, // no push token
    { id: "alice", my_cards: "nonsense" },
    { id: "bob", my_cards: [{ bank: "hnb" }] },
  ];

  assert.deepEqual(planNotifications(offers, devices, profiles), []);
});

test("nothing new means nothing sent", () => {
  assert.deepEqual(planNotifications([], devices, [{ id: "alice", my_cards: [{ bank: "hnb", card: "credit" }] }]), []);
});
