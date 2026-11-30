// Builds app/data/roles.json: card name → role ids, from Scryfall oracle tags (DAT-04).
// Run locally:  NODE_USE_ENV_PROXY=1 node tools/build_roles.mjs   (also run weekly by .github/workflows/roles.yml)
// Output format (compact): {generated, version, source, roles:[ids], names:[...], cards:{nameIndex: [roleIndex,...]}}
import { readFileSync, writeFileSync } from "node:fs";
import { request, throttle } from "../app/sources/http.js";

const cfg = JSON.parse(readFileSync(new URL("../app/data/role-tags.json", import.meta.url), "utf8"));
const gate = throttle(550);   // /cards/search is rate-limited harder than other endpoints (429 seen at 110 ms)
const roleIds = Object.keys(cfg.roles);
const byName = new Map();             // name → Set(roleIndex)

async function allNames(query){
  const out = [];
  let url = "https://api.scryfall.com/cards/search?unique=cards&q=" + encodeURIComponent(query);
  while (url){
    const r = await gate(() => request(url));
    if (r.status === 404) return out;   // tag with no commander-legal cards
    if (!r.ok) throw new Error("Scryfall " + r.status + " for " + query);
    for (const c of r.data.data) out.push(c.name);
    url = r.data.has_more ? r.data.next_page : null;
  }
  return out;
}

let requests = 0;
for (const [ri, role] of roleIds.entries()){
  const tags = cfg.roles[role];
  const q = "(" + tags.map(t => "otag:" + t).join(" or ") + ") f:commander";
  const names = await allNames(q); requests++;
  for (const n of names){ if (!byName.has(n)) byName.set(n, new Set()); byName.get(n).add(ri); }
  console.log(role.padEnd(18), names.length);
}
const names = [...byName.keys()].sort();
const cards = {}; names.forEach((n, i) => { cards[i] = [...byName.get(n)].sort((a, b) => a - b); });
const out = { generated: new Date().toISOString().slice(0, 10), version: cfg.version, source: "Scryfall oracle tags via /cards/search (otag:), commander-legal cards", roles: roleIds, names, cards };
const json = JSON.stringify(out);
writeFileSync(new URL("../app/data/roles.json", import.meta.url), json);
console.log("cards:", names.length, "bytes:", json.length);
