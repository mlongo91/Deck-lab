import { readFileSync } from "node:fs";
import { normalizeCard, indexCards } from "../app/engine/card.js";
export const fixture = p => readFileSync(new URL("./fixtures/" + p, import.meta.url), "utf8");
const RAW = JSON.parse(fixture("scryfall/cards.json")).cards;
export const CARDS = indexCards(RAW.map(normalizeCard));
export const card = name => { const c = CARDS.get(name); if (!c) throw new Error("fixture card missing: " + name); return c; };
/** Build a DeckList quickly: commanders + main entries; pads with basics to reach `size` if given. */
export function deckOf({ commanders = [], main = [], pad = null, size = 100 }){
  const d = { commanders: commanders.map(name => ({ name, qty: 1 })), companion: null, main: main.map(m => typeof m === "string" ? { name: m, qty: 1 } : m), excluded: [], unparsed: [], source: { kind: "test" } };
  if (pad){ const n = size - d.commanders.length - d.main.reduce((s, e) => s + e.qty, 0); if (n > 0) d.main.push({ name: pad, qty: n }); }
  return d;
}

/** Load a reference deck snapshot (tests/fixtures/decks/<id>.json): {deck, cards, spellbook}. */
export function deckFixture(id){
  const f = JSON.parse(fixture("decks/" + id + ".json"));
  return { deck: f.deck, cards: indexCards(f.cards.map(normalizeCard)), spellbook: f.spellbook, edhrec: f.edhrec || null };
}
export const ROLES_JSON = JSON.parse(readFileSync(new URL("../app/data/roles.json", import.meta.url), "utf8"));
export const BRACKETS = JSON.parse(readFileSync(new URL("../app/data/brackets.json", import.meta.url), "utf8"));
export const STYLES = JSON.parse(readFileSync(new URL("../app/data/styles.json", import.meta.url), "utf8"));
export const RECSET = JSON.parse(readFileSync(new URL("../app/data/recommend.json", import.meta.url), "utf8"));
/** Full analysis + recommendation inputs for a reference deck fixture. */
export async function recSetup(id){
  const { roleIndex } = await import("../app/engine/roles.js");
  const { analyze } = await import("../app/engine/analyze.js");
  const f = JSON.parse(fixture("decks/" + id + ".json"));
  const cards = indexCards(f.cards.map(normalizeCard));
  const candidates = indexCards(f.candidates.map(normalizeCard));
  const ri = roleIndex(ROLES_JSON);
  const analysis = analyze({ deck: f.deck, cards, roleIndex: ri, spellbook: f.spellbook.estimate, bracketRules: BRACKETS, styleCatalog: STYLES, edhrec: f.edhrec });
  return { analysis, deckCards: cards, candidates, roleIndex: ri, edhrec: f.edhrec, almostCombos: f.spellbook.combos.almost, rules: BRACKETS, settings: RECSET, catalog: STYLES, creatureTypes: CREATURE_TYPES };
}
export const CREATURE_TYPES = JSON.parse(readFileSync(new URL("../app/data/creature-types.json", import.meta.url), "utf8")).types;
