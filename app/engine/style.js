// Play-style assessment (contract C-STY-01). Pure. Styles are defined in app/data/styles.json.
//
// Styles = [{ id, name, describe, score 0..1, deckScore, edhrecScore, confidence, evidence:[card] }]  (top 3)
// Output is labelled an assessment: it reads what the cards do, not how the deck is piloted.

import { norm } from "./text.js";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const plural = t => /f$/.test(t) ? t.replace(/f$/, "ves") : /(s|x|ch|sh)$/.test(t) ? t + "es" : t + "s";
const GENERIC_TYPES = new Set(["human", "wizard", "warrior", "soldier", "cleric", "rogue", "shaman", "druid", "knight", "advisor", "artificer", "monk", "scout", "noble", "peasant", "citizen", "mutant"]);

/** Deck features: role counts plus derived values. */
/** Combos that win or go infinite (incidental value combos don't make a combo deck). */
export const winningCombos = combos => (combos || []).filter(c => c.produces.some(p => /\binfinite\b|win the game|loses the game/i.test(p)));

export function deckFeatures(entries, cards, roles, extras = {}){
  const f = { ...roles.counts };
  f.attach = (f.equipment || 0) + (f.aura || 0);
  f.spells = (f.instant || 0) + (f.sorcery || 0);
  f["enchantment-nonaura"] = Math.max(0, (f.enchantment || 0) - (f.aura || 0));
  const nonland = entries.map(e => cards.get(e.name)).filter(c => c && !c.front.types.includes("land"));
  const avg = nonland.length ? nonland.reduce((s, c) => s + (c.cmc || 0), 0) / nonland.length : 0;
  // Curve signals only mean something over a real spread of spells.
  const curveOk = nonland.length >= 20;
  f.avgCmc = avg; f.lowCurve = curveOk && avg <= 3 ? 1 : 0; f.highCurve = curveOk && avg >= 4 ? 1 : 0;
  f.combos = extras.combos || 0;
  return f;
}

/** Kindred (tribal): the dominant creature type and how much the deck leans on it. */
export function tribalScore(entries, cards, commanders){
  const counts = new Map();
  const creatures = entries.map(e => ({ e, c: cards.get(e.name) })).filter(x => x.c && x.c.front.types.includes("creature"));
  for (const { e, c } of creatures) for (const w of new Set(c.front.subtypeWords)) counts.set(w, (counts.get(w) || 0) + e.qty);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const [type, n] = ranked[0];
  const T = type[0].toUpperCase() + type.slice(1), P = plural(T);
  const re = new RegExp("\\b(" + T + "|" + P + ")\\b");
  const payoffs = entries.map(e => cards.get(e.name)).filter(c => c && re.test(c.oracle)).map(c => c.name);
  const cmdrCares = commanders.some(c => re.test(c.oracle) || c.front.subtypeWords.includes(type));
  // Generic types (Human, Wizard…) are common by accident; they need payoffs to count as kindred.
  const generic = GENERIC_TYPES.has(type);
  const deckScore = clamp((n - 8) / 12) * (generic ? 0.35 : 0.6) + clamp(payoffs.length / 8) * 0.3 + (cmdrCares ? 0.1 : 0);
  return { type: T, plural: P, creatures: n, payoffs, deckScore: clamp(deckScore),
    evidence: [...payoffs.slice(0, 4), ...creatures.filter(x => x.c.front.subtypeWords.includes(type)).map(x => x.c.name).slice(0, 4)] };
}

function edhrecPrior(themes, slugs){
  if (!themes || !themes.length) return null;
  const max = Math.max(...themes.map(t => t.count));
  const best = Math.max(0, ...themes.filter(t => slugs.includes(t.slug)).map(t => t.count));
  return max ? best / max : 0;
}

/**
 * @param p.entries  deck entries incl. commanders
 * @param p.cards    card index
 * @param p.roles    RoleMap
 * @param p.commanders Card[]
 * @param p.catalog  styles.json
 * @param p.edhrec   fetchCommanderPage() result or null
 * @param p.combos   number of game-winning / infinite Spellbook combos in the deck (see winningCombos)
 */
export function assessStyles({ entries, cards, roles, commanders, catalog, edhrec = null, combos = 0 }){
  const f = deckFeatures(entries, cards, roles, { combos });
  const themes = edhrec ? edhrec.themes : null;
  const blend = themes ? catalog.blend : { deck: 1, edhrec: 0 };
  const results = [];

  for (const s of catalog.styles){
    let sum = 0, wsum = 0; const contrib = [];
    for (const sig of s.signals){
      const v = clamp(((f[sig.f] || 0) - sig.base) / (sig.target - sig.base));
      sum += sig.w * v; wsum += sig.w; contrib.push({ f: sig.f, v, w: sig.w });
    }
    let deckScore = wsum ? sum / wsum : 0;
    if (s.require && (f[s.require.f] || 0) < s.require.min) deckScore *= 0.25;
    const prior = edhrecPrior(themes, s.edhrec);
    const topRoles = contrib.filter(c => c.v > 0).sort((a, b) => b.v * b.w - a.v * a.w).map(c => c.f);
    const evidence = evidenceFor(topRoles, roles, cards);
    results.push({ id: s.id, name: s.name, describe: s.describe, deckScore, edhrecScore: prior,
      score: blend.deck * deckScore + blend.edhrec * (prior || 0), evidence });
  }

  const tribe = tribalScore(entries, cards, commanders);
  if (tribe){
    const prior = edhrecPrior(themes, [tribe.plural.toLowerCase(), "tribal", "kindred"]);
    results.push({ id: "kindred", name: "Kindred / Tribal (" + tribe.plural + ")", describe: "Built around one creature type: " + tribe.creatures + " " + tribe.plural + ", and " + tribe.payoffs.length + " cards whose text mentions " + tribe.plural + ".",
      deckScore: tribe.deckScore, edhrecScore: prior, score: blend.deck * tribe.deckScore + blend.edhrec * (prior || 0), evidence: [...new Set(tribe.evidence)].slice(0, 6), type: tribe.type });
  }

  // A style needs evidence in the deck itself; EDHREC alone (how others build the commander) isn't enough.
  const minDeck = catalog.minDeckScore ?? 0.15;
  for (const r of results) if (r.deckScore < minDeck) r.score = Math.min(r.score, r.deckScore);
  results.sort((a, b) => b.score - a.score);
  const C = catalog.confidence;
  const top = results.slice(0, 3).map((r, i) => {
    const next = results[i + 1] ? results[i + 1].score : 0;
    const confidence = r.score >= C.high.min && (i > 0 || r.score - next >= C.high.gap) ? "high" : r.score >= C.medium.min ? "medium" : "low";
    return { ...r, score: +r.score.toFixed(3), deckScore: +r.deckScore.toFixed(3), edhrecScore: r.edhrecScore == null ? null : +r.edhrecScore.toFixed(3), confidence };
  }).filter((r, i) => r.deckScore >= minDeck && (i === 0 || r.score >= C.medium.min * 0.8));
  return { styles: top, features: f, usedEdhrec: !!themes };
}

function evidenceFor(features, roles, cards){
  const roleOf = { attach: ["equipment", "aura"], spells: ["instant", "sorcery"] };
  const out = [];
  for (const feat of features){
    for (const r of roleOf[feat] || [feat]){
      for (const [name, rs] of Object.entries(roles.byCard)) if (rs.includes(r) && !out.includes(name)) out.push(name);
    }
    if (out.length >= 6) break;
  }
  return out.slice(0, 6);
}
