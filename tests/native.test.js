// The app must use the native bridge for HTTP/storage when running in iOS (no CORS), and fall back otherwise.
import { test } from "node:test";
import assert from "node:assert/strict";
import { request } from "../app/sources/http.js";
import { prefs } from "../app/platform/storage.js";
import { runtimeLabel } from "../app/platform/native.js";

function fakeBridge(){
  const calls = [];
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", PluginHeaders: [{ name: "CapacitorHttp" }, { name: "Preferences" }],
    nativePromise: async (plugin, method, opts) => { calls.push([plugin, method, opts]);
      if (plugin === "CapacitorHttp") return { status: 200, data: { ok: true, url: opts.url }, headers: { "Retry-After": null } };
      if (plugin === "Preferences" && method === "get") return { value: "stored" };
      return {}; } };
  return calls;
}

test("in the iOS app, HTTP goes through CapacitorHttp via the bridge (not fetch)", async () => {
  const calls = fakeBridge();
  const saved = globalThis.fetch; globalThis.fetch = () => { throw new Error("fetch must not be used in the app"); };
  try {
    const r = await request("https://backend.commanderspellbook.com/estimate-bracket", { json: { main: [] } });
    assert.equal(r.status, 200); assert.equal(r.data.ok, true);
    assert.equal(calls[0][0], "CapacitorHttp"); assert.equal(calls[0][1], "request");
    assert.equal(calls[0][2].method, "POST"); assert.equal(calls[0][2].headers["Content-Type"], "application/json");
    assert.match(calls[0][2].headers["User-Agent"], /^DeckLab\//);
    assert.equal(runtimeLabel(), "ios app · native HTTP on");
  } finally { globalThis.fetch = saved; delete globalThis.Capacitor; }
});

test("in the app, prefs use the Preferences plugin", async () => {
  const calls = fakeBridge();
  try { assert.equal(await prefs.get("k"), "stored"); assert.deepEqual(calls[0].slice(0, 2), ["Preferences", "get"]); }
  finally { delete globalThis.Capacitor; }
});

test("outside the app, requests use fetch and the label says so", async () => {
  delete globalThis.Capacitor;
  let used = false;
  const r = await request("https://example.test/x", { fetchImpl: async () => { used = true; return { status: 200, ok: true, text: async () => "{\"a\":1}", headers: { get: () => null } }; } });
  assert.ok(used); assert.equal(r.data.a, 1);
  assert.equal(runtimeLabel(), "browser (web requests)");
});
