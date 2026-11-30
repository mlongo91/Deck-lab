// Tool (not a test): refresh tests/fixtures/scryfall/cards.json from live Scryfall.
// Run: node tests/tools_fetch_fixture_cards.mjs
import { writeFileSync } from "node:fs";
import { request } from "../app/sources/http.js";
const NAMES = [
  "Lathril, Blade of the Elves","Wyleth, Soul of Steel","Atraxa, Praetors' Voice","Tymna the Weaver","Thrasios, Triton Hero",
  "Pir, Imaginative Rascal","Toothy, Imaginary Friend","Wilson, Refined Grizzly","Raised by Giants","Amy Pond","Rory Williams",
  "The Thirteenth Doctor","The Fourth Doctor","Joel, Resolute Survivor","Ellie, Vengeful Hunter","Bjorna, Nightfall Alchemist","Cecily, Haunted Mage",
  "Seluma, Light of Aysen","Tolabow, Loch Rascal","Whtz, the Bibliophile","Grizzlegom, Hurloon Hero","Maular, the Next Evolution","Avacyn, Angel of Hope","Baneslayer Angel",
  "Shorikai, Genesis Engine","Parhelion II","Hearthhull, the Worldseed","Westvale Abbey","Daretti, Scrap Savant","Jace, the Mind Sculptor","Delver of Secrets",
  "Relentless Rats","Seven Dwarves","Sol Ring","Demonic Tutor","Counterspell","Mana Crypt","Forest","Swamp","Plains","Snow-Covered Forest","Llanowar Elves",
  "Kitchen Finks","Brazen Borrower","Lurrus of the Dream-Den","Wear // Tear","Lightning Bolt","Opt","Krark, the Thumbless","Sakashima of a Thousand Faces",
  "Armageddon","Time Warp","Temporal Manipulation","Capture of Jingzhou","Thassa's Oracle","Demonic Consultation","Rhystic Study","Smothering Tithe","Cyclonic Rift","Exquisite Blood","Sanguine Bond","Kiki-Jiki, Mirror Breaker","Zealous Conscripts","Cultivate","Swords to Plowshares","Blood Moon","Avenger of Zendikar","Elvish Archdruid","Llanowar Elves"
];
const keep = r => { const o = {}; for (const k of ["object","id","oracle_id","name","layout","type_line","oracle_text","mana_cost","cmc","power","toughness","color_identity","keywords","game_changer","edhrec_rank"]) if (r[k] !== undefined) o[k] = r[k];
  o.legalities = { commander: r.legalities.commander }; if (r.card_faces) o.card_faces = r.card_faces.map(f => ({ name:f.name, type_line:f.type_line, oracle_text:f.oracle_text, mana_cost:f.mana_cost, power:f.power, toughness:f.toughness })); return o; };
const out = [];
for (let i = 0; i < NAMES.length; i += 75){
  const r = await request("https://api.scryfall.com/cards/collection", { json: { identifiers: NAMES.slice(i, i+75).map(name => ({ name: name.split(" // ")[0] })) } });
  if (!r.ok) throw new Error("Scryfall " + r.status);
  out.push(...r.data.data.map(keep));
  if (r.data.not_found.length) console.log("NOT FOUND:", r.data.not_found.map(x => x.name));
}
writeFileSync(new URL("./fixtures/scryfall/cards.json", import.meta.url), JSON.stringify({ _source: "api.scryfall.com /cards/collection, fetched " + new Date().toISOString().slice(0,10) + " by tests/tools_fetch_fixture_cards.mjs", cards: out }, null, 1));
console.log("saved", out.length);
