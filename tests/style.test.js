import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { normalizeCard, indexCards } from "../app/engine/card.js";
import { roleIndex, assignRoles } from "../app/engine/roles.js";
import { assessStyles, winningCombos } from "../app/engine/style.js";
import { analyze } from "../app/engine/analyze.js";
import { commanderSlug, parseEdhrec } from "../app/sources/edhrec.js";
import { ROLES_JSON, BRACKETS, STYLES, deckFixture } from "./helpers.js";

const idx = roleIndex(ROLES_JSON);
const full = (id, useEdhrec = true) => { const f = deckFixture(id); return analyze({ deck: f.deck, cards: f.cards, roleIndex: idx, spellbook: f.spellbook.estimate, bracketRules: BRACKETS, styleCatalog: STYLES, edhrec: useEdhrec ? f.edhrec : null }); };

test("STY-05: owner's Wyleth → Voltron (high), with equipment as evidence", () => {
  for (const useE of [true, false]){
    const s = full("wyleth", useE).style.styles;
    assert.equal(s[0].id, "voltron"); assert.equal(s[0].confidence, "high");
    assert.ok(s[0].evidence.length >= 4);
  }
});

test("STY-04/05: owner's Lathril → Kindred (Elves) first, Go-wide second", () => {
  for (const useE of [true, false]){
    const s = full("lathril", useE).style.styles;
    assert.equal(s[0].id, "kindred"); assert.equal(s[0].type, "Elf"); assert.match(s[0].name, /Elves/);
    assert.equal(s[1].id, "go-wide");
  }
});

test("STY-01 validation on 18 EDHREC average decks, deck evidence only (no EDHREC prior)", () => {
  const dir = new URL("./fixtures/average/", import.meta.url);
  let top1 = 0, n = 0; const misses = [];
  for (const f of readdirSync(dir)){
    const fx = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
    const cards = indexCards(fx.cards.map(normalizeCard));
    const entries = [...fx.deck.commanders, ...fx.deck.main];
    const r = assessStyles({ entries, cards, roles: assignRoles(entries, cards, idx), commanders: fx.deck.commanders.map(e => cards.get(e.name)).filter(Boolean),
      catalog: STYLES, edhrec: null, combos: winningCombos(fx.spellbookCombos).length });
    const ids = r.styles.map(s => s.id); n++;
    if (ids[0] === fx.expect) top1++;
    if (!ids.slice(0, 2).includes(fx.expect)) misses.push(fx.deck.commanders[0].name + " expected " + fx.expect + " got " + ids.join(","));
  }
  assert.equal(n, 18);
  assert.deepEqual(misses, [], "every expected style is in the top two");
  assert.ok(top1 >= 13, "top-1 accuracy regressed: " + top1 + "/" + n);
});

test("styles are labelled and bounded", () => {
  for (const s of full("lathril").style.styles){
    assert.ok(s.score >= 0 && s.score <= 1); assert.ok(["high", "medium", "low"].includes(s.confidence)); assert.ok(s.describe);
  }
});

test("EDHREC slug and parser", () => {
  assert.equal(commanderSlug(["Lathril, Blade of the Elves"]), "lathril-blade-of-the-elves");
  assert.equal(commanderSlug(["Sythis, Harvest's Hand"]), "sythis-harvests-hand");
  assert.equal(commanderSlug(["Thrasios, Triton Hero", "Tymna the Weaver"]), commanderSlug(["Tymna the Weaver", "Thrasios, Triton Hero"]));
  assert.equal(commanderSlug(["Esika, God of the Tree // The Prismatic Bridge"]), "esika-god-of-the-tree");
  const e = deckFixture("lathril").edhrec;
  assert.equal(e.themes[0].slug, "elves"); assert.ok(e.cards.length > 200); assert.ok(e.numDecks > 1000);
  assert.ok(e.cards.every(c => c.inclusion == null || (c.inclusion > 0 && c.inclusion <= 1)));
});

test("EDHREC themes alone never name a style (needs deck evidence)", () => {
  const f = deckFixture("lathril");
  const deck = { ...f.deck, main: [{ name: "Forest", qty: 99 }] };
  const a = analyze({ deck, cards: f.cards, roleIndex: idx, spellbook: null, bracketRules: BRACKETS, styleCatalog: STYLES, edhrec: f.edhrec });
  assert.deepEqual(a.style.styles, []);
});
