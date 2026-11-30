// The share extension (ios/App/ShareExtension) opens decklab://import?text=… or ?url=…; the app must decode it exactly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deckFromLink } from "../app/platform/share.js";

// Same encoding as ShareViewController.importURL: URLComponents query encoding, then "+" escaped as %2B.
const encode = encodeURIComponent;

test("a shared decklist comes back line for line, including + and *CMDR*", () => {
  const list = "1 Lathril, Blade of the Elves *CMDR*\n1 Llanowar Elves\n1 +2 Mace\n1 Wear // Tear";
  assert.equal(deckFromLink("decklab://import?text=" + encode(list)), list);
});

test("a literal + in the link is still a + (the extension escapes it), and a space-encoded one is a space", () => {
  assert.equal(deckFromLink("decklab://import?text=1%20%2B2%20Mace"), "1 +2 Mace");
  assert.equal(deckFromLink("decklab://import?text=1+Sol+Ring"), "1 Sol Ring");
});

test("a shared web link is returned as the URL", () => {
  const url = "https://archidekt.com/decks/6182278/golgari_elf_tribal";
  assert.equal(deckFromLink("decklab://import?url=" + encode(url)), url);
});

test("other or empty links give nothing", () => {
  assert.equal(deckFromLink("decklab://import"), null);
  assert.equal(deckFromLink("decklab://import?text=%20%20"), null);
  assert.equal(deckFromLink("https://example.com/?text=x"), null);
  assert.equal(deckFromLink("not a url"), null);
});
