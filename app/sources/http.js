// One HTTP layer for every source (DAT-01, DAT-02).
// In the iOS app, requests go through Capacitor's native HTTP (no browser CORS rules).
// In a browser or Node tests, they use fetch. Callers get {status, ok, data}.

export const APP_VERSION = "0.2.0";
export const USER_AGENT = "DeckLab/" + APP_VERSION + " (Commander deck analyzer; iOS)";

const nativeHttp = () => {
  const cap = globalThis.Capacitor;
  return cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.CapacitorHttp
    ? cap.Plugins.CapacitorHttp : null;
};

export class HttpError extends Error {
  constructor(status, url, message){ super(message || "HTTP " + status + " from " + new URL(url).host); this.status = status; this.url = url; }
}

/**
 * @param {string} url
 * @param {{method?:string, json?:any, headers?:object, timeoutMs?:number, fetchImpl?:Function}} opts
 */
export async function request(url, opts = {}){
  // 429 / 503: back off and retry (Retry-After if given, else 1s, 2s, 4s).
  for (let attempt = 0; ; attempt++){
    const r = await requestOnce(url, opts);
    if ((r.status !== 429 && r.status !== 503) || attempt >= (opts.retries ?? 3)) return r;
    const ra = parseFloat(r.retryAfter); const wait = (isFinite(ra) ? ra * 1000 : 1000 * 2 ** attempt);
    await new Promise(res => setTimeout(res, Math.min(wait, 15000)));
  }
}

async function requestOnce(url, opts){
  const method = opts.method || (opts.json !== undefined ? "POST" : "GET");
  const headers = { "Accept": "application/json", "User-Agent": USER_AGENT, ...(opts.headers || {}) };
  if (opts.json !== undefined) headers["Content-Type"] = "application/json";
  const native = !opts.fetchImpl && nativeHttp();
  if (native){
    const r = await native.request({ url, method, headers, data: opts.json, connectTimeout: opts.timeoutMs || 20000, readTimeout: opts.timeoutMs || 20000 });
    return { status: r.status, ok: r.status >= 200 && r.status < 300, data: r.data, retryAfter: r.headers && (r.headers["Retry-After"] || r.headers["retry-after"]) };
  }
  const f = opts.fetchImpl || globalThis.fetch;
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs || 20000);
  try {
    const r = await f(url, { method, headers, body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined, signal: ctrl.signal });
    const text = await r.text();
    let data = text; try { data = JSON.parse(text); } catch {}
    return { status: r.status, ok: r.ok, data, retryAfter: r.headers.get("retry-after") };
  } finally { clearTimeout(timer); }
}

/** Serialize calls to one host with a minimum gap (Scryfall asks for ~50–100 ms between requests). */
export function throttle(minGapMs){
  let last = 0, chain = Promise.resolve();
  return fn => {
    const run = chain.then(async () => {
      const wait = last + minGapMs - Date.now();
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      last = Date.now();
      return fn();
    });
    chain = run.catch(() => {});
    return run;
  };
}
