// Scryfall card object → normalized Card (contract C-CARD-01). Pure.
//
// The engine never reads raw Scryfall fields directly; everything goes through this shape so a
// change in Scryfall's format is fixed in one place.

import { norm, typeParts } from "./text.js";

const FRONT_FACE_LAYOUTS = new Set(["transform", "modal_dfc", "flip", "adventure", "double_faced_token", "reversible_card", "prepare"]);

export function normalizeCard(r){
  const faces = (r.card_faces || []).map(f => ({
    name: f.name, typeLine: f.type_line || "", oracle: f.oracle_text || "", manaCost: f.mana_cost || "",
    power: f.power ?? null, toughness: f.toughness ?? null
  }));
  // Rule 903.3 / 712: a double-faced card's characteristics before the game are its front face's.
  const front = faces.length && FRONT_FACE_LAYOUTS.has(r.layout) ? faces[0] : null;
  const typeLine = r.type_line || faces.map(f => f.typeLine).join(" // ");
  const frontType = front ? front.typeLine : typeLine.split(" // ")[0];
  const oracle = r.oracle_text ?? faces.map(f => f.oracle).join("\n");
  const frontOracle = front ? front.oracle : (r.oracle_text ?? faces.map(f => f.oracle).join("\n"));
  const frontHasPT = front ? (front.power != null && front.toughness != null) : (r.power != null && r.toughness != null);
  const img = r.image_uris ? r.image_uris.normal : (faces.length && r.card_faces[0].image_uris ? r.card_faces[0].image_uris.normal : null);
  const usd = r.prices ? (r.prices.usd || r.prices.usd_foil || null) : null;
  return {
    oracleId: r.oracle_id || null,
    name: r.name,
    layout: r.layout || "normal",
    typeLine, frontType, front: typeParts(frontType),
    oracle, frontOracle, frontHasPT,
    manaCost: r.mana_cost ?? (faces[0] ? faces[0].manaCost : ""),
    cmc: r.cmc ?? 0,
    colorIdentity: r.color_identity || [],
    legality: (r.legalities && r.legalities.commander) || "unknown",
    gameChanger: r.game_changer === true,
    keywords: r.keywords || [],
    faces: faces.map(f => f.name),
    priceUsd: usd != null ? parseFloat(usd) : null,
    edhrecRank: r.edhrec_rank ?? null,
    image: img
  };
}

/** Build a lookup that finds a card by its full name or any face name ("Brazen Borrower"). */
export function indexCards(cards){
  const byName = new Map();
  for (const c of cards){
    byName.set(norm(c.name), c);
    for (const f of c.faces) if (!byName.has(norm(f))) byName.set(norm(f), c);
  }
  return { get: name => byName.get(norm(name)) || null, all: cards };
}
