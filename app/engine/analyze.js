// Orchestrates the engine over already-fetched data. Pure.
// M1 scope: legality. Bracket, style and recommendations are added in M2–M4.

import { checkLegality } from "./rules.js";

export function analyze({ deck, cards }){
  return { deck, legality: checkLegality(deck, cards) };
}
