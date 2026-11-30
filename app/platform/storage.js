// Device storage (NF-05). Two stores:
//   prefs  — small values (saved decks, settings): Capacitor Preferences in the app, localStorage in a browser.
//   bulk   — the data cache (card JSON etc.): IndexedDB (works in the iOS WKWebView), memory if unavailable.
// Nothing leaves the device.

import { isNative, call } from "./native.js";

// Capacitor Preferences (UserDefaults) in the app; localStorage in a browser.
export const prefs = {
  async get(key){
    if (isNative()) { try { const r = await call("Preferences", "get", { key }); return r.value ?? null; } catch {} }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async set(key, value){
    if (isNative()) { try { return await call("Preferences", "set", { key, value }); } catch {} }
    try { localStorage.setItem(key, value); } catch {}
  },
  async remove(key){
    if (isNative()) { try { return await call("Preferences", "remove", { key }); } catch {} }
    try { localStorage.removeItem(key); } catch {}
  }
};

/** IndexedDB key/value store with the get/set/remove shape cache.js expects. */
export function bulkStore(dbName = "decklab-cache"){
  const mem = new Map();
  let dbp = null;
  const open = () => dbp || (dbp = new Promise(res => {
    try {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("kv");
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
    } catch { res(null); }
  }));
  const tx = async (mode, fn) => { const db = await open(); if (!db) return null;
    return new Promise(res => { const t = db.transaction("kv", mode); const r = fn(t.objectStore("kv")); t.oncomplete = () => res(r && r.result); t.onerror = () => res(null); }); };
  return {
    async get(k){ if (mem.has(k)) return mem.get(k); const v = await tx("readonly", s => s.get(k)); return v ?? null; },
    async set(k, v){ mem.set(k, v); await tx("readwrite", s => s.put(v, k)); },
    async remove(k){ mem.delete(k); await tx("readwrite", s => s.delete(k)); }
  };
}

/* ---------------- saved decks ---------------- */
const KEY = "decklab.saved.v1";
export async function savedDecks(){ try { return JSON.parse((await prefs.get(KEY)) || "[]"); } catch { return []; } }
export async function saveDeck(entry){
  const list = (await savedDecks()).filter(d => d.id !== entry.id);
  list.unshift({ ...entry, savedAt: new Date().toISOString() });
  await prefs.set(KEY, JSON.stringify(list.slice(0, 50)));
}
export async function deleteDeck(id){ await prefs.set(KEY, JSON.stringify((await savedDecks()).filter(d => d.id !== id))); }
/** Export/import all saved decks as JSON text (NF-05). */
export async function exportDecks(){ return JSON.stringify({ app: "Deck Lab", version: 1, decks: await savedDecks() }, null, 1); }
export async function importDecks(text){
  const d = JSON.parse(text); if (!d || !Array.isArray(d.decks)) throw new Error("That isn’t a Deck Lab export.");
  for (const x of d.decks.reverse()) await saveDeck(x);
  return d.decks.length;
}
