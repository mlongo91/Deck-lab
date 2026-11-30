import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateBracket, findMyCombos } from "../../app/sources/spellbook.js";
import { parseDeckText } from "../../app/engine/parse.js";
import { norm } from "../../app/engine/text.js";
import { fixture } from "../helpers.js";

const deckOf = main => ({ commanders: [{ name: "Atraxa, Praetors' Voice", qty: 1 }], main: main.map(name => ({ name, qty: 1 })) });

test("estimate-bracket: shape, flags, two-card classification", async () => {
  const r = await estimateBracket(deckOf(["Thassa's Oracle", "Demonic Consultation", "Demonic Tutor", "Armageddon", "Time Warp"]));
  assert.ok(typeof r.tag === "string");
  assert.equal(r.flags[norm("Demonic Tutor")].gameChanger, true);
  assert.equal(r.flags[norm("Armageddon")].massLandDenial, true);
  assert.equal(r.flags[norm("Time Warp")].extraTurn, true);
  const tc = r.combos.find(c => c.cards.includes("Thassa's Oracle"));
  assert.ok(tc && tc.twoCard === "definitely" && tc.produces.includes("Win the game"));
});

test("find-my-combos: almostIncluded lists the missing piece", async () => {
  const r = await findMyCombos(deckOf(["Thassa's Oracle"]));
  const c = r.almost.find(x => x.cards.includes("Demonic Consultation"));
  assert.ok(c, "Consultation suggested to complete Thassa's Oracle");
  assert.deepEqual(c.missing, ["Demonic Consultation"]);
});

test("full split/double-faced names are accepted (owner's Wyleth deck)", async () => {
  const r = await estimateBracket(parseDeckText(fixture("moxfield_wyleth_download.txt")));
  assert.ok(r.flags[norm("Wear // Tear")], "Wear // Tear recognized");
  assert.equal(Object.keys(r.flags).length, 79, "all distinct cards echoed back");
});
