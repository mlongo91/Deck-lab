// Inbound decks from the iOS share sheet / "Open in" (IMP-02, IMP-05).
// The native share extension (M6) hands text or a URL to the app; this module turns those events into
// one callback. In a browser it also accepts ?import=<text or url> for testing.

import { listen } from "./native.js";

export function onIncomingDeck(handler){
  const q = new URLSearchParams(location.search).get("import");
  if (q) setTimeout(() => handler(q), 0);
  {
    listen("App", "appUrlOpen", ev => {
      try {
        const u = new URL(ev.url);
        if (u.protocol === "decklab:"){ const v = u.searchParams.get("text") || u.searchParams.get("url"); if (v) handler(v); }
        // "Open in Deck Lab" from Files/Mail: iOS copies the file into the app's Inbox and opens a file:// URL.
        else if (u.protocol === "file:"){
          const src = globalThis.Capacitor && globalThis.Capacitor.convertFileSrc ? globalThis.Capacitor.convertFileSrc(ev.url) : ev.url;
          fetch(src).then(r => r.text()).then(t => { if (t && t.trim()) handler(t); }).catch(() => handler(""));
        }
      } catch {}
    });
  }
}
