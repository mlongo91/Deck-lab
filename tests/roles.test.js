import { test } from "node:test";
import assert from "node:assert/strict";
import { roleIndex, assignRoles } from "../app/engine/roles.js";
import { CARDS, ROLES_JSON, deckFixture } from "./helpers.js";

const idx = roleIndex(ROLES_JSON);
const rolesOf = name => assignRoles([{ name, qty: 1 }], CARDS, idx).byCard[name] || [];

test("tag roles for staples", () => {
  assert.ok(rolesOf("Sol Ring").includes("ramp"));
  assert.ok(rolesOf("Cultivate").includes("ramp"));
  assert.ok(rolesOf("Demonic Tutor").includes("tutor"));
  assert.ok(rolesOf("Swords to Plowshares").includes("removal"));
  assert.ok(rolesOf("Counterspell").includes("counterspell"));
  assert.ok(rolesOf("Rhystic Study").includes("draw"));
  assert.ok(rolesOf("Armageddon").includes("mass-land-denial"));
  assert.ok(rolesOf("Time Warp").includes("extra-turn"));
});

test("type roles and text fallback", () => {
  assert.ok(rolesOf("Llanowar Elves").includes("creature"));
  assert.ok(rolesOf("Forest").includes("land"));
  assert.ok(rolesOf("Lightning Bolt").includes("instant"));
});

test("owner decks: role counts look like real decks", () => {
  for (const id of ["wyleth", "lathril"]){
    const { deck, cards } = deckFixture(id);
    const r = assignRoles([...deck.commanders, ...deck.main], cards, idx);
    assert.ok(r.counts.ramp >= 8, id + " ramp " + r.counts.ramp);
    assert.ok(r.counts.land >= 33, id + " lands " + r.counts.land);
    assert.ok(r.counts.removal >= 5, id + " removal " + r.counts.removal);
  }
  const w = deckFixture("wyleth"); const rw = assignRoles(w.deck.main, w.cards, idx);
  assert.ok(rw.counts.equipment >= 15, "Wyleth runs lots of equipment: " + rw.counts.equipment);
  const l = deckFixture("lathril"); const rl = assignRoles(l.deck.main, l.cards, idx);
  assert.ok(rl.counts["token-maker"] >= 5, "Lathril makes elf tokens: " + rl.counts["token-maker"]);
});
