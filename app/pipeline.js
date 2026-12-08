// The one place that joins sources (network) and engine (pure logic). The UI calls these two functions.
//   analyzeInput(input)          → Session {analysis, deckCards, edhrec, spellbook, data}
//   recommendFor(session, goal)  → Recs (C-REC-01)
// Failures of optional sources (Spellbook, EDHREC) degrade gracefully and are reported in session.warnings.

import { detectSource, importText, archidektToDeck, ImportError, MOXFIELD_GUIDE, assertLooksLikeDeck } from "./engine/importers.js";
import { analyze } from "./engine/analyze.js";
import { eligibleCommander } from "./engine/rules.js";
import { roleIndex } from "./engine/roles.js";
import { candidateNames, recommend } from "./engine/recommend.js";
import { fetchCards } from "./sources/scryfall.js";
import { estimateBracket, findMyCombos } from "./sources/spellbook.js";
import { fetchCommanderPage } from "./sources/edhrec.js";
import { fetchArchidektDeck } from "./sources/archidekt.js";

const DATA_FILES = { roles: "roles.json", brackets: "brackets.json", styles: "styles.json", recommend: "recommend.json", creatureTypes: "creature-types.json" };

/** Default loader: fetch next to this module (works in the app and in a browser). Node tests inject one. */
const defaultLoad = async file => (await fetch(new URL("./data/" + file, import.meta.url))).json();

let dataCache = null;
export async function loadData(load = defaultLoad){
  if (dataCache) return dataCache;
  const entries = await Promise.all(Object.entries(DATA_FILES).map(async ([k, f]) => [k, await load(f)]));
  const d = Object.fromEntries(entries);
  dataCache = { ...d, roleIndex: roleIndex(d.roles), creatureTypes: d.creatureTypes.types };
  return dataCache;
}

/** Turn user input (text or link) into a DeckList. */
export async function importDeck(input, opts = {}){
  const src = detectSource(input);
  if (src.kind === "empty") throw new ImportError("empty", "Paste a decklist or a deck link.");
  if (src.kind === "moxfield") throw new ImportError("moxfield", MOXFIELD_GUIDE);
  if (src.kind === "unsupported-link") throw new ImportError("unsupported", "Deck Lab can import Archidekt links, or a pasted list from any site.");
  if (src.kind === "archidekt") return archidektToDeck(await fetchArchidektDeck(src.id, opts));
  return importText(input);
}

/**
 * @param {string} input   decklist text or a deck link
 * @param {{cache?, load?, onProgress?:(step:string)=>void, fetchImpl?}} opts
 */
export async function analyzeInput(input, opts = {}){
  const step = s => opts.onProgress && opts.onProgress(s);
  const data = await loadData(opts.load);
  step("Reading the deck…");
  const deck = opts.deckOverride || await importDeck(input, opts);
  step("Looking up cards on Scryfall…");
  const names = [...deck.commanders, ...deck.main, ...(deck.companion ? [deck.companion] : [])].map(e => e.name);
  const { cards, notFound } = await fetchCards(names, opts);
  assertLooksLikeDeck(names, notFound);
  const warnings = [];
  if (notFound.length) warnings.push("Scryfall didn’t recognize: " + notFound.join(", "));
  step("Checking combos and bracket…");
  let spellbook = null, edhrec = null;
  const [sb, ed] = await Promise.allSettled([
    estimateBracket(deck, opts),
    deck.commanders.length ? fetchCommanderPage(deck.commanders.map(e => (cards.get(e.name) || e).name), opts) : Promise.resolve(null)
  ]);
  if (sb.status === "fulfilled") spellbook = sb.value; else warnings.push("Commander Spellbook was unreachable, so combos weren’t checked.");
  if (ed.status === "fulfilled") edhrec = ed.value; else warnings.push("EDHREC was unreachable, so play style and suggestions use the deck’s cards only.");
  if (ed.status === "fulfilled" && !ed.value && deck.commanders.length) warnings.push("EDHREC has no page for this commander yet.");
  const analysis = analyze({ deck, cards, roleIndex: data.roleIndex, spellbook, bracketRules: data.brackets, styleCatalog: data.styles, edhrec });
  return { analysis, deckCards: cards, edhrec, spellbook, almostCombos: null, warnings, data, input };
}

/** Eligible commander choices when the list didn't mark one (e.g. Moxfield's "Copy for Moxfield"). */
export function commanderChoices(session){
  return session.analysis.deck.main.map(e => session.deckCards.get(e.name)).filter(c => c && eligibleCommander(c)).map(c => c.name);
}

/** Re-run the analysis with the user's chosen commander(s), moved out of the main deck. */
export async function chooseCommanders(session, names, opts = {}){
  const pick = new Set(names);
  const d = session.analysis.deck;
  const deck = { ...d, commanders: [...d.commanders, ...names.map(name => ({ name, qty: 1 }))], main: d.main.filter(e => !pick.has(e.name)) };
  const text = [...deck.commanders.map(e => "1 " + e.name + " *CMDR*"), ...deck.main.map(e => e.qty + " " + e.name)].join("\n");
  return analyzeInput(text, { ...opts, deckOverride: deck });
}

/** @param goal {id, target?, styleId?}  @param opts {budget?, cache?, fetchImpl?} */
export async function recommendFor(session, goal, opts = {}){
  const { analysis, data } = session;
  if (session.almostCombos == null){
    try { session.almostCombos = (await findMyCombos(analysis.deck, opts)).almost; } catch { session.almostCombos = []; }
  }
  const names = candidateNames({ analysis, edhrec: session.edhrec, almostCombos: session.almostCombos });
  const { cards: candidates } = await fetchCards(names, opts);
  session.candidatesIndex = candidates;     // lets the UI show details for suggested cards
  return recommend({ goal, analysis, deckCards: session.deckCards, candidates, roleIndex: data.roleIndex, edhrec: session.edhrec,
    almostCombos: session.almostCombos, rules: data.brackets, settings: data.recommend, catalog: data.styles, budget: opts.budget ?? null, creatureTypes: data.creatureTypes });
}
