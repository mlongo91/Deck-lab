// Orchestrates the engine over already-fetched data. Pure.

import { checkLegality } from "./rules.js";
import { assignRoles } from "./roles.js";
import { assessBracket } from "./bracket.js";
import { assessStyles, winningCombos } from "./style.js";

/**
 * @param p.deck DeckList  @param p.cards card index  @param p.roleIndex roleIndex(roles.json)
 * @param p.spellbook estimateBracket() result or null  @param p.bracketRules brackets.json
 * @param p.styleCatalog styles.json  @param p.edhrec fetchCommanderPage() result or null
 */
export function analyze({ deck, cards, roleIndex, spellbook = null, bracketRules = null, styleCatalog = null, edhrec = null }){
  const legality = checkLegality(deck, cards);
  const out = { deck, legality };
  if (roleIndex){
    const entries = [...deck.commanders.map(e => ({ ...e, commander: true })), ...deck.main];
    out.roles = assignRoles(entries, cards, roleIndex);
    if (bracketRules) out.bracket = assessBracket({ deck, cards, roles: out.roles, spellbook, rules: bracketRules });
    if (styleCatalog){
      const commanders = deck.commanders.map(e => cards.get(e.name)).filter(Boolean);
      out.style = assessStyles({ entries, cards, roles: out.roles, commanders, catalog: styleCatalog, edhrec, combos: spellbook ? winningCombos(spellbook.combos).length : 0 });
    }
  }
  return out;
}
