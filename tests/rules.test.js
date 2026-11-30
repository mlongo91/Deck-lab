import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLegality, eligibleCommander, partnerPair } from "../app/engine/rules.js";
import { CARDS, card, deckOf } from "./helpers.js";

const codes = r => r.issues.filter(i => i.severity === "error").map(i => i.code);
const legal = d => checkLegality(d, CARDS);

test("903.3: commander eligibility by front face", () => {
  assert.ok(eligibleCommander(card("Lathril, Blade of the Elves")));
  assert.ok(eligibleCommander(card("Shorikai, Genesis Engine")), "legendary Vehicle");
  assert.ok(eligibleCommander(card("Hearthhull, the Worldseed")), "legendary Spacecraft with P/T");
  assert.ok(eligibleCommander(card("Daretti, Scrap Savant")), "'can be your commander' planeswalker");
  assert.ok(!eligibleCommander(card("Jace, the Mind Sculptor")), "ordinary planeswalker");
  assert.ok(!eligibleCommander(card("Westvale Abbey")), "R-DFC: only the back face is a legendary creature");
  assert.ok(!eligibleCommander(card("Llanowar Elves")));
});

test("702.124: partner variants", () => {
  assert.equal(partnerPair(card("Tymna the Weaver"), card("Thrasios, Triton Hero")).rule, "702.124h");
  assert.equal(partnerPair(card("Pir, Imaginative Rascal"), card("Toothy, Imaginary Friend")).rule, "702.124j");
  assert.equal(partnerPair(card("Joel, Resolute Survivor"), card("Ellie, Vengeful Hunter")).rule, "702.124i");
  assert.equal(partnerPair(card("Bjorna, Nightfall Alchemist"), card("Cecily, Haunted Mage")).rule, "702.124i");
  assert.equal(partnerPair(card("Wilson, Refined Grizzly"), card("Raised by Giants")).rule, "702.124k");
  assert.equal(partnerPair(card("Amy Pond"), card("The Thirteenth Doctor")).rule, "702.124m");
  assert.equal(partnerPair(card("Amy Pond"), card("Rory Williams")).rule, "702.124j");
  assert.ok(!partnerPair(card("Tymna the Weaver"), card("Pir, Imaginative Rascal")).ok, "702.124f: partner + partner with");
  assert.ok(!partnerPair(card("Tymna the Weaver"), card("Joel, Resolute Survivor")).ok, "partner + partner—Survivors");
  assert.ok(!partnerPair(card("Joel, Resolute Survivor"), card("Bjorna, Nightfall Alchemist")).ok, "different partner—[text]");
  assert.ok(!partnerPair(card("Lathril, Blade of the Elves"), card("Raised by Giants")).ok, "Background needs choose a Background");
});

test("R-BG: Background + choose a Background deck is legal (was rejected in build 18)", () => {
  const r = legal(deckOf({ commanders: ["Wilson, Refined Grizzly", "Raised by Giants"], pad: "Forest" }));
  assert.deepEqual(codes(r), []);
});

test("Background alone is not a legal commander", () => {
  assert.ok(codes(legal(deckOf({ commanders: ["Raised by Giants"], pad: "Plains" }))).includes("background-alone"));
});

test("903.5a: exactly 100", () => {
  assert.deepEqual(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], pad: "Forest" }))), []);
  assert.ok(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], pad: "Forest", size: 99 }))).includes("deck-size"));
  assert.ok(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], pad: "Forest", size: 101 }))).includes("deck-size"));
});

test("903.5b: singleton and its exceptions", () => {
  const base = { commanders: ["Lathril, Blade of the Elves"] };
  assert.ok(codes(legal(deckOf({ ...base, main: [{ name: "Llanowar Elves", qty: 2 }], pad: "Forest" }))).includes("singleton"));
  assert.ok(!codes(legal(deckOf({ ...base, main: [{ name: "Relentless Rats", qty: 30 }], pad: "Forest" }))).includes("singleton"));
  assert.ok(!codes(legal(deckOf({ ...base, main: [{ name: "Snow-Covered Forest", qty: 10 }], pad: "Forest" }))).includes("singleton"));
  // Seven Dwarves is red; use a red-friendly commander-free check via the limit message.
  const r = legal(deckOf({ commanders: ["Wyleth, Soul of Steel"], main: [{ name: "Seven Dwarves", qty: 8 }], pad: "Plains" }));
  assert.ok(r.issues.some(i => i.code === "singleton" && /up to 7/.test(i.message)));
  const ok7 = legal(deckOf({ commanders: ["Wyleth, Soul of Steel"], main: [{ name: "Seven Dwarves", qty: 7 }], pad: "Plains" }));
  assert.ok(!codes(ok7).includes("singleton"));
});

test("903.5c: color identity, including partner union and hybrid", () => {
  assert.ok(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], main: ["Counterspell"], pad: "Forest" }))).includes("color-identity"));
  assert.ok(!codes(legal(deckOf({ commanders: ["Tymna the Weaver", "Thrasios, Triton Hero"], main: ["Counterspell"], pad: "Forest" }))).includes("color-identity"));
  assert.ok(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], main: ["Kitchen Finks"], pad: "Forest" }))).includes("color-identity"), "hybrid W/G is still white");
});

test("banned list via Scryfall", () => {
  assert.ok(codes(legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], main: ["Mana Crypt"], pad: "Forest" }))).includes("banned"));
});

test("R-RB 903.5e: Seluma allows Angels of any identity and any basics", () => {
  const r = legal(deckOf({ commanders: ["Seluma, Light of Aysen"], main: ["Avacyn, Angel of Hope", "Baneslayer Angel", { name: "Swamp", qty: 5 }], pad: "Plains" }));
  assert.deepEqual(codes(r), []);
  const bad = legal(deckOf({ commanders: ["Seluma, Light of Aysen"], main: ["Counterspell"], pad: "Plains" }));
  assert.ok(codes(bad).includes("color-identity"), "non-Angels still checked");
});

test("903.5e: Grizzlegom allows any land; Maular allows big creatures", () => {
  assert.deepEqual(codes(legal(deckOf({ commanders: ["Grizzlegom, Hurloon Hero"], main: ["Westvale Abbey", { name: "Plains", qty: 3 }], pad: "Forest" }))), []);
  // Maular (green): creatures with mana value 7+ of any identity. Avacyn (W, MV 8) ok; Baneslayer (W, MV 5) not.
  assert.equal(card("Avacyn, Angel of Hope").cmc, 8);
  const big = legal(deckOf({ commanders: ["Maular, the Next Evolution"], main: ["Avacyn, Angel of Hope"], pad: "Forest" }));
  assert.ok(!codes(big).includes("color-identity"), JSON.stringify(big.issues));
  const small = legal(deckOf({ commanders: ["Maular, the Next Evolution"], main: ["Baneslayer Angel"], pad: "Forest" }));
  assert.ok(codes(small).includes("color-identity"));
});

test("903.5e: Tolabow allows one extra color for instants/sorceries only", () => {
  const one = legal(deckOf({ commanders: ["Tolabow, Loch Rascal"], main: ["Lightning Bolt", "Opt"], pad: "Plains" }));
  assert.ok(!codes(one).includes("color-identity"), JSON.stringify(one.issues));
  const two = legal(deckOf({ commanders: ["Tolabow, Loch Rascal"], main: ["Lightning Bolt", "Demonic Tutor"], pad: "Swamp" }));
  assert.ok(codes(two).includes("rulebreaker-extra-color"));
});

test("903.5e: Whtz removes the maximum deck size", () => {
  assert.ok(!codes(legal(deckOf({ commanders: ["Whtz, the Bibliophile"], pad: "Plains", size: 120 }))).includes("deck-size"));
  assert.ok(codes(legal(deckOf({ commanders: ["Whtz, the Bibliophile"], pad: "Plains", size: 99 }))).includes("deck-size"));
});

test("unknown cards and missing commander are reported", () => {
  const r = legal(deckOf({ commanders: [], main: ["Not A Real Card"], pad: "Forest" }));
  assert.ok(codes(r).includes("no-commander") && codes(r).includes("unknown-card"));
});

test("every issue cites a rule", () => {
  const r = legal(deckOf({ commanders: ["Lathril, Blade of the Elves"], main: ["Counterspell", "Mana Crypt", { name: "Llanowar Elves", qty: 2 }], pad: "Forest", size: 99 }));
  for (const i of r.issues) assert.ok(i.rule && i.rule.length, i.code);
});
