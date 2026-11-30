import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDeckText, deckSize, parseCardLine } from "../app/engine/parse.js";
import { fixture } from "./helpers.js";

const names = l => l.map(e => e.name);

test("Moxfield/MTGO download: commander after sideboard (owner's Wyleth, E-04)", () => {
  const d = parseDeckText(fixture("moxfield_wyleth_download.txt"));
  assert.deepEqual(names(d.commanders), ["Wyleth, Soul of Steel"]);
  assert.equal(deckSize(d), 100);
  assert.equal(d.excluded.length, 60);
  assert.ok(!d.main.some(e => e.name === "Abrade"));
  assert.ok(names(d.main).includes("Wear // Tear") && names(d.main).includes("Response // Resurgence"));
});

test("trailing partner pair after sideboard", () => {
  const d = parseDeckText("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n\n1 Tymna the Weaver\n1 Thrasios, Triton Hero\n");
  assert.deepEqual(names(d.commanders), ["Tymna the Weaver", "Thrasios, Triton Hero"]);
});

test("sideboard edge cases never invent commanders", () => {
  assert.deepEqual(parseDeckText("1 Atraxa *CMDR*\n1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n1 Bonesplitter\n1 Condemn\n").commanders.map(c => c.name), ["Atraxa"]);
  assert.equal(parseDeckText("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n").commanders.length, 0);
  assert.equal(parseDeckText("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n\n4 Plains\n").commanders.length, 0);
  assert.equal(parseDeckText("1 Sol Ring\n\nSIDEBOARD:\n\n1 Abrade\n1 Condemn\n").commanders.length, 0);
});

test("*CMDR* marker, set codes, collector numbers, foil markers, Archidekt tags", () => {
  const d = parseDeckText("1 Zimone, Infinite Analyst *CMDR*\n1 Sol Ring (CMM) 464\n1x Cultivate [Ramp]\n1 Disenchant (PLST) M20-14\n1 Wyleth, Soul of Steel (CMR) 362 *F*\n");
  assert.deepEqual(names(d.commanders), ["Zimone, Infinite Analyst"]);
  assert.deepEqual(names(d.main), ["Sol Ring", "Cultivate", "Disenchant", "Wyleth, Soul of Steel"]);
});

test("// section headers (Archidekt/Moxfield text)", () => {
  const d = parseDeckText("// Commander\n1 Lathril, Blade of the Elves\n// Mainboard\n1 Llanowar Elves\n// Maybeboard\n1 Elvish Mystic\n");
  assert.deepEqual(names(d.commanders), ["Lathril, Blade of the Elves"]);
  assert.deepEqual(names(d.main), ["Llanowar Elves"]);
  assert.deepEqual(names(d.excluded), ["Elvish Mystic"]);
});

test("Arena-style headers with companion", () => {
  const d = parseDeckText("Commander\n1 Atraxa, Praetors' Voice\n\nCompanion\n1 Lurrus of the Dream-Den\n\nDeck\n1 Sol Ring\n35 Forest\n");
  assert.deepEqual(names(d.commanders), ["Atraxa, Praetors' Voice"]);
  assert.equal(d.companion.name, "Lurrus of the Dream-Den");
  assert.equal(deckSize(d), 37);
});

test("Archidekt text export tags route commander and maybeboard", () => {
  const d = parseDeckText("1x Lathril, Blade of the Elves (khm) 170 [Commander{top}]\n1x Llanowar Elves (dom) 168 [Elf Plan]\n1x Elvish Mystic (m14) 169 [Maybeboard{noDeck}{noPrice},Ramp]\n");
  assert.deepEqual(names(d.commanders), ["Lathril, Blade of the Elves"]);
  assert.deepEqual(names(d.main), ["Llanowar Elves"]);
  assert.deepEqual(names(d.excluded), ["Elvish Mystic"]);
});

test("type headers with counts, bare names, double-faced names kept intact", () => {
  const d = parseDeckText("Creatures (2)\n1 Llanowar Elves\nBrazen Borrower\nLands (1)\n1 Darkbore Pathway // Slitherbore Pathway\n");
  assert.deepEqual(names(d.main), ["Llanowar Elves", "Brazen Borrower", "Darkbore Pathway // Slitherbore Pathway"]);
});

test("unparseable lines are reported, not silently dropped", () => {
  const d = parseDeckText("1 Sol Ring\n----\n");
  assert.deepEqual(d.unparsed, ["----"]);
});

test("parseCardLine quantities", () => {
  assert.deepEqual(parseCardLine("15 Plains").qty, 15);
  assert.deepEqual(parseCardLine("2x Relentless Rats").name, "Relentless Rats");
});
