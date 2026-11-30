// Archidekt adapter: deck id → raw deck JSON (C-ARCH-01). Native HTTP in the app avoids the browser
// CORS block seen on the website (ISS-02).
import { request } from "./http.js";
import { ImportError } from "../engine/importers.js";

export async function fetchArchidektDeck(id, opts = {}){
  let r;
  try { r = await request("https://archidekt.com/api/decks/" + id + "/", { fetchImpl: opts.fetchImpl }); }
  catch (e) { throw new ImportError("offline", "Couldn’t reach Archidekt. Check your connection and try again."); }
  if (r.status === 404) throw new ImportError("not-found", "Archidekt couldn’t find that deck. Check the link, or whether it was deleted.");
  if (r.status === 401 || r.status === 403) throw new ImportError("private", "That Archidekt deck is private. Make it public in Archidekt, or export it and paste the list.");
  if (!r.ok) throw new ImportError("http", "Archidekt returned an error (HTTP " + r.status + "). Try again, or export the deck and paste the list.");
  return r.data;
}
