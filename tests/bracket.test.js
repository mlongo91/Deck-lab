import { test } from "node:test";
import assert from "node:assert/strict";
import { roleIndex, assignRoles } from "../app/engine/roles.js";
import { assessBracket } from "../app/engine/bracket.js";
import { analyze } from "../app/engine/analyze.js";
import { CARDS, ROLES_JSON, BRACKETS, deckFixture, deckOf } from "./helpers.js";
import { norm } from "../app/engine/text.js";

const idx = roleIndex(ROLES_JSON);
const sb = (combos = [], flags = {}) => ({ tag: null, flags, combos });
function bracketOf(main, spellbook = sb(), commanders = ["Atraxa, Praetors' Voice"]){
  const deck = deckOf({ commanders, main, pad: "Forest" });
  const roles = assignRoles([...deck.commanders, ...deck.main], CARDS, idx);
  return assessBracket({ deck, cards: CARDS, roles, spellbook, rules: BRACKETS });
}
const combo = (cards, extra = {}) => ({ id: "x", cards, produces: ["Win the game"], twoCard: "definitely", bracketTag: "S", mvNeeded: 0, ...extra });

test("casual deck is Bracket 1 (floor), with the intent caveat", () => {
  const b = bracketOf(["Cultivate", "Llanowar Elves"]);
  assert.equal(b.floor, 1); assert.ok(b.caveats.some(c => /intent/i.test(c)));
});

test("Game Changers: 1–3 → 3, 4+ → 4 (Scryfall flag)", () => {
  assert.equal(bracketOf(["Demonic Tutor"]).floor, 3);
  assert.equal(bracketOf(["Demonic Tutor", "Rhystic Study", "Smothering Tithe"]).floor, 3);
  const four = bracketOf(["Demonic Tutor", "Rhystic Study", "Smothering Tithe", "Cyclonic Rift"]);
  assert.equal(four.floor, 4); assert.equal(four.gameChangers.length, 4);
});

test("BRK-05: tutors alone no longer raise the bracket (WotC 21 Oct 2025)", () => {
  const b = bracketOf(["Demonic Consultation", "Cultivate"]);   // a tutor that isn't a Game Changer
  assert.ok(!b.reasons.some(r => /tutor/i.test(r.code)));
});

test("mass land denial → 4", () => {
  assert.equal(bracketOf(["Armageddon"]).floor, 4);
  assert.equal(bracketOf(["Blood Moon"], sb([], { [norm("Blood Moon")]: { massLandDenial: true } })).floor, 4, "Spellbook flag counts too");
});

test("extra turns: 1 → 2, 3 (chainable) → 4", () => {
  assert.equal(bracketOf(["Time Warp"]).floor, 2);
  assert.equal(bracketOf(["Time Warp", "Temporal Manipulation", "Capture of Jingzhou"]).floor, 4);
});

test("two-card infinites: cheap → 4, expensive → 3, 'R' rating → 4, non-infinite ignored", () => {
  assert.equal(bracketOf(["Thassa's Oracle", "Demonic Consultation"], sb([combo(["Thassa's Oracle", "Demonic Consultation"])])).floor, 4);
  assert.equal(bracketOf(["Exquisite Blood", "Sanguine Bond"], sb([combo(["Exquisite Blood", "Sanguine Bond"], { twoCard: "arguably", produces: ["Infinite lifeloss"] })])).floor, 3);
  assert.equal(bracketOf(["Kiki-Jiki, Mirror Breaker", "Zealous Conscripts"], sb([combo(["Kiki-Jiki, Mirror Breaker", "Zealous Conscripts"], { bracketTag: "R", produces: ["Infinite creature tokens with haste"] })])).floor, 4);
  assert.equal(bracketOf(["Cultivate"], sb([combo(["Cultivate", "Forest"], { produces: ["Ramp"] })])).floor, 1);
  // cheap but only "arguably" two-card → late (3), not early (4)
  const cheapArguably = bracketOf(["Sol Ring", "Opt"], sb([combo(["Sol Ring", "Opt"], { twoCard: "arguably", produces: ["Each opponent loses the game"] })]));
  assert.equal(cheapArguably.twoCardCombos[0].totalManaValue, 2);
  assert.equal(cheapArguably.floor, 3);
  const cheapDefinite = bracketOf(["Sol Ring", "Opt"], sb([combo(["Sol Ring", "Opt"], { twoCard: "definitely" })]));
  assert.equal(cheapDefinite.floor, 4);
});

test("offline: combos unchecked is stated, not hidden", () => {
  const deck = deckOf({ commanders: ["Atraxa, Praetors' Voice"], main: ["Cultivate"], pad: "Forest" });
  const roles = assignRoles(deck.main, CARDS, idx);
  const b = assessBracket({ deck, cards: CARDS, roles, spellbook: null, rules: BRACKETS });
  assert.equal(b.comboCheck, "unavailable"); assert.ok(b.caveats.some(c => /weren’t checked/.test(c)));
});

test("every reason names its cards; rules version recorded", () => {
  const b = bracketOf(["Demonic Tutor", "Armageddon", "Time Warp"]);
  for (const r of b.reasons) assert.ok(r.cards.length, r.code);
  assert.equal(b.rulesVersion, BRACKETS.version);
});

test("reference: owner's Wyleth → Bracket 3 (Kediss + Grafted Exoskeleton is only 'arguably' two-card, so late)", () => {
  const { deck, cards, spellbook } = deckFixture("wyleth");
  const a = analyze({ deck, cards, roleIndex: idx, spellbook: spellbook.estimate, bracketRules: BRACKETS });
  assert.equal(a.legality.ok, true);
  assert.equal(a.bracket.floor, 3);
  assert.deepEqual(a.bracket.gameChangers, ["Enlightened Tutor"]);
  assert.equal(a.bracket.twoCardCombos.length, 1); assert.equal(a.bracket.twoCardCombos[0].early, false);
});

test("reference: owner's Lathril → Bracket 3 with exactly 3 Game Changers", () => {
  const { deck, cards, spellbook } = deckFixture("lathril");
  const a = analyze({ deck, cards, roleIndex: idx, spellbook: spellbook.estimate, bracketRules: BRACKETS });
  assert.equal(a.bracket.floor, 3);
  assert.deepEqual([...a.bracket.gameChangers].sort(), ["Bolas's Citadel", "Demonic Tutor", "Seedborn Muse"]);
});
