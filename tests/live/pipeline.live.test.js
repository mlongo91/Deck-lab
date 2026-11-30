// End-to-end: real input → live sources → analysis → recommendations.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeInput, recommendFor } from "../../app/pipeline.js";
import { createCache, memoryStore } from "../../app/sources/cache.js";
import { fixture } from "../helpers.js";

const load = f => JSON.parse(readFileSync(new URL("../../app/data/" + f, import.meta.url), "utf8"));
const cache = createCache(memoryStore());

test("owner's Archidekt link → full analysis → recommendations", async () => {
  const steps = [];
  const s = await analyzeInput("https://archidekt.com/decks/6182278/golgari_elf_tribal", { load, cache, onProgress: x => steps.push(x) });
  assert.deepEqual(s.warnings, []);
  assert.equal(s.analysis.legality.ok, true);
  assert.equal(s.analysis.bracket.floor, 3);
  assert.equal(s.analysis.style.styles[0].id, "kindred");
  assert.ok(steps.length >= 3);
  const r = await recommendFor(s, { id: "improve" }, { cache });
  assert.ok(r.adds.length >= 5 && r.cuts.length >= 3);
});

test("owner's Moxfield download text → Voltron, Bracket 3", async () => {
  const s = await analyzeInput(fixture("moxfield_wyleth_download.txt"), { load, cache });
  assert.equal(s.analysis.style.styles[0].id, "voltron");
  assert.equal(s.analysis.bracket.floor, 3);
});

test("Moxfield and unsupported links give guidance, not a crash", async () => {
  await assert.rejects(analyzeInput("https://moxfield.com/decks/7HGwyHiwzE27ue2Jadlwdg", { load }), e => e.code === "moxfield");
  await assert.rejects(analyzeInput("https://archidekt.com/decks/999999999/nope", { load }), e => ["not-found", "private"].includes(e.code));
});
