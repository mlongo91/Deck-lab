// EDHREC adapter: one commander page → themes, bracket mix and card stats (plain data).
// In the iOS app this is a native request (no CORS). Returns null if EDHREC has no page.
//   {commander, numDecks, themes:[{slug,name,count}], brackets:{n:count}, cards:[{name, synergy, inclusion, numDecks, list}]}

import { request, throttle, HttpError } from "./http.js";
import { DAY } from "./cache.js";

const gate = throttle(250);

/** EDHREC page slug for a commander or partner pair. */
export function commanderSlug(names){
  const one = n => n.split(" // ")[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/['’,.!?:"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return names.map(one).sort().join("-");
}

export function parseEdhrec(d){
  const jd = (d.container && d.container.json_dict) || {};
  const cards = [];
  for (const list of jd.cardlists || []){
    for (const v of list.cardviews || []){
      cards.push({ name: v.name, synergy: v.synergy ?? null, numDecks: v.num_decks ?? null, potentialDecks: v.potential_decks ?? null,
        inclusion: v.num_decks && v.potential_decks ? v.num_decks / v.potential_decks : null, list: list.tag });
    }
  }
  const themes = ((d.panels && d.panels.taglinks) || d.tag_counts || []).map(t => ({ slug: t.slug, name: t.value, count: t.count }));
  return { commander: (d.header || "").replace(/\s*\(Commander\)\s*$/, ""), numDecks: jd.card ? jd.card.num_decks : null,
    themes, brackets: d.bracket_counts || {}, cards };
}

export async function fetchCommanderPage(commanderNames, opts = {}){
  const slug = commanderSlug(commanderNames);
  const run = async () => {
    const url = "https://json.edhrec.com/pages/commanders/" + slug + ".json";
    const r = await gate(() => request(url, { fetchImpl: opts.fetchImpl }));
    if (r.status === 404 || r.status === 403) return { missing: true, slug };
    if (!r.ok) throw new HttpError(r.status, url);
    return parseEdhrec(r.data);
  };
  const v = opts.cache ? await opts.cache.wrap("edh:" + slug, 7 * DAY, run) : await run();
  return v && v.missing ? null : v;
}
