// The one doorway to native iOS features. Uses the Capacitor native bridge that iOS injects into the
// WebView (window.Capacitor.nativePromise / addListener). We don't load @capacitor/core's JS, so
// Capacitor.Plugins is NOT populated in this no-build app; calling the bridge directly avoids that trap.

export function bridge(){
  const c = globalThis.Capacitor;
  return c && typeof c.isNativePlatform === "function" && c.isNativePlatform() && typeof c.nativePromise === "function" ? c : null;
}
export const isNative = () => !!bridge();
/** Call a native plugin method; resolves with its result. */
export const call = (plugin, method, options = {}) => bridge().nativePromise(plugin, method, options);
/** Subscribe to a native plugin event; returns {remove} or null outside the app. */
export const listen = (plugin, event, cb) => { const b = bridge(); return b && typeof b.addListener === "function" ? b.addListener(plugin, event, cb) : null; };
/** Plugins the native side registered (diagnostics; PluginHeaders is injected by iOS). */
export const nativePlugins = () => { const c = globalThis.Capacitor; return c && Array.isArray(c.PluginHeaders) ? c.PluginHeaders.map(h => h.name) : []; };
/** Short description of where the app is running, shown in the footer (diagnostics, per CLAUDE.md lessons). */
export function runtimeLabel(){
  const b = bridge(); if (!b) return "browser (web requests)";
  const ps = nativePlugins();
  return (b.getPlatform ? b.getPlatform() : "native") + " app · native HTTP " + (ps.length ? (ps.includes("CapacitorHttp") ? "on" : "missing") : "on");
}
