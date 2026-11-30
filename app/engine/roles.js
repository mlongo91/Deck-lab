// Card roles (contract C-ROLE-01). Pure.
// Sources, in order: Scryfall oracle tags (baked roles.json), type line, then a few text rules for
// things tags don't cover (one-shot token makers) or cards newer than the last roles.json build.
//
// RoleMap = { byCard: {name: [role]}, counts: {role: n}, source: {name: {role: 'tag'|'type'|'text'}} }

import { norm } from "./text.js";

/** Build a lookup from the compact roles.json format. */
export function roleIndex(json){
  const byName = new Map();
  if (json && json.names) json.names.forEach((n, i) => byName.set(norm(n), (json.cards[i] || []).map(ri => json.roles[ri])));
  return { has: name => byName.has(norm(name)), get: name => byName.get(norm(name)) || [], generated: json ? json.generated : null };
}

const TYPE_ROLES = c => {
  const r = [];
  for (const t of ["creature", "land", "artifact", "enchantment", "instant", "sorcery", "planeswalker", "battle"]) if (c.front.types.includes(t)) r.push(t);
  const sub = c.front.subtypeWords;
  if (sub.includes("equipment")) r.push("equipment");
  if (sub.includes("aura")) r.push("aura");
  if (sub.includes("vehicle")) r.push("vehicle");
  return r;
};

const TEXT_RULES = [
  ["token-maker", /create (a|an|one|two|three|four|five|six|x|that many|\d+) [^.]*?creature tokens?/i],
  ["ramp",        /add \{[wubrgc]\}|add (one|two|three) mana|search your library for (a|up to \w+) basic land/i],
  ["draw",        /draw (a|two|three|four|x|that many) cards?/i],
  ["removal",     /(destroy|exile) target (creature|artifact|enchantment|permanent|nonland)/i],
  ["board-wipe",  /(destroy|exile) all (creatures|nonland permanents)/i],
  ["counterspell",/counter target (spell|creature spell|noncreature spell)/i],
  ["tutor",       /search your library for an? (card|creature|artifact|enchantment|instant|sorcery|equipment|aura)/i]
];

/**
 * @param entries [{name, qty, commander?:boolean}] deck entries (commanders included)
 * @param cards   card index {get(name)}
 * @param index   roleIndex(roles.json)
 */
export function assignRoles(entries, cards, index){
  const byCard = {}, source = {}, counts = {};
  for (const e of entries){
    const c = cards.get(e.name); if (!c) continue;
    const roles = new Map();
    for (const r of TYPE_ROLES(c)) roles.set(r, "type");
    const tagged = index.has(c.name);
    for (const r of index.get(c.name)) roles.set(r, "tag");
    for (const [r, re] of TEXT_RULES){
      // Token makers: tags only cover repeatable ones, so always check text. Others: only for untagged (new) cards.
      if ((r === "token-maker" || !tagged) && !roles.has(r) && re.test(c.oracle)) roles.set(r, "text");
    }
    byCard[c.name] = [...roles.keys()];
    source[c.name] = Object.fromEntries(roles);
    for (const r of roles.keys()) counts[r] = (counts[r] || 0) + (e.qty || 1);
  }
  return { byCard, counts, source };
}

/** Cards in the deck that have a role, with quantities. */
export const cardsWithRole = (roleMap, role) => Object.entries(roleMap.byCard).filter(([, rs]) => rs.includes(role)).map(([n]) => n);
