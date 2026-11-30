// Device storage (NF-05). Two stores:
//   prefs  — small values (saved decks, settings): Capacitor Preferences in the app, localStorage in a browser.
//   bulk   — the data cache (card JSON etc.): IndexedDB (works in the iOS WKWebView), memory if unavailable.
// Nothing leaves the device.

const cap = () => globalThis.Capacitor;
const prefsPlugin = () => { const c = cap(); return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Preferences; };

export const prefs = {
  async get(key){
    const p = prefsPlugin(); if (p) { const r = await p.get({ key }); return r.value ?? null; }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async set(key, value){
    const p = prefsPlugin(); if (p) return p.set({ key, value });
    try { localStorage.setItem(key, value); } catch {}
  },
  async remove(key){
    const p = prefsPlugin(); if (p) return p.remove({ key });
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
