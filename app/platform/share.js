// Inbound decks from the iOS share sheet / "Open in" (IMP-02, IMP-05).
// The native share extension (M6) hands text or a URL to the app; this module turns those events into
// one callback. In a browser it also accepts ?import=<text or url> for testing.

export function onIncomingDeck(handler){
  const q = new URLSearchParams(location.search).get("import");
  if (q) setTimeout(() => handler(q), 0);
  const app = globalThis.Capacitor && globalThis.Capacitor.Plugins && globalThis.Capacitor.Plugins.App;
  if (app && app.addListener){
    app.addListener("appUrlOpen", ev => {
      try {
        const u = new URL(ev.url);
        if (u.protocol === "decklab:"){ const v = u.searchParams.get("text") || u.searchParams.get("url"); if (v) handler(v); }
      } catch {}
    });
  }
}
