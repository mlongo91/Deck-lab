import { test } from "node:test";
import assert from "node:assert/strict";
import { detectSource, archidektToDeck, importText, ImportError, assertLooksLikeDeck } from "../app/engine/importers.js";
import { deckSize } from "../app/engine/parse.js";
import { fixture } from "./helpers.js";

test("Archidekt fixture (owner's deck 6182278): 100 cards, Lathril", () => {
  const d = archidektToDeck(JSON.parse(fixture("archidekt_6182278.min.json")));
  assert.deepEqual(d.commanders.map(c => c.name), ["Lathril, Blade of the Elves"]);
  assert.equal(deckSize(d), 100);
  assert.ok(d.main.some(e => e.name === "Darkbore Pathway // Slitherbore Pathway"));
});

test("Archidekt partners, maybeboard by primary category, deleted, companion", () => {
  const d = archidektToDeck({ id: 1, private: false,
    categories: [{ name: "Commander", includedInDeck: true, isPremier: true }, { name: "Ramp", includedInDeck: true }, { name: "Maybeboard", includedInDeck: false }],
    cards: [
      { quantity: 1, categories: ["Commander"], card: { oracleCard: { name: "Tymna the Weaver" } } },
      { quantity: 1, categories: ["Commander"], card: { oracleCard: { name: "Thrasios, Triton Hero" } } },
      { quantity: 1, categories: ["Ramp"], card: { oracleCard: { name: "Sol Ring" } } },
      { quantity: 1, categories: ["Maybeboard"], card: { oracleCard: { name: "Mana Crypt" } } },
      { quantity: 1, categories: ["Ramp"], deletedAt: "2026-01-01", card: { oracleCard: { name: "Mana Vault" } } },
      { quantity: 1, categories: ["Ramp", "Maybeboard"], card: { oracleCard: { name: "Arcane Signet" } } },
      { quantity: 1, categories: [], companion: true, card: { oracleCard: { name: "Lurrus of the Dream-Den" } } }
    ] });
  assert.deepEqual(d.commanders.map(c => c.name), ["Tymna the Weaver", "Thrasios, Triton Hero"]);
  assert.deepEqual(d.main.map(c => c.name), ["Sol Ring", "Arcane Signet"]);
  assert.deepEqual(d.excluded.map(c => c.name), ["Mana Crypt"]);
  assert.equal(d.companion.name, "Lurrus of the Dream-Den");
});

test("Archidekt errors are typed", () => {
  assert.throws(() => archidektToDeck({ private: true, cards: [] }), e => e instanceof ImportError && e.code === "private");
  assert.throws(() => archidektToDeck({ detail: "Not found" }), e => e.code === "bad-response");
});

test("detectSource", () => {
  assert.deepEqual(detectSource("https://archidekt.com/decks/6182278/golgari_elf_tribal"), { kind: "archidekt", id: "6182278" });
  assert.equal(detectSource(" https://www.archidekt.com/decks/42 ").id, "42");
  assert.equal(detectSource("https://moxfield.com/decks/7HGwyHiwzE27ue2Jadlwdg").kind, "moxfield");
  assert.equal(detectSource("https://example.com/x").kind, "unsupported-link");
  assert.equal(detectSource("1 Sol Ring\nhttps://archidekt.com/decks/1").kind, "text");
  assert.equal(detectSource("   ").kind, "empty");
});

test("importText rejects input with no cards", () => {
  assert.throws(() => importText("----\n"), e => e.code === "no-cards");
});

test("T-06: a text file that isn't a decklist is rejected with a clear message", () => {
  assert.throws(() => assertLooksLikeDeck(["Milk", "Eggs", "Bread"], ["Milk", "Eggs", "Bread"]), e => e.code === "not-a-deck" && /any of the card names/.test(e.message));
  assert.throws(() => assertLooksLikeDeck(["Sol Ring", "Milk", "Eggs", "Bread"], ["Milk", "Eggs", "Bread"]), e => /most/.test(e.message));
  assert.doesNotThrow(() => assertLooksLikeDeck(["Sol Ring", "Llanowar Elves", "Typo Card"], ["Typo Card"]), "a few typos are fine");
  assert.doesNotThrow(() => assertLooksLikeDeck(["Sol Ring"], []));
});
