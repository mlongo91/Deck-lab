// Decklist text → DeckList (contract C-DECK-01). Pure; no network.
//
// DeckList = {
//   commanders: [{name, qty:1}],      // 0–2 entries (picker needed if 0)
//   companion:  {name} | null,
//   main:       [{name, qty}],        // everything else that counts toward 100
//   excluded:   [{name, qty, why}],   // sideboard / maybeboard lines, kept for transparency
//   unparsed:   [line],               // lines that didn't look like cards
//   source:     {kind, ref}
// }
//
// Handles: plain "1 Card", "1x Card", set codes and collector numbers, foil and other *markers*,
// Archidekt "[Category{flags}]" tags, "// Section" and "Section:" headers (Commander, Companion,
// Deck/Mainboard, Sideboard, Maybeboard, Considering), Arena headers, the MTGO/Moxfield
// download layout (commander alone after the sideboard), bare card names, "A/B" split names.

import { canonicalSlashes } from "./text.js";

const HEADER = {
  commander: /^(commanders?)$/i,
  companion: /^(companion)$/i,
  main: /^(deck|main ?deck|mainboard|main|creatures?|lands?|spells?|artifacts?|enchantments?|instants?|sorcer(y|ies)|planeswalkers?|battles?|other)$/i,
  excluded: /^(sideboard|maybeboard|maybe|considering|tokens?)$/i
};

/** Recognize a section header line; returns the section name or null. */
function headerOf(line){
  let t = line.trim();
  if (t.startsWith("//")) t = t.slice(2).trim();
  t = t.replace(/\s*\(\d+\)\s*$/, "").replace(/:$/, "").trim();   // "Creatures (30)", "SIDEBOARD:"
  for (const [section, re] of Object.entries(HEADER)) if (re.test(t)) return section;
  return null;
}

/** MTGO / Moxfield download: …, blank, "SIDEBOARD:", cards, blank, commander(s) alone at the end.
 *  Returns the line index where that final commander block starts, or -1. */
export function trailingCommanderStart(lines){
  const sb = lines.findIndex(l => /^\s*sideboard\s*:?\s*$/i.test(l));
  if (sb < 0) return -1;
  let end = lines.length - 1; while (end > sb && !lines[end].trim()) end--;
  let start = end; while (start > sb && lines[start - 1].trim()) start--;
  if (start <= sb + 1 || lines[start - 1].trim()) return -1;          // needs a blank line before it
  if (!lines.slice(sb + 1, start).some(l => l.trim())) return -1;      // a real sideboard sits between
  const block = lines.slice(start, end + 1).map(l => l.trim());
  if (block.length < 1 || block.length > 2) return -1;                 // one commander or two partners
  if (!block.every(l => /^1\s*[xX]?\s+\S/.test(l))) return -1;         // exactly one copy each
  return start;
}

/** Parse one card line into {qty, name, tags} or null. */
export function parseCardLine(raw){
  const line = raw.trim();
  let m = line.match(/^(\d+)\s*[xX]?\s+(.+)$/);
  let qty = 1, rest;
  if (m) { qty = parseInt(m[1], 10); rest = m[2]; }
  else if (/^[A-Za-z0-9"'À-ÿ]/.test(line) && !/:\s*$/.test(line)) rest = line;   // bare name
  else return null;

  const tags = [];
  rest = rest.replace(/\[([^\]]*)\]/g, (_, t) => { tags.push(t); return " "; });   // Archidekt categories
  const markers = [];
  rest = rest.replace(/\*([^*]+)\*/g, (_, t) => { markers.push(t.toUpperCase()); return " "; });  // *CMDR* *F*
  rest = rest
    .replace(/\s+\([A-Za-z0-9]{2,6}\)\s*[\w★-]*\s*$/, " ")    // "(CMR) 362", "(PLST) DOM-12"
    .replace(/\s+<[^>]*>\s*/g, " ")                        // "<foil>"
    .replace(/\s+#\S+/g, " ")                               // "#tag"
    .replace(/\s{2,}/g, " ").trim().replace(/[,;]$/, "");
  if (!rest || /^\d+$/.test(rest)) return null;
  return { qty, name: canonicalSlashes(rest), tags, markers };
}

/** Tag-based routing for Archidekt text exports, e.g. "[Commander{top}]", "[Maybeboard{noDeck}]". */
function sectionFromTags(tags){
  const all = tags.join(",");
  if (/\bcommander\b/i.test(all)) return "commander";
  if (/\bcompanion\b/i.test(all)) return "companion";
  if (/\{noDeck\}|\b(maybeboard|sideboard|considering)\b/i.test(all)) return "excluded";
  return null;
}

export function parseDeckText(text, source = { kind: "text", ref: null }){
  const lines = (text || "").split(/\r?\n/);
  const trailing = trailingCommanderStart(lines);
  const deck = { commanders: [], companion: null, main: [], excluded: [], unparsed: [], source };
  let section = "main";

  for (let i = 0; i < lines.length; i++){
    const raw = lines[i];
    if (!raw.trim()) continue;
    if (i === trailing) section = "commander";
    const h = headerOf(raw);
    if (h) { section = h; continue; }
    if (raw.trim().startsWith("//")) continue;                    // other comment lines
    const card = parseCardLine(raw);
    if (!card) { deck.unparsed.push(raw.trim()); continue; }

    let where = sectionFromTags(card.tags) || section;
    if (card.markers.includes("CMDR")) where = "commander";

    if (where === "commander") deck.commanders.push({ name: card.name, qty: 1 });
    else if (where === "companion") deck.companion = { name: card.name };
    else if (where === "excluded") deck.excluded.push({ name: card.name, qty: card.qty, why: "sideboard/maybeboard" });
    else deck.main.push({ name: card.name, qty: card.qty });
  }
  return deck;
}

/** Total cards that count toward the 100 (commanders + main; companion excluded, rule 903.5a). */
export const deckSize = deck => deck.commanders.length + deck.main.reduce((s, e) => s + e.qty, 0);
