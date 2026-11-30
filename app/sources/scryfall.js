// Scryfall adapter: resolve deck names to normalized Cards (C-CARD-01).
// Batches /cards/collection (75 identifiers per request), then fuzzy-matches leftovers one by one.
// Raw card JSON is cached for 7 days by name.

import { request, throttle, HttpError } from "./http.js";
import { normalizeCard, indexCards } from "../engine/card.js";
import { norm } from "../engine/text.js";
import { DAY } from "./cache.js";

export const SCRYFALL = "https://api.scryfall.com";
const gate = throttle(110);

/** /cards/collection matches front-face names only: "Wear // Tear" is not found, "Wear" is (E-08). */
export const frontName = name => name.split(" // ")[0].trim();

/**
 * @param {string[]} names
 * @param {{cache?:object, fetchImpl?:Function, onProgress?:(done:number,total:number)=>void}} opts
 * @returns {{cards: ReturnType<typeof indexCards>, notFound: string[]}}
 */
export async function fetchCards(names, opts = {}){
  const unique = [...new Map(names.map(n => [norm(n), n])).values()];
  const found = new Map();               // norm(requested name) → raw
  const todo = [];
  for (const n of unique){
    const hit = opts.cache ? await opts.cache.get("sf:" + norm(n)) : null;
    if (hit) found.set(norm(n), hit); else todo.push(n);
  }
  const misses = [];
  for (let i = 0; i < todo.length; i += 75){
    const chunk = todo.slice(i, i + 75);
    opts.onProgress && opts.onProgress(found.size, unique.length);
    const r = await gate(() => request(SCRYFALL + "/cards/collection", { json: { identifiers: chunk.map(name => ({ name: frontName(name) })) }, fetchImpl: opts.fetchImpl }));
    if (!r.ok) throw new HttpError(r.status, SCRYFALL + "/cards/collection");
    const byName = new Map();
    for (const raw of r.data.data || []){
      byName.set(norm(raw.name), raw);
      for (const f of raw.card_faces || []) byName.set(norm(f.name), raw);
    }
    for (const n of chunk){
      const raw = byName.get(norm(n));
      if (raw) found.set(norm(n), raw); else misses.push(n);
    }
  }
  const notFound = [];
  for (const n of misses){
    const r = await gate(() => request(SCRYFALL + "/cards/named?fuzzy=" + encodeURIComponent(n), { fetchImpl: opts.fetchImpl }));
    if (r.ok && r.data && r.data.object === "card") found.set(norm(n), r.data); else notFound.push(n);
  }
  if (opts.cache) for (const [k, raw] of found) await opts.cache.set("sf:" + k, raw, 7 * DAY);
  opts.onProgress && opts.onProgress(unique.length, unique.length);

  // Index by requested name too, so "Wear/Tear" or a typo still maps to the card the user meant.
  const cards = [...new Map([...found.values()].map(raw => [raw.id || raw.name, normalizeCard(raw)])).values()];
  const index = indexCards(cards);
  const requested = new Map([...found].map(([k, raw]) => [k, index.get(raw.name)]));
  return { cards: { get: name => requested.get(norm(name)) || index.get(name), all: cards }, notFound };
}
