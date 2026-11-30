// Goal-driven recommendations (contract C-REC-01). Pure: candidates arrive already fetched.
//
// Recs = { goal, target, adds:[{name, reason, source, roles, bracketImpact, priceUsd, score}],
//          cuts:[{name, reason, score}], swaps:[{cut, add, reason}], notes:[] }
// Every add passes validate(): commander-legal, inside the color identity, not already in the deck,
// within budget, and its bracket impact checked against the goal (REC-03).

import { norm } from "./text.js";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/** Names to fetch from Scryfall before calling recommend(): EDHREC pool + combo pieces. */
export function candidateNames({ analysis, edhrec, almostCombos }){
  const have = new Set([...analysis.deck.commanders, ...analysis.deck.main].map(e => norm(e.name)));
  const names = [...(edhrec ? edhrec.cards.map(c => c.name) : []), ...(almostCombos || []).filter(c => c.missing.length === 1).map(c => c.missing[0])];
  return [...new Set(names)].filter(n => !have.has(norm(n)));
}

/** Projected effect of adding one card on the bracket floor. */
export function bracketImpact(card, analysis, comboByMissing, rules, roles = []){
  const b = analysis.bracket, H = rules.heuristics, B = rules.brackets;
  const lowest = test => (B.find(test) || B[B.length - 1]).n;
  // requires: the lowest bracket this card allows on its own; raisesTo: the deck's floor if it's added.
  const out = { gameChanger: card.gameChanger, completes: null, massLandDenial: false, extraTurn: false, requires: 1, raisesTo: b.floor };
  const need = n => { out.requires = Math.max(out.requires, n); out.raisesTo = Math.max(out.raisesTo, n); };
  if (card.gameChanger){ need(3); const n = b.gameChangers.length + 1; out.raisesTo = Math.max(out.raisesTo, lowest(x => x.gameChangerMax == null || n <= x.gameChangerMax)); }
  if (roles.includes("mass-land-denial")){ out.massLandDenial = true; need(4); }
  if (roles.includes("extra-turn")){ out.extraTurn = true; need(2); const n = b.extraTurns.length + 1; if (n >= H.chainedExtraTurnsAt) out.raisesTo = Math.max(out.raisesTo, 4); }
  const combo = comboByMissing.get(norm(card.name));
  if (combo){
    out.completes = { cards: combo.cards, produces: combo.produces.slice(0, 2), bracketTag: combo.bracketTag };
    const winning = combo.produces.some(p => /\binfinite\b|win the game|loses the game/i.test(p));
    if (winning && combo.cards.length === 2) need(combo.bracketTag === "R" ? 4 : 3);
  }
  return out;
}

/** Cut candidates (REC-05): low inclusion/synergy, no core role, off-style, kindred payoff without the type. */
export function scoreCuts({ analysis, deckCards: cards, edhrec, settings, topStyle, matcher }){
  const { deck, roles } = analysis;
  const stats = new Map((edhrec ? edhrec.cards : []).map(c => [norm(c.name), c]));
  const cmdr = new Set(deck.commanders.map(e => norm(e.name)));
  const typeCounts = new Map();
  for (const e of [...deck.commanders, ...deck.main]){ const c = cards.get(e.name); if (c && c.front.types.includes("creature")) for (const w of new Set(c.front.subtypeWords)) typeCounts.set(w, (typeCounts.get(w) || 0) + e.qty); }
  const styleRoles = topStyle ? new Set(topStyle.signals || []) : new Set();
  const out = [];
  for (const e of deck.main){
    const c = cards.get(e.name); if (!c || cmdr.has(norm(c.name))) continue;
    if (c.front.types.includes("land")) continue;
    // A kindred deck's own creatures are the plan, not cuts (e.g. Eladamri in an Elf deck).
    if (topStyle && topStyle.kindredType && c.front.subtypeWords.includes(topStyle.kindredType.toLowerCase())) continue;
    const r = roles.byCard[c.name] || [];
    const s = stats.get(norm(c.name));
    const reasons = []; let score = 0;
    const inc = s && s.inclusion != null ? s.inclusion : null;
    if (edhrec){
      if (inc == null){ score += 0.5; reasons.push("not among the cards EDHREC tracks for this commander"); }
      else if (inc < 0.08){ score += 0.4; reasons.push("only " + Math.round(inc * 100) + "% of " + edhrec.commander + " decks play it"); }
      if (s && s.synergy != null && s.synergy < 0){ score += 0.15; reasons.push("negative synergy with the commander (" + s.synergy.toFixed(2) + ")"); }
    }
    const hasCore = r.some(x => settings.coreRoles.includes(x));
    if (!hasCore){ score += 0.15; }
    if (styleRoles.size && !r.some(x => styleRoles.has(x))){ score += 0.1; }
    const off = kindredMismatch(c, typeCounts, matcher);
    if (off){ score += 0.5; reasons.push(off); }
    if (hasCore) score -= 0.2;
    if (reasons.length) out.push({ name: c.name, reason: capital(reasons.join("; ")) + (hasCore ? " (but it does fill a core role)" : ""), score: +score.toFixed(3) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Plural forms used on cards ("Elves", "Dwarves", "Wolves", "Fungi"…). */
export function pluralType(t){
  const irregular = { Elf: "Elves", Dwarf: "Dwarves", Wolf: "Wolves", Werewolf: "Werewolves", Fungus: "Fungi", Mouse: "Mice", Ox: "Oxen", Thief: "Thieves", Sorcerer: "Sorcerers", Octopus: "Octopi", Cyclops: "Cyclopes", Sphinx: "Sphinxes", Fox: "Foxes", Ooze: "Oozes" };
  return irregular[t] || (/(s|x|ch|sh)$/.test(t) ? t + "es" : /[^aeiou]y$/.test(t) ? t.slice(0, -1) + "ies" : t + "s");
}

/** Build the kindred matcher from Scryfall's creature-type catalog (app/data/creature-types.json). */
export function kindredMatcher(types){
  const forms = new Map();
  for (const t of types){ forms.set(t, t); forms.set(pluralType(t), t); }
  const alts = [...forms.keys()].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp("\\b(" + alts.join("|") + ")\\b", "g");
  return { re, typeOf: w => forms.get(w) };
}

/** A card that pays off a creature type the deck barely has, and doesn't make that type itself.
 *  Only counts phrases that reward the type ("Elves you control", "each Elf", "Elf spells", "for each Elf"). */
export function kindredMismatch(card, typeCounts, matcher){
  if (!matcher) return null;
  const text = card.oracle.replace(/\([^)]*\)/g, "");
  const found = new Set();
  for (const m of text.matchAll(matcher.re)){
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 30);
    const before = text.slice(Math.max(0, m.index - 12), m.index);
    if (/^\s*(creatures?\s+)?(you control|spells?|cards?|creature spells?|permanents?)/i.test(after) || /(each|other|another|for each|number of)\s+$/i.test(before))
      found.add(matcher.typeOf(m[1]));
  }
  // "Elf or Berserker": fine if ANY of the named types is well represented.
  if ([...found].some(T => (typeCounts.get(T.toLowerCase()) || 0) >= 3)) return null;
  for (const T of found){
    const tl = T.toLowerCase();
    const own = (typeCounts.get(tl) || 0);
    if (new RegExp("create[^.]*\\b" + T + "\\b[^.]*token", "i").test(text)) continue;   // makes its own (e.g. Avenger of Zendikar)
    return "a " + T + " payoff, and the deck has " + own + " " + (own === 1 ? T : pluralType(T));
  }
  return null;
}

const capital = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/**
 * @param p.goal        {id:'improve'|'bracket'|'style'|'gaps'|'cuts', target?:1..5, styleId?:string}
 * @param p.analysis    analyze() result
 * @param p.deckCards   card index for the deck
 * @param p.candidates  card index for candidate names (from candidateNames → Scryfall)
 * @param p.roleIndex   roleIndex(roles.json)
 * @param p.edhrec      fetchCommanderPage() result or null
 * @param p.almostCombos findMyCombos().almost or []
 * @param p.rules       brackets.json   @param p.settings recommend.json   @param p.catalog styles.json
 * @param p.budget      max USD per card, or null
 * @param p.creatureTypes Scryfall creature-type catalog (creature-types.json .types)
 */
export function recommend({ goal, analysis, deckCards, candidates, roleIndex, edhrec, almostCombos = [], rules, settings, catalog, budget = null, creatureTypes = [] }){
  const matcher = creatureTypes.length ? kindredMatcher(creatureTypes) : null;
  const notes = [];
  const ci = new Set(analysis.legality.colorIdentity);
  const have = new Set([...analysis.deck.commanders, ...analysis.deck.main].map(e => norm(e.name)));
  const floor = analysis.bracket.floor;
  const target = goal.id === "bracket" ? goal.target : floor;
  const stats = new Map((edhrec ? edhrec.cards : []).map(c => [norm(c.name), c]));
  const comboByMissing = new Map(almostCombos.filter(c => c.missing.length === 1).map(c => [norm(c.missing[0]), c]));
  const counts = analysis.roles.counts;
  const gaps = Object.entries(settings.roleTargets).filter(([r, t]) => (counts[r] || 0) < t).map(([r]) => r);
  const styleDef = id => catalog.styles.find(s => s.id === id);
  const topStyle = analysis.style && analysis.style.styles[0];
  const chosenStyle = goal.id === "style" ? (analysis.style.styles.find(s => s.id === goal.styleId) || { id: goal.styleId }) : topStyle;
  const styleSignals = chosenStyle && styleDef(chosenStyle.id) ? styleDef(chosenStyle.id).signals.map(s => s.f).flatMap(f => f === "attach" ? ["equipment", "aura"] : f === "spells" ? ["instant", "sorcery"] : [f]) : [];
  const kindredType = chosenStyle && chosenStyle.id === "kindred" ? chosenStyle.type : null;
  if (!edhrec) notes.push("EDHREC data wasn’t available, so suggestions rely on combos and roles only.");

  // ---- validate + score adds ----
  const typeCounts = new Map();
  for (const e of [...analysis.deck.commanders, ...analysis.deck.main]){ const c = deckCards.get(e.name); if (c && c.front.types.includes("creature")) for (const w of new Set(c.front.subtypeWords)) typeCounts.set(w, (typeCounts.get(w) || 0) + e.qty); }
  const pool = [];
  for (const c of candidates.all){
    if (have.has(norm(c.name))) continue;
    if (c.legality !== "legal") continue;
    if (c.colorIdentity.some(x => !ci.has(x))) continue;
    if (c.front.supertypes.includes("basic") && c.front.types.includes("land")) continue;
    if (budget != null && c.priceUsd != null && c.priceUsd > budget) continue;
    if (kindredMismatch(c, typeCounts, matcher)) continue;
    const candRoles = roleIndex.get(c.name).concat(c.front.types.includes("creature") ? ["creature"] : [], c.front.subtypeWords.includes("equipment") ? ["equipment"] : [], c.front.subtypeWords.includes("aura") ? ["aura"] : []);
    const impact = bracketImpact(c, analysis, comboByMissing, rules, candRoles);
    // Moving down: judge the card on its own (the cards being replaced will go). Otherwise: its effect on this deck.
    if ((goal.id === "bracket" && target < floor ? impact.requires : impact.raisesTo) > target) continue;
    const s = stats.get(norm(c.name));
    const W = settings.ranking;
    let score = (s ? (s.inclusion || 0) * W.inclusion + clamp(s.synergy || 0) * W.synergy : 0);
    const fills = candRoles.filter(r => gaps.includes(r));
    if (fills.length) score += W.gapBonus;
    const fitsStyle = candRoles.some(r => styleSignals.includes(r)) || (kindredType && c.front.subtypeWords.includes(kindredType.toLowerCase()));
    if (fitsStyle) score += W.styleBonus;
    if (impact.completes) score += W.comboBonus;
    const why = [];
    if (s && s.inclusion != null) why.push("in " + Math.round(s.inclusion * 100) + "% of " + edhrec.commander + " decks" + (s.synergy > 0.05 ? ", synergy +" + s.synergy.toFixed(2) : ""));
    if (fills.length) why.push("adds " + fills.join(" and ") + " (the deck is short)");
    if (fitsStyle && chosenStyle) why.push("fits " + (chosenStyle.name || chosenStyle.id));
    if (impact.completes) why.push("completes a combo with " + impact.completes.cards.filter(n => n !== c.name).join(" + ") + " (" + impact.completes.produces.join(", ") + ")");
    if (impact.gameChanger) why.push("a Game Changer");
    pool.push({ name: c.name, card: c, score, reason: capital(why.join("; ")) || "Suggested for this commander", source: impact.completes ? "Commander Spellbook" : s ? "EDHREC" : "Scryfall",
      roles: candRoles.filter(r => settings.coreRoles.includes(r) || styleSignals.includes(r)), candRoles, fills, fitsStyle, bracketImpact: impact, priceUsd: c.priceUsd });
  }

  // ---- goal-specific selection ----
  let adds = [], cuts = [];
  const L = settings.limits;
  const allCuts = scoreCuts({ analysis, deckCards, edhrec, matcher, settings, topStyle: chosenStyle ? { signals: styleSignals, kindredType } : null });
  const byScore = (a, b) => b.score - a.score;

  if (goal.id === "improve"){
    adds = pool.filter(p => p.bracketImpact.raisesTo <= floor).sort(byScore).slice(0, L.adds);
    cuts = allCuts.slice(0, L.cuts);
  } else if (goal.id === "gaps"){
    if (!gaps.length) notes.push("No role is below its usual target; try “Stay in bracket & improve”.");
    adds = pool.filter(p => p.fills.length).sort(byScore).slice(0, L.adds);
    const lands = counts.land || 0;
    if (lands < settings.landRange[0]) notes.push("Only " + lands + " lands; most decks run " + settings.landRange[0] + "–" + settings.landRange[1] + ".");
    cuts = allCuts.slice(0, L.cuts);
  } else if (goal.id === "style"){
    adds = pool.filter(p => p.fitsStyle).sort(byScore).slice(0, L.adds);
    cuts = allCuts.slice(0, L.cuts);
  } else if (goal.id === "cuts"){
    cuts = allCuts.slice(0, L.cuts);
  } else if (goal.id === "bracket" && target > floor){
    // Move up: power that the target allows (Game Changers, combo pieces), then strong cards.
    const power = pool.filter(p => p.bracketImpact.raisesTo > floor || p.bracketImpact.gameChanger || p.bracketImpact.completes).sort(byScore);
    const room = rules.brackets.find(b => b.n === target).gameChangerMax;
    let gc = analysis.bracket.gameChangers.length;
    for (const p of power){ if (p.bracketImpact.gameChanger){ if (room != null && gc >= room) continue; gc++; } adds.push(p); if (adds.length >= L.adds) break; }
    for (const p of pool.sort(byScore)) { if (adds.length >= L.adds) break; if (!adds.includes(p)) adds.push(p); }
    cuts = allCuts.slice(0, L.cuts);
    if (!power.length) notes.push("No Game Changers or combo pieces fit this deck’s colors" + (budget != null ? " and budget" : "") + "; the deck may already be close to its ceiling.");
  } else if (goal.id === "bracket" && target < floor){
    // Move down: cards that set the floor, with same-role replacements that respect the target.
    const blocking = analysis.bracket.reasons.filter(r => r.to > target);
    const offenders = [...new Set(blocking.flatMap(r => r.cards))];
    const gcNow = analysis.bracket.gameChangers;
    const capT = rules.brackets.find(b => b.n === target).gameChangerMax;
    for (const r of blocking){
      if (r.code === "game-changers" && capT != null){
        const excess = gcNow.length - capT;
        const ranked = gcNow.map(n => ({ n, s: stats.get(norm(n)) })).sort((a, b) => (a.s ? a.s.inclusion || 0 : 0) - (b.s ? b.s.inclusion || 0 : 0));
        for (const x of ranked.slice(0, excess)) cuts.push({ name: x.n, reason: "Game Changer; Bracket " + target + " allows " + capT, score: 1 });
      } else if (r.code === "early-combo" || r.code === "late-combo"){
        // Breaking a combo needs only one piece: cut the least-played non-commander piece of each.
        const cmdr = new Set(analysis.deck.commanders.map(e => norm(e.name)));
        for (const combo of analysis.bracket.twoCardCombos.filter(c => r.code === "early-combo" ? c.early : !c.early)){
          if (combo.cards.some(n => cuts.some(c => c.name === n))) continue;
          const piece = combo.cards.filter(n => !cmdr.has(norm(n))).map(n => ({ n, inc: (stats.get(norm(n)) || {}).inclusion || 0 })).sort((a, b) => a.inc - b.inc)[0];
          if (piece) cuts.push({ name: piece.n, reason: "Breaks the combo " + combo.cards.join(" + ") + "; Bracket " + target + " allows " + (target >= 3 ? "only late-game" : "no") + " two-card combos", score: 1 });
        }
      } else for (const n of r.cards) if (!cuts.some(c => c.name === n)) cuts.push({ name: n, reason: r.text, score: 1 });
    }
    const safe = pool.filter(p => p.bracketImpact.requires <= target && !p.bracketImpact.gameChanger && !p.bracketImpact.completes).sort(byScore);
    for (const cut of cuts){
      const cr = analysis.roles.byCard[cut.name] || [];
      const taken = new Set(adds.map(a => a.name));
      const rep = safe.find(p => !taken.has(p.name) && p.candRoles.some(r => settings.coreRoles.includes(r) && cr.includes(r))) || safe.find(p => !taken.has(p.name));
      if (rep) adds.push({ ...rep, reason: "Replaces " + cut.name + "; " + rep.reason.charAt(0).toLowerCase() + rep.reason.slice(1) });
    }
    if (!offenders.length) notes.push("Nothing in the list forces the higher bracket; it may be intent (see the bracket caveats).");
  } else if (goal.id === "bracket"){
    notes.push("The deck is already at Bracket " + floor + "."); adds = pool.filter(p => p.bracketImpact.raisesTo <= floor).sort(byScore).slice(0, L.adds); cuts = allCuts.slice(0, L.cuts);
  }

  // ---- swaps (REC-07): pair adds with cuts, same core role first; keeps the deck at 100 ----
  const swaps = [];
  const usedA = new Set();
  for (const cut of cuts.slice(0, L.swaps)){
    const cr = (analysis.roles.byCard[cut.name] || []).filter(r => settings.coreRoles.includes(r));
    const add = adds.find(a => !usedA.has(a.name) && cr.some(r => a.candRoles.includes(r))) || adds.find(a => !usedA.has(a.name));
    if (!add) break;
    usedA.add(add.name);
    const shared = cr.filter(r => add.candRoles.includes(r));
    swaps.push({ cut: cut.name, add: add.name, reason: shared.length ? "Same role (" + shared.join(", ") + "), better fit" : "Better fit for the plan" });
  }

  const strip = a => ({ name: a.name, reason: a.reason, source: a.source, roles: a.roles, bracketImpact: a.bracketImpact, priceUsd: a.priceUsd, score: +a.score.toFixed(3) });
  return { goal: goal.id, target, adds: adds.map(strip), cuts, swaps, notes, gaps };
}
