// Tool (not a test): snapshot live data for the owner's reference decks, for offline tests.
// Run: NODE_USE_ENV_PROXY=1 node tests/tools_fetch_deck_fixtures.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { request } from "../app/sources/http.js";
import { parseDeckText } from "../app/engine/parse.js";
import { archidektToDeck } from "../app/engine/importers.js";
import { estimateBracket, findMyCombos } from "../app/sources/spellbook.js";
import { frontName } from "../app/sources/scryfall.js";
import { fetchCommanderPage } from "../app/sources/edhrec.js";

const fx = p => readFileSync(new URL("./fixtures/" + p, import.meta.url), "utf8");
const decks = {
  wyleth: parseDeckText(fx("moxfield_wyleth_download.txt")),
  lathril: archidektToDeck(JSON.parse(fx("archidekt_6182278.min.json")))
};
const keep = r => { const o = {}; for (const k of ["object","id","oracle_id","name","layout","type_line","oracle_text","mana_cost","cmc","power","toughness","color_identity","keywords","game_changer","edhrec_rank"]) if (r[k] !== undefined) o[k] = r[k];
  o.legalities = { commander: r.legalities.commander }; o.prices = { usd: r.prices && r.prices.usd };
  if (r.card_faces) o.card_faces = r.card_faces.map(f => ({ name:f.name, type_line:f.type_line, oracle_text:f.oracle_text, mana_cost:f.mana_cost, power:f.power, toughness:f.toughness })); return o; };
for (const [id, deck] of Object.entries(decks)){
  const names = [...deck.commanders, ...deck.main].map(e => e.name);
  const cards = [];
  for (let i = 0; i < names.length; i += 75){
    const r = await request("https://api.scryfall.com/cards/collection", { json: { identifiers: names.slice(i, i + 75).map(n => ({ name: frontName(n) })) } });
    cards.push(...r.data.data.map(keep)); if (r.data.not_found.length) console.log(id, "not found", r.data.not_found);
    await new Promise(r => setTimeout(r, 150));
  }
  const estimate = await estimateBracket(deck);
  const combos = await findMyCombos(deck);
  const edhrec = await fetchCommanderPage(deck.commanders.map(e => e.name));
  // Candidate pool for recommendation tests: EDHREC cards + missing combo pieces not already in the deck.
  const have = new Set(cards.map(c => c.name));
  const pool = [...new Set([...(edhrec ? edhrec.cards.map(c => c.name) : []), ...combos.almost.flatMap(c => c.missing)])].filter(n => !have.has(n));
  const candidates = [];
  for (let i = 0; i < pool.length; i += 75){
    const r = await request("https://api.scryfall.com/cards/collection", { json: { identifiers: pool.slice(i, i + 75).map(n => ({ name: frontName(n) })) } });
    candidates.push(...r.data.data.map(keep)); await new Promise(r => setTimeout(r, 150));
  }
  writeFileSync(new URL("./fixtures/decks/" + id + ".json", import.meta.url), JSON.stringify({ _source: "Scryfall + Commander Spellbook + EDHREC live, " + new Date().toISOString().slice(0, 10), deck, cards, candidates, spellbook: { estimate, combos }, edhrec }));
  console.log(id, "cards", cards.length, "| SB tag", estimate.tag, "| SB combos in deck", estimate.combos.length, "| almost", combos.almost.length, "| included", combos.included.length, "| EDHREC decks", edhrec && edhrec.numDecks, "cards", edhrec && edhrec.cards.length, "| candidates", candidates.length);
}
