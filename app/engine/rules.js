// Commander deck legality (contract C-LEG-01). Pure.
// Every issue cites the Comprehensive Rules (effective 6 Nov 2026) or the Commander banned list.
//
// Legality = { ok, issues:[{severity:'error'|'warning', rule, code, message, cards:[]}],
//              colorIdentity:[], commanderPair:{ok, via, rule}|null, permissions }

import { norm, stripReminder, wordToNumber } from "./text.js";

/* ---------------------------- commanders ---------------------------- */

const is = (card, type) => card.front.types.includes(type);
const legendary = card => card.front.supertypes.includes("legendary");
const isBackground = card => legendary(card) && is(card, "enchantment") && /\bbackground\b/i.test(card.front.subtypes);

/** Rule 903.3 / 903.3a: can this card be a commander on its own? Uses the front face only. */
export function eligibleCommander(card){
  if (/can be your commander/i.test(card.frontOracle)) return true;
  if (!legendary(card)) return false;
  if (is(card, "creature")) return true;
  if (/\bvehicle\b/i.test(card.front.subtypes)) return true;
  if (/\bspacecraft\b/i.test(card.front.subtypes) && card.frontHasPT) return true;
  return false;
}

/** Partner-family abilities on a card's front face (rule 702.124a). */
export function partnerAbilities(card){
  const out = [];
  for (const rawLine of card.frontOracle.split("\n")){
    const line = stripReminder(rawLine);
    const pw = line.match(/^partner with (.+)$/i);
    if (pw) { out.push({ kind: "with", name: norm(pw[1]) }); continue; }
    for (const tok of line.split(/,\s*/)){
      const t = tok.trim();
      if (/^partner$/i.test(t)) out.push({ kind: "partner" });
      else if (/^partner\s*[—–-]\s*(.+)$/i.test(t)) out.push({ kind: "text", text: norm(t.replace(/^partner\s*[—–-]\s*/i, "")) });
      else if (/^friends forever$/i.test(t)) out.push({ kind: "text", text: "friends forever" });   // older printings
      else if (/^choose a background$/i.test(t)) out.push({ kind: "background" });
      else if (/^doctor['’]s companion$/i.test(t)) out.push({ kind: "doctor" });
    }
  }
  return out;
}

const isTimeLordDoctor = c => legendary(c) && is(c, "creature") && c.front.subtypes.trim().toLowerCase() === "time lord doctor";

/** Rule 702.124f–m: may these two cards be commanders together? */
export function partnerPair(a, b){
  const pa = partnerAbilities(a), pb = partnerAbilities(b);
  const has = (p, k) => p.some(x => x.kind === k);
  if (has(pa, "partner") && has(pb, "partner")) return { ok: true, via: "partner", rule: "702.124h" };
  for (const x of pa) if (x.kind === "text" && pb.some(y => y.kind === "text" && y.text === x.text))
    return { ok: true, via: "partner—" + x.text, rule: "702.124i" };
  if (pa.some(x => x.kind === "with" && x.name === norm(b.name)) && pb.some(y => y.kind === "with" && y.name === norm(a.name)))
    return { ok: true, via: "partner with", rule: "702.124j" };
  if ((has(pa, "background") && isBackground(b)) || (has(pb, "background") && isBackground(a)))
    return { ok: true, via: "choose a Background", rule: "702.124k" };
  if ((has(pa, "doctor") && isTimeLordDoctor(b)) || (has(pb, "doctor") && isTimeLordDoctor(a)))
    return { ok: true, via: "Doctor’s companion", rule: "702.124m" };
  return { ok: false, via: null, rule: "702.124f" };
}

/* ---------------------------- Rulebreaker (903.5e) ---------------------------- */

/** Read deck-construction permissions granted by the commanders' Rulebreaker abilities. */
export function rulebreakerPermissions(commanders){
  const perm = { anyLand: false, anyBasic: false, selectors: [], extraColorFor: null, noMaxSize: false, unparsed: [] };
  for (const c of commanders){
    for (const line of c.frontOracle.split("\n")){
      const m = line.match(/^Rulebreaker\s*[—–-]\s*(.+)$/i);
      if (!m) continue;
      const text = stripReminder(m[1]);
      let understood = false;
      if (/can have any land cards/i.test(text)) { perm.anyLand = true; understood = true; }
      if (/any basic land cards/i.test(text)) { perm.anyBasic = true; understood = true; }
      if (/no maximum deck size/i.test(text)) { perm.noMaxSize = true; understood = true; }
      const sel = text.match(/can have (.+?) cards(?: with mana value (\d+) or greater)? of any color identity/i);
      if (sel) {
        const minMv = sel[2] ? parseInt(sel[2], 10) : null;
        for (const term of sel[1].split(/\s+and\s+/i)) perm.selectors.push({ words: term.toLowerCase().split(/\s+/), minMv });
        understood = true;
      }
      const extra = text.match(/color identity of (.+?) cards in your deck can include one color of your choice/i);
      if (extra) { perm.extraColorFor = extra[1].toLowerCase().split(/\s+(?:and|or)\s+/); understood = true; }
      if (!understood) perm.unparsed.push({ commander: c.name, text });
    }
  }
  return perm;
}

function matchesSelector(card, sel){
  const words = [...card.front.types, ...card.front.subtypeWords, ...card.front.supertypes];
  const tl = card.typeLine.toLowerCase();
  const typeOk = sel.words.every(w => words.includes(w) || words.includes(w.replace(/s$/, "")) || tl.includes(w));
  return typeOk && (sel.minMv == null || (card.cmc ?? 0) >= sel.minMv);
}

/* ---------------------------- singleton exceptions (903.5b) ---------------------------- */

function copyLimit(card){
  if (card.front.supertypes.includes("basic") && card.front.types.includes("land")) return Infinity;
  if (/a deck can have any number of cards named/i.test(card.oracle)) return Infinity;
  const m = card.oracle.match(/a deck can have up to (\w+) cards named/i);
  if (m) return wordToNumber(m[1]) ?? 1;
  return 1;
}

/* ---------------------------- the check ---------------------------- */

/**
 * @param deck  DeckList (C-DECK-01)
 * @param cards card index from indexCards(): {get(name) → Card|null}
 */
export function checkLegality(deck, cards){
  const issues = [];
  const add = (severity, rule, code, message, list = []) => issues.push({ severity, rule, code, message, cards: list });

  const cmdrs = deck.commanders.map(e => ({ e, c: cards.get(e.name) }));
  const missing = [...cmdrs, ...deck.main.map(e => ({ e, c: cards.get(e.name) }))].filter(x => !x.c).map(x => x.e.name);
  if (missing.length) add("error", "—", "unknown-card", "Scryfall didn’t recognize " + missing.length + " card name" + (missing.length > 1 ? "s" : "") + ".", missing);

  // Commanders: count, eligibility, pairing.
  const commanders = cmdrs.map(x => x.c).filter(Boolean);
  let commanderPair = null;
  if (!deck.commanders.length) add("error", "903.3", "no-commander", "No commander identified. Pick one, or mark it in the list.");
  if (deck.commanders.length > 2) add("error", "702.124g", "too-many-commanders", "No partner ability allows more than two commanders.", deck.commanders.map(e => e.name));
  if (commanders.length === 2){
    const [a, b] = commanders;
    commanderPair = partnerPair(a, b);
    if (!commanderPair.ok) add("error", "702.124f", "bad-pair", a.name + " and " + b.name + " don’t share a partner ability that lets them be commanders together.", [a.name, b.name]);
    for (const c of commanders){
      const okAsBackground = commanderPair.ok && commanderPair.via === "choose a Background" && isBackground(c);
      if (!eligibleCommander(c) && !okAsBackground) add("error", "903.3", "ineligible-commander", c.name + " can’t be a commander: it isn’t a legendary creature, Vehicle, or Spacecraft with power/toughness, and doesn’t say it can be your commander.", [c.name]);
    }
  } else if (commanders.length === 1){
    const c = commanders[0];
    if (isBackground(c)) add("error", "702.124k", "background-alone", c.name + " is a Background. It can only be a commander alongside a commander with “choose a Background”.", [c.name]);
    else if (!eligibleCommander(c)) add("error", "903.3", "ineligible-commander", c.name + " can’t be a commander: it isn’t a legendary creature, Vehicle, or Spacecraft with power/toughness, and doesn’t say it can be your commander.", [c.name]);
  }

  // Deck size (903.5a; Rulebreaker may remove the maximum).
  const perm = rulebreakerPermissions(commanders);
  const size = deck.commanders.length + deck.main.reduce((s, e) => s + e.qty, 0);
  if (perm.noMaxSize ? size < 100 : size !== 100)
    add("error", "903.5a", "deck-size", "The deck has " + size + " cards. A Commander deck has exactly 100, including the commander" + (perm.noMaxSize ? " (this commander removes the maximum, so at least 100)." : "."));
  for (const u of perm.unparsed) add("warning", "903.5e", "rulebreaker-unknown", u.commander + " has a Rulebreaker ability Deck Lab can’t read yet, so color-identity results may be wrong: “" + u.text + "”", [u.commander]);

  // Color identity (903.4, 903.5c, 903.5d via Scryfall color_identity; Rulebreaker 903.5e).
  const ci = new Set(commanders.flatMap(c => c.colorIdentity));
  const extraUsed = new Set(); const extraCards = [];
  for (const e of deck.main){
    const c = cards.get(e.name); if (!c) continue;
    const bad = c.colorIdentity.filter(x => !ci.has(x));
    if (!bad.length) continue;
    const isLand = c.front.types.includes("land");
    if (perm.anyLand && isLand) continue;
    if (perm.anyBasic && isLand && c.front.supertypes.includes("basic")) continue;
    if (perm.selectors.some(s => matchesSelector(c, s))) continue;
    if (perm.extraColorFor && bad.length === 1 && perm.extraColorFor.some(t => c.front.types.includes(t.replace(/s$/, "").replace(/ies$/, "y")) || c.front.types.includes(t))) {
      extraUsed.add(bad[0]); extraCards.push(c.name); continue;
    }
    add("error", "903.5c", "color-identity", c.name + " has " + bad.join("/") + " in its color identity, which your commander" + (commanders.length > 1 ? "s don’t" : " doesn’t") + " have.", [c.name]);
  }
  if (extraUsed.size > 1) add("error", "903.5e", "rulebreaker-extra-color", "Your commander lets these cards use one extra color, but they use " + extraUsed.size + ": " + [...extraUsed].join(", ") + ".", extraCards);

  // Singleton (903.5b).
  const counts = new Map();
  for (const e of [...deck.commanders, ...deck.main]){
    const c = cards.get(e.name); const key = c ? norm(c.name) : norm(e.name);
    const cur = counts.get(key) || { name: c ? c.name : e.name, qty: 0, card: c };
    cur.qty += e.qty; counts.set(key, cur);
  }
  for (const { name, qty, card } of counts.values()){
    if (!card || qty <= 1) continue;
    const limit = copyLimit(card);
    if (qty > limit) add("error", "903.5b", "singleton", name + " appears " + qty + " times. " + (limit > 1 ? "This card allows up to " + limit + "." : "Other than basic lands, each card must have a different name."), [name]);
  }

  // Banned / not legal (Commander banned list via Scryfall).
  for (const { card } of counts.values()){
    if (!card) continue;
    if (card.legality === "banned") add("error", "banned list", "banned", card.name + " is banned in Commander.", [card.name]);
    else if (card.legality !== "legal") add("error", "banned list", "not-legal", card.name + " isn’t legal in Commander (" + card.legality.replace("_", " ") + ").", [card.name]);
  }

  // Companion: color identity (903.11a); its own deck requirement isn't checked yet (RUL-08).
  if (deck.companion){
    const c = cards.get(deck.companion.name);
    if (c){
      const bad = c.colorIdentity.filter(x => !ci.has(x));
      if (bad.length) add("error", "903.11a", "companion-identity", "Your companion " + c.name + " is outside your commander’s color identity.", [c.name]);
      add("warning", "702.139", "companion-unchecked", "Deck Lab doesn’t check " + c.name + "’s companion requirement yet.", [c.name]);
    }
  }

  return { ok: !issues.some(i => i.severity === "error"), issues, colorIdentity: [...ci], commanderPair, permissions: perm };
}
