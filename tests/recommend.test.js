import { test } from "node:test";
import assert from "node:assert/strict";
import { recommend, kindredMismatch, kindredMatcher } from "../app/engine/recommend.js";
import { assessBracket } from "../app/engine/bracket.js";
import { assignRoles } from "../app/engine/roles.js";
import { norm } from "../app/engine/text.js";
import { recSetup, card, CREATURE_TYPES } from "./helpers.js";

const S = { wyleth: await recSetup("wyleth"), lathril: await recSetup("lathril") };
const run = (id, goal, extra = {}) => recommend({ goal, ...S[id], ...extra });
const names = l => l.map(x => x.name);

test("REC-01: each goal gives a different answer", () => {
  for (const id of ["wyleth", "lathril"]){
    const improve = names(run(id, { id: "improve" }).adds), up = names(run(id, { id: "bracket", target: 4 }).adds);
    const down = run(id, { id: "bracket", target: 2 }), cuts = run(id, { id: "cuts" });
    assert.ok(improve.length >= 5 && up.length >= 5, id);
    assert.notDeepEqual(improve, up, id + ": move up differs from improve");
    assert.ok(down.cuts.length >= 1 && cuts.adds.length === 0, id);
  }
});

test("REC-03: every suggestion is legal, on-color, new, and bracket-safe for its goal", () => {
  for (const id of ["wyleth", "lathril"]){
    const a = S[id].analysis, ci = new Set(a.legality.colorIdentity);
    const inDeck = new Set([...a.deck.commanders, ...a.deck.main].map(e => norm(e.name)));
    for (const goal of [{ id: "improve" }, { id: "gaps" }, { id: "style", styleId: a.style.styles[0].id }, { id: "bracket", target: 4 }, { id: "bracket", target: 2 }]){
      const r = run(id, goal);
      for (const add of r.adds){
        const c = S[id].candidates.get(add.name);
        assert.equal(c.legality, "legal", add.name);
        assert.ok(c.colorIdentity.every(x => ci.has(x)), add.name + " off-color");
        assert.ok(!inDeck.has(norm(add.name)), add.name + " already in deck");
        if (goal.id === "bracket" && goal.target < a.bracket.floor) assert.ok(add.bracketImpact.requires <= goal.target && !add.bracketImpact.gameChanger, add.name);
        else assert.ok(add.bracketImpact.raisesTo <= (goal.target || a.bracket.floor), goal.id + " " + add.name + " raises to " + add.bracketImpact.raisesTo);
      }
    }
  }
});

test("REC-03: budget filter", () => {
  const r = run("wyleth", { id: "improve" }, { budget: 1 });
  assert.ok(r.adds.length > 0);
  for (const a of r.adds) assert.ok(a.priceUsd == null || a.priceUsd <= 1, a.name + " $" + a.priceUsd);
});

test("REC-04: every add has a reason and a source; every cut a reason", () => {
  for (const id of ["wyleth", "lathril"]) for (const goal of [{ id: "improve" }, { id: "bracket", target: 4 }]){
    const r = run(id, goal);
    for (const a of r.adds){ assert.ok(a.reason.length > 10, a.name); assert.ok(["EDHREC", "Commander Spellbook", "Scryfall"].includes(a.source)); }
    for (const c of r.cuts) assert.ok(c.reason.length > 10, c.name);
  }
});

test("REC-05: kindred mismatch uses real creature types (no 'Equipped'/'Enchanted'/'Elve' false positives)", () => {
  const m = kindredMatcher(CREATURE_TYPES);
  assert.match(kindredMismatch(card("Elvish Archdruid"), new Map(), m) || "", /Elf payoff/);
  assert.equal(kindredMismatch(card("Elvish Archdruid"), new Map([["elf", 20]]), m), null);
  assert.equal(kindredMismatch(card("Avenger of Zendikar"), new Map(), m), null, "makes its own Plants");
  for (const id of ["wyleth", "lathril"]){
    const typeCounts = new Map();
    const { deck } = S[id].analysis; const cards = S[id].deckCards;
    for (const e of [...deck.commanders, ...deck.main]){ const c = cards.get(e.name); if (c && c.front.types.includes("creature")) for (const w of new Set(c.front.subtypeWords)) typeCounts.set(w, (typeCounts.get(w) || 0) + e.qty); }
    for (const e of deck.main){ const r = kindredMismatch(cards.get(e.name), typeCounts, m); if (r) assert.doesNotMatch(r, /Equipped|Enchanted|Green|Target|Elve /, e.name + ": " + r); }
  }
  assert.ok(!names(run("lathril", { id: "cuts" }).cuts).includes("Imperious Perfect"), "Elf lord isn't a cut in an Elf deck");
});

test("REC-06: applying the move-down swaps actually lands the deck in the target bracket", () => {
  for (const id of ["wyleth", "lathril"]){
    const s = S[id], r = run(id, { id: "bracket", target: 2 });
    const cut = new Set(r.swaps.map(x => norm(x.cut))), add = r.swaps.map(x => x.add);
    assert.equal(r.swaps.length, r.cuts.length, id + ": a replacement for every cut");
    const deck = { ...s.analysis.deck, main: [...s.analysis.deck.main.filter(e => !cut.has(norm(e.name))), ...add.map(name => ({ name, qty: 1 }))] };
    const cards = { get: n => s.deckCards.get(n) || s.candidates.get(n) };
    const roles = assignRoles([...deck.commanders, ...deck.main], cards, s.roleIndex);
    const sb = { ...s.analysis.bracket.spellbookEstimate, flags: {}, combos: [] };   // combos with a cut piece are gone
    const remaining = (s.analysis.bracket.twoCardCombos || []).filter(c => !c.cards.some(n => cut.has(norm(n))));
    sb.combos = remaining.map(c => ({ cards: c.cards, produces: c.produces, twoCard: c.twoCard, bracketTag: null }));
    const b = assessBracket({ deck, cards, roles, spellbook: sb, rules: s.rules });
    assert.ok(b.floor <= 2, id + " still at " + b.floor + ": " + JSON.stringify(b.reasons));
    assert.equal(deck.commanders.length + deck.main.reduce((t, e) => t + e.qty, 0), 100, "still 100 cards");
  }
});

test("REC-07: swaps are one-for-one with distinct cards", () => {
  for (const id of ["wyleth", "lathril"]){
    const r = run(id, { id: "improve" });
    assert.ok(r.swaps.length >= 3, id);
    assert.equal(new Set(r.swaps.map(x => x.cut)).size, r.swaps.length);
    assert.equal(new Set(r.swaps.map(x => x.add)).size, r.swaps.length);
  }
});

test("move up respects the target's Game Changer cap", () => {
  const r = run("lathril", { id: "bracket", target: 3 });   // already 3 GCs = cap
  assert.ok(!r.adds.some(a => a.bracketImpact.gameChanger), "no 4th Game Changer for a Bracket 3 target");
});

test("gaps goal only suggests cards that fill a short role", () => {
  const r = run("wyleth", { id: "gaps" });
  assert.ok(r.gaps.includes("draw"));
  for (const a of r.adds) assert.ok(a.reason.includes("the deck is short"), a.name);
});
