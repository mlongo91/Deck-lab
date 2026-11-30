// Tool (not a test): snapshot EDHREC average decks for style validation (STY-01).
// Run: NODE_USE_ENV_PROXY=1 node tests/tools_fetch_average_decks.mjs
import { writeFileSync } from "node:fs";
import { request } from "../app/sources/http.js";
import { commanderSlug } from "../app/sources/edhrec.js";
import { frontName } from "../app/sources/scryfall.js";
import { canonicalSlashes } from "../app/engine/text.js";
import { estimateBracket } from "../app/sources/spellbook.js";
import { existsSync } from "node:fs";

export const VALIDATION = [
  ["Uril, the Miststalker", "voltron"], ["Jetmir, Nexus of Revels", "go-wide"], ["Teysa Karlov", "aristocrats"],
  ["Ezuri, Claw of Progress", "counters"], ["Mizzix, the Izzet Mastermind", "spellslinger"], ["Chainer, Dementia Master", "reanimator"],
  ["Tatyova, Benthic Druid", "landfall"], ["Jhoira, Weatherlight Captain", "artifacts"], ["Sythis, Harvest's Hand", "enchantress"],
  ["Grand Arbiter Augustin IV", "stax"], ["Baral, Chief of Compliance", "control"], ["Phelddagrif", "group-hug"],
  ["Phenax, God of Deception", "mill"], ["Oloro, Ageless Ascetic", "lifegain"], ["Selvala, Heart of the Wilds", "big-mana"],
  ["Isshin, Two Heavens as One", "aggro"], ["Kinnan, Bonder Prodigy", "combo"], ["Edgar Markov", "kindred"]
];
const keep = r => { const o = {}; for (const k of ["object","id","oracle_id","name","layout","type_line","oracle_text","mana_cost","cmc","power","toughness","color_identity","keywords","game_changer","edhrec_rank"]) if (r[k] !== undefined) o[k] = r[k];
  o.legalities = { commander: r.legalities.commander }; if (r.card_faces) o.card_faces = r.card_faces.map(f => ({ name:f.name, type_line:f.type_line, oracle_text:f.oracle_text, mana_cost:f.mana_cost, power:f.power, toughness:f.toughness })); return o; };
for (const [cmdr, expect] of VALIDATION){
  const slug = commanderSlug([cmdr]);
  if (existsSync(new URL("./fixtures/average/" + slug + ".json", import.meta.url)) && !process.env.REFRESH) { console.log("have", cmdr); continue; }
  const r = await request("https://json.edhrec.com/pages/average-decks/" + slug + ".json");
  if (!r.ok){ console.log("SKIP", cmdr, r.status); continue; }
  const d = r.data.deck;
  const deck = { commanders: d.commander.map(n => ({ name: canonicalSlashes(n), qty: 1 })), companion: null, main: [], excluded: [], unparsed: [], source: { kind: "edhrec-average", ref: slug } };
  for (const list of Object.values(d.cards)) for (const [n, q] of list) deck.main.push({ name: canonicalSlashes(n), qty: q });
  const names = [...deck.commanders, ...deck.main].map(e => e.name);
  const cards = [];
  for (let i = 0; i < names.length; i += 75){
    const s = await request("https://api.scryfall.com/cards/collection", { json: { identifiers: names.slice(i, i + 75).map(n => ({ name: frontName(n) })) } });
    cards.push(...s.data.data.map(keep)); if (s.data.not_found.length) console.log(cmdr, "not found", s.data.not_found.map(x => x.name));
    await new Promise(res => setTimeout(res, 150));
  }
  const sb = await estimateBracket(deck);
  writeFileSync(new URL("./fixtures/average/" + slug + ".json", import.meta.url), JSON.stringify({ _source: "EDHREC average deck + Scryfall + Commander Spellbook, " + new Date().toISOString().slice(0, 10), expect, deck, cards, spellbookCombos: sb.combos.map(c => ({ cards: c.cards, produces: c.produces, twoCard: c.twoCard, bracketTag: c.bracketTag })) }));
  console.log("saved", cmdr, "→", expect, "cards", cards.length);
  await new Promise(res => setTimeout(res, 300));
}
