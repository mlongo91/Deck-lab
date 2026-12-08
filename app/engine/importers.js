// Input routing and site-specific converters. Pure; the network fetch lives in app/sources/.
// Every importer returns a DeckList (contract C-DECK-01).

import { canonicalSlashes } from "./text.js";
import { parseDeckText } from "./parse.js";

export const MOXFIELD_GUIDE =
  "Moxfield links can’t be read by other apps, so import the deck’s text instead: in Moxfield, open the deck → " +
  "More → Export → Copy for Moxfield. Then come back here and tap Paste from clipboard.";

/** Work out what the user gave us: plain text, or a link to a known site. */
export function detectSource(input){
  const t = (input || "").trim();
  if (!t) return { kind: "empty" };
  if (/\n/.test(t) || !/^https?:\/\//i.test(t)) return { kind: "text" };
  let m = t.match(/^https?:\/\/(?:www\.)?archidekt\.com\/(?:api\/)?decks\/(\d+)/i);
  if (m) return { kind: "archidekt", id: m[1] };
  if (/^https?:\/\/(?:www\.)?moxfield\.com\/decks\//i.test(t)) return { kind: "moxfield" };
  return { kind: "unsupported-link", url: t };
}

export class ImportError extends Error {
  constructor(code, message){ super(message); this.code = code; }
}

/** Archidekt deck JSON → DeckList (contract C-ARCH-01). */
export function archidektToDeck(d){
  if (!d || !Array.isArray(d.cards)) throw new ImportError("bad-response", "Archidekt returned something that isn’t a deck.");
  if (d.private) throw new ImportError("private", "That Archidekt deck is private. Make it public in Archidekt, or export it and paste the list.");
  const cats = Object.fromEntries((d.categories || []).map(c => [c.name, c]));
  const deck = { commanders: [], companion: null, main: [], excluded: [], unparsed: [], source: { kind: "archidekt", ref: String(d.id ?? "") } };
  for (const e of d.cards){
    if (e.deletedAt) continue;
    const raw = e.card && e.card.oracleCard && e.card.oracleCard.name;
    if (!raw || !(e.quantity > 0)) continue;
    const name = canonicalSlashes(raw);
    const ec = e.categories || [];
    if (ec.some(n => cats[n] && cats[n].isPremier)) { deck.commanders.push({ name, qty: 1 }); continue; }
    if (e.companion) { deck.companion = { name }; continue; }
    const primary = cats[ec[0]];
    if (primary && primary.includedInDeck === false) { deck.excluded.push({ name, qty: e.quantity, why: "category " + primary.name }); continue; }
    deck.main.push({ name, qty: e.quantity });
  }
  if (!deck.commanders.length && !deck.main.length) throw new ImportError("empty", "That Archidekt deck has no cards.");
  return deck;
}

/** Text input → DeckList, with a clear error for unusable input. Links are handled by the caller. */
export function importText(text){
  const deck = parseDeckText(text);
  if (!deck.commanders.length && !deck.main.length)
    throw new ImportError("no-cards", "No cards found. Lines should look like: 1 Sol Ring");
  return deck;
}

/** After the Scryfall lookup: reject input that isn't really a decklist (e.g. a random text file).
 *  Throws if no names were recognized, or fewer than half of them. */
export function assertLooksLikeDeck(names, notFound){
  const total = new Set(names).size, missing = new Set(notFound).size, known = total - missing;
  if (total && (known === 0 || known < total / 2)){
    const sample = [...new Set(notFound)].slice(0, 4).join(", ");
    throw new ImportError("not-a-deck", "This doesn’t look like a decklist: Scryfall didn’t recognize " + (known === 0 ? "any" : "most") + " of the card names (" + sample + (missing > 4 ? ", …" : "") + ").");
  }
}
