// TTL cache over a key/value store (DAT-03). The store is injected so the same code runs on
// Capacitor Preferences (app), localStorage (browser) or a Map (tests).

export function memoryStore(){
  const m = new Map();
  return { async get(k){ return m.has(k) ? m.get(k) : null; }, async set(k, v){ m.set(k, v); }, async remove(k){ m.delete(k); } };
}

export function createCache(store, now = () => Date.now()){
  return {
    async get(key){
      const raw = await store.get(key); if (raw == null) return null;
      try { const { exp, val } = JSON.parse(raw); if (exp && exp < now()) { await store.remove(key); return null; } return val; }
      catch { return null; }
    },
    async set(key, val, ttlMs){ await store.set(key, JSON.stringify({ exp: ttlMs ? now() + ttlMs : 0, val })); },
    /** Get from cache, or compute with fn() and store. */
    async wrap(key, ttlMs, fn){ const hit = await this.get(key); if (hit != null) return hit; const v = await fn(); if (v != null) await this.set(key, v, ttlMs); return v; }
  };
}

export const DAY = 24 * 60 * 60 * 1000;
