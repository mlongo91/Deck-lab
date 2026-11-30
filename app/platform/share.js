// Inbound decks from the iOS share sheet / "Open in" (IMP-02, IMP-05).
// The native share extension (M6) hands text or a URL to the app; this module turns those events into
// one callback. In a browser it also accepts ?import=<text or url> for testing.

import { listen, call, isNative, nativePlugins } from "./native.js";

/** Text on the clipboard, or "" if there is none or it can't be read. In the iOS app this uses the native
 *  Clipboard plugin (the WebView's navigator.clipboard didn't work on device, E-14); iOS may ask "Allow Paste?". */
export async function readClipboard(){
  try {
    if (isNative() && nativePlugins().includes("Clipboard")){
      const r = await call("Clipboard", "read");
      return r && r.type === "text/plain" && typeof r.value === "string" ? r.value : "";
    }
    return globalThis.navigator && navigator.clipboard && navigator.clipboard.readText ? (await navigator.clipboard.readText()) || "" : "";
  } catch { return ""; }
}

/** decklab://import?text=<decklist> or ?url=<deck link>, as built by the share extension (M6b). */
export function deckFromLink(link){
  try {
    const u = new URL(link);
    if (u.protocol !== "decklab:") return null;
    const v = u.searchParams.get("text") || u.searchParams.get("url");
    return v && v.trim() ? v : null;
  } catch { return null; }
}

export function onIncomingDeck(handler){
  const q = new URLSearchParams(location.search).get("import");
  if (q) setTimeout(() => handler(q), 0);
  {
    listen("App", "appUrlOpen", ev => {
      try {
        const u = new URL(ev.url);
        if (u.protocol === "decklab:"){ const v = deckFromLink(ev.url); if (v) handler(v); }
        // "Open in Deck Lab" from Files/Mail: iOS copies the file into the app's Inbox and opens a file:// URL.
        else if (u.protocol === "file:"){
          const src = globalThis.Capacitor && globalThis.Capacitor.convertFileSrc ? globalThis.Capacitor.convertFileSrc(ev.url) : ev.url;
          fetch(src).then(r => r.text()).then(t => { if (t && t.trim()) handler(t); }).catch(() => handler(""));
        }
      } catch {}
    });
  }
}
