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
