// Commander Spellbook adapter (live API; no CORS issue in the native app). Returns plain data.
//   estimateBracket(deck) → {tag, flags:{normName:{gameChanger, massLandDenial, extraTurn}}, combos:[Combo]}
//   findMyCombos(deck)    → {included:[Combo], almost:[Combo & {missing:[name]}]}
// Combo = {id, cards:[name], produces:[feature], bracketTag, mvNeeded, twoCard:'definitely'|'arguably'|null}

import { request, throttle, HttpError } from "./http.js";
import { norm } from "../engine/text.js";
import { DAY } from "./cache.js";

export const SPELLBOOK = "https://backend.commanderspellbook.com";
const gate = throttle(300);

export const toPayload = deck => ({
  commanders: deck.commanders.map(e => ({ card: e.name, quantity: 1 })),
  main: deck.main.map(e => ({ card: e.name, quantity: e.qty }))
});

const comboOf = v => ({
  id: v.id,
  cards: (v.uses || []).map(u => u.card && u.card.name).filter(Boolean),
  produces: (v.produces || []).map(p => p.feature && p.feature.name).filter(Boolean),
  bracketTag: v.bracketTag || null,
  mvNeeded: v.manaValueNeeded ?? null,
  popularity: v.popularity ?? null,
  description: v.description || ""
});

async function post(path, deck, opts){
  const key = "sb:" + path + ":" + norm(JSON.stringify(toPayload(deck)));
  const run = async () => {
    const r = await gate(() => request(SPELLBOOK + path, { json: toPayload(deck), fetchImpl: opts.fetchImpl, timeoutMs: 30000 }));
    if (!r.ok) throw new HttpError(r.status, SPELLBOOK + path);
    return r.data;
  };
  return opts.cache ? opts.cache.wrap(key, DAY, run) : run();
}

export async function estimateBracket(deck, opts = {}){
  const d = await post("/estimate-bracket", deck, opts);
  const flags = {};
  for (const c of d.cards || []) flags[norm(c.card.name)] = { gameChanger: !!c.gameChanger, massLandDenial: !!c.massLandDenial, extraTurn: !!c.extraTurn };
  const combos = (d.combos || []).map(x => ({ ...comboOf(x.combo),
    twoCard: x.definitelyTwoCard ? "definitely" : x.arguablyTwoCard ? "arguably" : null,
    relevant: !!x.relevant, lock: !!x.lock, extraTurn: !!x.extraTurn, massLandDenial: !!x.massLandDenial }));
  return { tag: d.bracketTag || null, flags, combos };
}

export async function findMyCombos(deck, opts = {}){
  const d = await post("/find-my-combos", deck, opts);
  const res = d.results || {};
  const have = new Set([...deck.commanders, ...deck.main].map(e => norm(e.name)));
  const withMissing = v => { const c = comboOf(v); return { ...c, missing: c.cards.filter(n => !have.has(norm(n))) }; };
  return { included: (res.included || []).map(comboOf), almost: (res.almostIncluded || []).map(withMissing) };
}
