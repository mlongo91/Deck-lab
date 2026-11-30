// Shared text helpers for the engine. Pure functions only.

/** Normalize a card name for lookups: strip accents, unify apostrophes, lowercase, collapse spaces. */
export const norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[’‘`]/g, "'").toLowerCase().replace(/\s+/g, " ").trim();

/** Scryfall writes split / double-faced names as "A // B". Exports often use "A/B" or "A // B". */
export const canonicalSlashes = name => name.replace(/\s*\/{1,2}\s*/g, " // ");

const NUMBER_WORDS = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10 };
export const wordToNumber = w => (/^\d+$/.test(w) ? parseInt(w, 10) : NUMBER_WORDS[(w || "").toLowerCase()] ?? null);

/** Split a type line ("Legendary Artifact Creature — Time Lord Doctor") into parts. */
export function typeParts(typeLine){
  const [left, right = ""] = (typeLine || "").split(/\s+[—-]\s+/);
  const SUPER = new Set(["legendary","basic","snow","world","ongoing","elite","host"]);
  const words = left.split(/\s+/).filter(Boolean);
  return {
    supertypes: words.filter(w => SUPER.has(w.toLowerCase())).map(w => w.toLowerCase()),
    types: words.filter(w => !SUPER.has(w.toLowerCase())).map(w => w.toLowerCase()),
    subtypes: right.trim(),               // kept as a string: "Time Lord Doctor" is one multi-word subtype
    subtypeWords: right.split(/\s+/).filter(Boolean).map(w => w.toLowerCase())
  };
}

/** Remove parenthesized reminder text (rule 207.2). */
export const stripReminder = s => (s || "").replace(/\s*\([^)]*\)/g, "").trim();
