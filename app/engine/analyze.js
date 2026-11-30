// Orchestrates the engine over already-fetched data. Pure.

import { checkLegality } from "./rules.js";
import { assignRoles } from "./roles.js";
import { assessBracket } from "./bracket.js";

/**
 * @param p.deck DeckList  @param p.cards card index  @param p.roleIndex roleIndex(roles.json)
 * @param p.spellbook estimateBracket() result or null  @param p.bracketRules brackets.json
 */
export function analyze({ deck, cards, roleIndex, spellbook = null, bracketRules = null }){
  const legality = checkLegality(deck, cards);
  const out = { deck, legality };
  if (roleIndex){
    const entries = [...deck.commanders.map(e => ({ ...e, commander: true })), ...deck.main];
    out.roles = assignRoles(entries, cards, roleIndex);
    if (bracketRules) out.bracket = assessBracket({ deck, cards, roles: out.roles, spellbook, rules: bracketRules });
  }
  return out;
}
