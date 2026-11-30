import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchCommanderPage } from "../../app/sources/edhrec.js";

test("EDHREC commander page: themes, bracket mix, card stats", async () => {
  const p = await fetchCommanderPage(["Lathril, Blade of the Elves"]);
  assert.ok(p && p.numDecks > 1000);
  assert.ok(p.themes.some(t => t.slug === "elves"));
  assert.ok(Object.keys(p.brackets).length >= 3);
  const a = p.cards.find(c => c.name === "Elvish Archdruid");
  assert.ok(a && a.synergy > 0 && a.inclusion > 0.5);
});

test("partner pages resolve; unknown commanders return null", async () => {
  assert.ok(await fetchCommanderPage(["Tymna the Weaver", "Thrasios, Triton Hero"]));
  assert.equal(await fetchCommanderPage(["Not A Real Commander Zzz"]), null);
});
