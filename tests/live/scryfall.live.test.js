// Live contract tests: hit real Scryfall. Run with `npm run test:live` (needs network).
import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchCards } from "../../app/sources/scryfall.js";
import { createCache, memoryStore } from "../../app/sources/cache.js";
import { parseDeckText } from "../../app/engine/parse.js";
import { archidektToDeck } from "../../app/engine/importers.js";
import { analyze } from "../../app/engine/analyze.js";
import { fixture } from "../helpers.js";

const namesOf = d => [...d.commanders, ...d.main].map(e => e.name);

test("owner's Wyleth deck (Moxfield download): every card resolves, deck is legal", async () => {
  const deck = parseDeckText(fixture("moxfield_wyleth_download.txt"));
  const { cards, notFound } = await fetchCards(namesOf(deck));
  assert.deepEqual(notFound, []);
  assert.equal(cards.get("Wear // Tear").name, "Wear // Tear");
  assert.equal(cards.get("Response // Resurgence").name, "Response // Resurgence");
  const { legality } = analyze({ deck, cards });
  assert.deepEqual(legality.issues.filter(i => i.severity === "error"), []);
  assert.deepEqual(legality.colorIdentity.sort(), ["R", "W"]);
});

test("owner's Lathril deck (Archidekt): every card resolves, deck is legal", async () => {
  const deck = archidektToDeck(JSON.parse(fixture("archidekt_6182278.min.json")));
  const { cards, notFound } = await fetchCards(namesOf(deck));
  assert.deepEqual(notFound, []);
  const { legality } = analyze({ deck, cards });
  assert.deepEqual(legality.issues.filter(i => i.severity === "error"), []);
  assert.deepEqual(legality.colorIdentity.sort(), ["B", "G"]);
});

test("cache: second lookup makes no network calls", async () => {
  const cache = createCache(memoryStore());
  let calls = 0;
  const counting = (...a) => { calls++; return fetch(...a); };
  await fetchCards(["Sol Ring", "Wear // Tear"], { cache, fetchImpl: counting });
  const first = calls;
  const { cards } = await fetchCards(["Sol Ring", "Wear // Tear"], { cache, fetchImpl: counting });
  assert.equal(calls, first);
  assert.equal(cards.get("Sol Ring").name, "Sol Ring");
});

test("loose spellings fall back to fuzzy matching; nonsense is reported", async () => {
  // Scryfall's fuzzy match fixes punctuation/case/partial names, not transposed letters ("Sol Rnig" → 404).
  const { cards, notFound } = await fetchCards(["Atraxa Praetors Voice", "lathril blade of the elves", "Zzzzqqq Notacard"]);
  assert.equal(cards.get("Atraxa Praetors Voice").name, "Atraxa, Praetors' Voice");
  assert.equal(cards.get("lathril blade of the elves").name, "Lathril, Blade of the Elves");
  assert.deepEqual(notFound, ["Zzzzqqq Notacard"]);
});
