// Bracket assessment (contract C-BRK-01). Pure. Rules come from app/data/brackets.json (BRK-01).
//
// Bracket = { floor, name, reasons:[{to, code, text, cards[]}], gameChangers[], massLandDenial[], extraTurns[],
//             twoCardCombos:[{cards, produces, twoCard, early, why}], comboCheck:'live'|'unavailable',
//             spellbookEstimate:{tag}|null, caveats[] }

import { norm } from "./text.js";
import { cardsWithRole } from "./roles.js";

const INFINITE = /\binfinite\b|win the game|each opponent loses the game|lose the game/i;

/**
 * @param p.deck      DeckList
 * @param p.cards     card index
 * @param p.roles     RoleMap from assignRoles
 * @param p.spellbook result of estimateBracket() or null when unavailable
 * @param p.rules     parsed brackets.json
 */
export function assessBracket({ deck, cards, roles, spellbook, rules }){
  const names = [...deck.commanders, ...deck.main].map(e => cards.get(e.name)).filter(Boolean).map(c => c.name);
  const flag = (n, k) => !!(spellbook && spellbook.flags[norm(n)] && spellbook.flags[norm(n)][k]);
  const H = rules.heuristics;

  const gameChangers = names.filter(n => cards.get(n).gameChanger || flag(n, "gameChanger"));
  const massLandDenial = [...new Set([...names.filter(n => flag(n, "massLandDenial")), ...cardsWithRole(roles, "mass-land-denial")])];
  const extraTurns = [...new Set([...names.filter(n => flag(n, "extraTurn")), ...cardsWithRole(roles, "extra-turn")])];

  const twoCardCombos = [];
  for (const c of (spellbook ? spellbook.combos : [])){
    if (!c.twoCard || !c.produces.some(p => INFINITE.test(p))) continue;
    const mv = c.cards.reduce((s, n) => s + ((cards.get(n) || {}).cmc || 0), 0);
    // "Arguably" two-card combos need extra conditions (combat damage, a trigger to start), so they are
    // never treated as early on cost alone; only a definite two-card combo can be early by cost.
    const cheap = c.twoCard === "definitely" && mv <= H.earlyComboMaxTotalManaValue;
    const early = cheap || c.bracketTag === "R";
    twoCardCombos.push({ cards: c.cards, produces: c.produces.slice(0, 3), twoCard: c.twoCard, early, totalManaValue: mv,
      why: cheap ? "a definite two-card combo whose pieces cost " + mv + " in total"
        : early ? "Commander Spellbook rates it R"
        : (c.twoCard === "arguably" ? "needs extra conditions beyond the two cards; " : "") + "pieces cost " + mv + " in total" });
  }
  const loopsTurns = spellbook ? spellbook.combos.some(c => c.extraTurn && c.produces.some(p => INFINITE.test(p))) : false;

  // Each finding names the lowest bracket that allows it; the floor is the highest of those.
  const B = rules.brackets;
  const lowestAllowing = test => (B.find(test) || B[B.length - 1]).n;
  const reasons = [];
  const add = (to, code, text, list) => { if (to > 1) reasons.push({ to, code, text, cards: list }); };

  if (gameChangers.length) {
    const to = lowestAllowing(b => b.gameChangerMax == null || gameChangers.length <= b.gameChangerMax);
    add(to, "game-changers", gameChangers.length + " Game Changer" + (gameChangers.length > 1 ? "s" : "") + (to >= 4 ? ": more than Bracket 3’s limit of 3." : ": Brackets 1–2 allow none."), gameChangers);
  }
  if (massLandDenial.length) add(lowestAllowing(b => b.massLandDenial), "mass-land-denial", "Mass land denial. Brackets 1–3 don’t allow it.", massLandDenial);
  if (extraTurns.length){
    const chained = extraTurns.length >= H.chainedExtraTurnsAt || loopsTurns;
    const to = chained ? lowestAllowing(b => b.extraTurns === "any") : lowestAllowing(b => b.extraTurns !== "none");
    add(to, "extra-turns", chained ? extraTurns.length + " extra-turn cards" + (loopsTurns ? " and a combo that loops turns" : "") + ": enough to chain, which Brackets 1–3 don’t allow."
      : extraTurns.length + " extra-turn card" + (extraTurns.length > 1 ? "s" : "") + ": Bracket 1 allows none; Brackets 2–3 allow a few, unchained.", extraTurns);
  }
  const early = twoCardCombos.filter(c => c.early), late = twoCardCombos.filter(c => !c.early);
  if (early.length) add(lowestAllowing(b => b.twoCardCombos === "any"), "early-combo", early.length + " two-card infinite combo" + (early.length > 1 ? "s" : "") + " that could end the game early. Bracket 3 allows only late-game ones.", early.flatMap(c => c.cards));
  if (late.length) add(lowestAllowing(b => b.twoCardCombos !== "none"), "late-combo", late.length + " late-game two-card infinite combo" + (late.length > 1 ? "s" : "") + ". Brackets 1–2 allow none.", late.flatMap(c => c.cards));

  const floor = Math.max(1, ...reasons.map(r => r.to));
  const caveats = [rules.intentCaveat];
  if (!spellbook) caveats.push("Combos weren’t checked (Commander Spellbook was unreachable), so this could be too low.");
  if (floor === 4) caveats.push("Bracket 5 (cEDH) is about building for the competitive metagame; Deck Lab can’t tell that from a list.");

  return { floor, name: B.find(b => b.n === floor).name, reasons: reasons.sort((a, b) => b.to - a.to),
    gameChangers, massLandDenial, extraTurns, twoCardCombos,
    comboCheck: spellbook ? "live" : "unavailable", spellbookEstimate: spellbook ? { tag: spellbook.tag } : null,
    caveats, rulesVersion: rules.version };
}
