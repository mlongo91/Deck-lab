// UI smoke test + screenshots at iPhone size (M5). Not part of `npm test` (needs a browser and network).
// Run: NODE_USE_ENV_PROXY=1 node tests/ui/screens.mjs [outDir]
// Cross-origin API calls are fulfilled by Node, standing in for the app's native HTTP (the browser
// alone would be blocked by CORS for Spellbook/EDHREC/Archidekt — the reason the app uses native HTTP).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = new URL("../../", import.meta.url).pathname;
const OUT = process.argv[2] || "/tmp/decklab-shots";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain" };
const server = createServer(async (req, res) => {
  try { let p = join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (p.endsWith("/")) p += "index.html"; const body = await readFile(p);
    res.writeHead(200, { "Content-Type": TYPES[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
await (await import("node:fs/promises")).mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark" });
const page = await ctx.newPage();
const errors = [], calls = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
await page.route(u => !u.href.startsWith(base), async route => {
  const r = route.request(); calls.push(new URL(r.url()).host);
  try {
    const resp = await fetch(r.url(), { method: r.method(), headers: { "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "DeckLab/0.2 (UI test)" }, body: r.postData() || undefined });
    const body = Buffer.from(await resp.arrayBuffer());
    await route.fulfill({ status: resp.status, body, headers: { "Content-Type": resp.headers.get("content-type") || "application/json", "Access-Control-Allow-Origin": "*" } });
  } catch (e) { await route.abort(); }
});
const shot = async name => { await page.screenshot({ path: OUT + "/" + name + ".png", fullPage: true }); console.log("shot", name); };

await page.goto(base + "/app/");
await page.waitForSelector("#deckInput"); await shot("01-import");
await page.fill("#deckInput", "https://archidekt.com/decks/6182278/golgari_elf_tribal");
await page.click("[data-action=analyze]");
await page.waitForSelector("[data-tab=overview]", { timeout: 60000 }); await shot("02-overview-lathril");
for (const t of ["legality", "bracket", "style", "deck"]){ await page.click(`[data-action=tab][data-tab=${t}]`); await page.waitForTimeout(150); await shot("03-" + t); }
await page.click("[data-action=tab][data-tab=improve]"); await page.click("[data-action=run-recs]");
await page.waitForSelector("text=Swaps", { timeout: 90000 }); await shot("04-improve");
await page.click("[data-action=goal][data-goal=bracket]"); await page.selectOption("#target", "2"); await page.click("[data-action=run-recs]");
await page.waitForSelector("text=Consider cutting", { timeout: 90000 }); await shot("05-bracket-down");
await page.click(".cardlink >> nth=0"); await page.waitForSelector(".sheet .body"); await page.waitForTimeout(600); await page.screenshot({ path: OUT + "/06-card-sheet.png" }); console.log("shot 06-card-sheet");
await page.click("[data-action=close-sheet]");
// Moxfield download text, and the Moxfield-link guidance
await page.click("[data-action=home]");
await page.fill("#deckInput", await readFile(ROOT + "tests/fixtures/moxfield_wyleth_download.txt", "utf8"));
await page.click("[data-action=analyze]"); await page.waitForSelector("[data-tab=overview]", { timeout: 60000 }); await shot("07-overview-wyleth");
await page.click("[data-action=home]"); await page.fill("#deckInput", "https://moxfield.com/decks/7HGwyHiwzE27ue2Jadlwdg"); await page.click("[data-action=analyze]");
await page.waitForSelector(".note.warn"); await shot("08-moxfield-guide");
// No commander marked: picker
await page.fill("#deckInput", "1 Tymna the Weaver\n1 Thrasios, Triton Hero\n1 Sol Ring\n96 Plains\n1 Island"); await page.click("[data-action=analyze]");
await page.waitForSelector("text=Which card is your commander?", { timeout: 60000 }); await shot("09-commander-picker");
await page.click("text=(partners)"); await page.waitForSelector("[data-tab=overview]", { timeout: 60000 }); await shot("09b-partners-chosen");
// light mode
await page.emulateMedia({ colorScheme: "light" }); await page.click("[data-action=home]"); await shot("10-import-light");
// Fit check across current iPhone widths: no page overflow and no element clipped/scrolling sideways (NF-01).
const FIT = async () => page.evaluate(() => {
  const bad = [];
  if (document.documentElement.scrollWidth > window.innerWidth + 1) bad.push("page " + document.documentElement.scrollWidth);
  for (const el of document.querySelectorAll("body *")){
    if (el.tagName === "TEXTAREA" || el.closest(".sheet[hidden]")) continue;
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > window.innerWidth + 1 || r.left < -1)) bad.push(el.tagName + "." + el.className + " [" + Math.round(r.left) + "," + Math.round(r.right) + "] " + (el.textContent || "").trim().slice(0, 30));
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible") bad.push("scrolls: " + el.tagName + "." + el.className);
  }
  return bad;
});
const fitProblems = [];
await page.emulateMedia({ colorScheme: "dark" });
await page.fill("#deckInput", "https://archidekt.com/decks/6182278/golgari_elf_tribal"); await page.click("[data-action=analyze]");
await page.waitForSelector("[data-tab=overview]", { timeout: 60000 });
for (const w of [375, 390, 402, 430, 440, 320]){
  await page.setViewportSize({ width: w, height: 844 });
  for (const t of ["overview", "legality", "bracket", "style", "deck", "improve"]){
    await page.click(`[data-action=tab][data-tab=${t}]`); await page.waitForTimeout(80);
    if (t === "improve"){ await page.click("[data-action=goal][data-goal=bracket]"); await page.selectOption("#target", "2"); await page.click("[data-action=run-recs]"); await page.waitForSelector("text=Consider cutting", { timeout: 90000 }); }
    for (const b of await FIT()) fitProblems.push(w + "pt " + t + ": " + b);
  }
  if (w === 375) await page.screenshot({ path: OUT + "/11-improve-375.png", fullPage: false });
  if (w === 440) await page.screenshot({ path: OUT + "/12-improve-440.png", fullPage: false });
}
console.log("fit problems:", fitProblems.length ? fitProblems.slice(0, 20) : "none");
const overflow = fitProblems.length > 0;
console.log("hosts called:", [...new Set(calls)].join(", "));
console.log("page errors:", errors.length ? errors : "none", "| horizontal overflow:", overflow);
await browser.close(); server.close();
if (errors.length || overflow) process.exit(1);
