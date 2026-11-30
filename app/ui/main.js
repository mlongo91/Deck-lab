// Deck Lab UI. One state object, one render(), event delegation via data-action. No framework.
import { html, raw, esc, pips, cardLink } from "./dom.js";
import { analyzeInput, recommendFor, commanderChoices, chooseCommanders } from "../pipeline.js";
import { createCache } from "../sources/cache.js";
import { bulkStore, savedDecks, saveDeck, deleteDeck } from "../platform/storage.js";
import { onIncomingDeck, readClipboard } from "../platform/share.js";
import { APP_VERSION } from "../sources/http.js";
import { partnerPair } from "../engine/rules.js";
import { runtimeLabel } from "../platform/native.js";

const cache = createCache(bulkStore());
const $app = document.getElementById("app"), $sheet = document.getElementById("sheet");

const S = {
  screen: "import",          // import | working | deck
  input: "", progress: "", error: null,
  session: null, tab: "overview",
  goal: { id: "improve", target: null, styleId: null }, budget: "",
  recs: null, recsLoading: false, recsError: null,
  saved: [], savedMsg: ""
};
const set = patch => { Object.assign(S, patch); render(); };

/* ------------------------------ actions ------------------------------ */
async function analyze(input){
  set({ screen: "working", input, progress: "Starting…", error: null, guide: null, recs: null, tab: "overview" });
  try {
    let session = await analyzeInput(input, { cache, onProgress: p => set({ progress: p }) });
    const choices = !session.analysis.deck.commanders.length ? commanderChoices(session) : [];
    if (choices.length === 1){ session = await chooseCommanders(session, choices, { cache, onProgress: p => set({ progress: p }) }); session.warnings.push("No commander was marked, so Deck Lab picked " + choices[0] + ", the only card that can be one."); }
    set({ session, screen: "deck", goal: { id: "improve", target: session.analysis.bracket.floor, styleId: (session.analysis.style.styles[0] || {}).id } });
  } catch (e){
    set({ screen: "import", error: e.message || String(e), errorKind: e.code === "moxfield" ? "warn" : "err", guide: e.code === "moxfield" ? "moxfield" : null });
  }
}

/** After Moxfield's Export → "Copy for Moxfield", one tap brings the copied list in (iOS shows its Paste bubble). */
async function pasteClipboard(){
  const text = await readClipboard();
  if (text.trim()) return analyze(text);
  set({ screen: "import", error: "Deck Lab couldn’t read the clipboard. Copy the deck in Moxfield first, or tap the box below and choose Paste.", errorKind: "warn", guide: null });
  const box = document.getElementById("deckInput"); if (box) box.focus();
}

async function pickCommander(value){
  const s = S.session, names = value.split("|");
  set({ screen: "working", progress: "Re-checking with " + names.join(" + ") + " as commander…" });
  try {
    const session = await chooseCommanders(s, names, { cache, onProgress: p => set({ progress: p }) });
    set({ session, screen: "deck", recs: null, tab: "overview", goal: { id: "improve", target: session.analysis.bracket.floor, styleId: (session.analysis.style.styles[0] || {}).id } });
  }
  catch (e){ set({ screen: "deck", error: e.message }); }
}

async function runRecs(){
  set({ recsLoading: true, recsError: null });
  try {
    const budget = parseFloat(S.budget);
    const recs = await recommendFor(S.session, S.goal, { cache, budget: isFinite(budget) && budget > 0 ? budget : null });
    set({ recs, recsLoading: false });
  } catch (e){ set({ recsLoading: false, recsError: e.message }); }
}

async function save(){
  const a = S.session.analysis;
  const name = a.deck.commanders.map(e => e.name).join(" + ") || "Untitled deck";
  await saveDeck({ id: name + "|" + a.deck.main.length, name, input: S.session.input, bracket: a.bracket.floor, style: (a.style.styles[0] || {}).name || "" });
  set({ saved: await savedDecks(), savedMsg: "Saved on this device." });
}

/* ------------------------------ views ------------------------------ */
const STATUS = ok => ok ? html`<span class="badge good">Legal</span>` : html`<span class="badge bad">Not legal</span>`;
const CONF = c => html`<span class="badge ${c === "high" ? "good" : c === "medium" ? "warn" : ""}">${c} confidence</span>`;

function importView(){
  return html`
  <header class="spread"><h1>Deck Lab</h1><span class="tiny">v${APP_VERSION}</span></header>
  <p class="sub">Commander deck analysis: legality, bracket, play style, and upgrades.</p>
  ${S.error ? html`<div class="note ${S.errorKind || "err"}" role="alert">${S.error}${S.guide === "moxfield" ? html`
    <div class="row" style="margin-top:10px"><button class="primary" data-action="paste-clipboard">Paste from clipboard</button></div>` : ""}</div>` : ""}
  <section class="panel">
    <h2>Paste a decklist or deck link</h2>
    <p class="sub">Any export (Moxfield, Archidekt, MTGO, Arena, plain text) or an Archidekt link. Mark your commander with *CMDR* if the list doesn’t say.</p>
    <label class="tiny" for="deckInput">Decklist or link</label>
    <textarea id="deckInput" placeholder="1 Lathril, Blade of the Elves *CMDR*&#10;1 Llanowar Elves&#10;…">${S.input}</textarea>
    <div class="row" style="margin-top:10px">
      <button class="primary" data-action="analyze">Analyze deck</button>
      <label class="btn" for="fileInput">Open a file</label>
      <input id="fileInput" type="file" accept=".txt,.dek,.dck,text/plain" hidden>
    </div>
  </section>
  ${S.saved.length ? html`<section class="panel"><h2>Saved decks</h2><ul class="list">${S.saved.map(d => html`
    <li class="spread"><button class="link" data-action="open-saved" data-id="${d.id}">${d.name}</button>
      <span class="row"><span class="badge gold">B${d.bracket}</span><button class="link" data-action="delete-saved" data-id="${d.id}" aria-label="Delete ${d.name}">Delete</button></span></li>`)}</ul></section>` : ""}
  ${footer()}`;
}

const working = () => html`<header><h1>Deck Lab</h1></header><section class="panel"><div class="progress"><span class="spinner" aria-hidden="true"></span><span>${S.progress}</span></div></section>`;

const TABS = [["overview", "Overview"], ["legality", "Legality"], ["bracket", "Bracket"], ["style", "Style"], ["improve", "Improve"], ["deck", "Deck"]];

function deckView(){
  const a = S.session.analysis;
  const cmdrs = a.deck.commanders.map(e => e.name);
  return html`
  <header class="spread">
    <div><button class="link" data-action="home">‹ New deck</button>
      <h1 style="font-size:clamp(20px,6vw,26px)">${cmdrs.length ? cmdrs.join(" + ") : "No commander yet"}</h1>
      <div class="row">${pips(a.legality.colorIdentity)} ${STATUS(a.legality.ok)} <span class="badge gold">Bracket ${a.bracket.floor}</span></div></div>
  </header>
  ${S.session.warnings.map(w => html`<div class="note warn">${w}</div>`)}
  ${S.error ? html`<div class="note err" role="alert">${S.error}</div>` : ""}
  ${!cmdrs.length ? html`${commanderPicker()}${deck()}${footer()}` : html`
  <nav class="tabs" aria-label="Sections"><div class="chips" role="tablist">${TABS.map(([id, label]) => html`<button class="chip" role="tab" aria-pressed="${S.tab === id}" data-action="tab" data-tab="${id}">${label}</button>`)}</div></nav>
  ${{ overview, legality, bracket, style, improve, deck }[S.tab]()}
  ${footer()}`}`;
}

function commanderPicker(){
  const choices = commanderChoices(S.session), cards = S.session.deckCards;
  const pairs = [];
  for (let i = 0; i < choices.length; i++) for (let j = i + 1; j < choices.length; j++)
    if (partnerPair(cards.get(choices[i]), cards.get(choices[j])).ok) pairs.push([choices[i], choices[j]]);
  return html`<section class="panel"><h2>Which card is your commander?</h2>
    <p class="sub">The list didn’t mark one. Pick it and Deck Lab checks legality, bracket and style.</p>
    ${pairs.map(p => html`<button class="primary" style="margin:4px 0" data-action="pick-commander" data-name="${p.join("|")}">${p[0]} + ${p[1]} (partners)</button>`)}
    ${choices.length ? html`<div class="row">${choices.map(n => html`<button data-action="pick-commander" data-name="${n}">${n}</button>`)}</div>`
      : html`<p class="sub">No card in this list can be a commander.</p>`}</section>`;
}

function overview(){
  const a = S.session.analysis, b = a.bracket, st = a.style.styles;
  const errors = a.legality.issues.filter(i => i.severity === "error");
  return html`
  <section class="panel"><div class="spread"><div><h3>Bracket</h3><div class="big">${b.floor}</div><div>${b.name}</div></div>
    <div style="flex:1;margin-left:12px"><p class="sub">${b.reasons.length ? b.reasons[0].text : "Nothing in the list needs more than Bracket 1."}</p>
    <button class="link" data-action="tab" data-tab="bracket">Why this bracket ›</button></div></div></section>
  <section class="panel"><h3>Play style <span class="tiny">(assessment)</span></h3>
    ${st.length ? html`<h2>${st[0].name}</h2><div class="row">${CONF(st[0].confidence)}${st[1] ? html`<span class="sub">also ${st.slice(1).map(s => s.name).join(", ")}</span>` : ""}</div><p class="sub">${st[0].describe}</p>` : html`<h2>No clear style yet</h2><p class="sub">The cards don’t lean strongly toward any one play style.</p>`}
    <button class="link" data-action="tab" data-tab="style">See the evidence ›</button></section>
  <section class="panel"><h3>Legality</h3>
    ${errors.length ? html`<p>${errors.length} problem${errors.length > 1 ? "s" : ""}: ${errors[0].message}</p>` : html`<p>Legal for Commander: 100 cards, singleton, on-color, nothing banned.</p>`}
    <button class="link" data-action="tab" data-tab="legality">Details ›</button></section>
  <section class="panel"><h3>Next</h3><p class="sub">Get suggestions for your goal: improve within this bracket, change bracket, lean into a style, fill gaps, or find cuts.</p>
    <div class="row"><button class="primary" data-action="tab" data-tab="improve">Get suggestions</button><button data-action="save">Save deck</button></div>
    ${S.savedMsg ? html`<p class="tiny">${S.savedMsg}</p>` : ""}</section>`;
}

function legality(){
  const L = S.session.analysis.legality;
  return html`<section class="panel"><h2>${L.ok ? "Legal" : "Not legal"}</h2>
    ${L.issues.length ? L.issues.map(i => html`<div class="issue ${i.severity}"><div class="spread"><strong>${i.severity === "error" ? "Problem" : "Note"}</strong><span class="tiny">CR ${i.rule}</span></div>
      <p>${i.message}</p>${i.cards.length ? html`<p class="sub">${i.cards.slice(0, 12).map((n, k) => html`${k ? ", " : ""}${cardLink(n)}`)}${i.cards.length > 12 ? " …" : ""}</p>` : ""}</div>`)
      : html`<p class="sub">No problems found. Checked: 100 cards (903.5a), singleton (903.5b), color identity (903.5c), commander eligibility (903.3) and partners (702.124), and the banned list.</p>`}
    <p class="tiny">Rule numbers are from the Comprehensive Rules effective 6 Nov 2026.</p></section>`;
}

function bracket(){
  const b = S.session.analysis.bracket, R = S.session.data.brackets;
  const def = R.brackets.find(x => x.n === b.floor);
  return html`
  <section class="panel"><div class="spread"><h2>Bracket ${b.floor}: ${b.name}</h2></div><p class="sub">${def.summary}</p>
    <h3>Why</h3>${b.reasons.length ? html`<ul class="list">${b.reasons.map(r => html`<li><span class="badge gold">needs ${r.to}+</span> ${r.text}<p class="sub">${r.cards.map((n, k) => html`${k ? ", " : ""}${cardLink(n)}`)}</p></li>`)}</ul>`
      : html`<p class="sub">No Game Changers, combos, mass land denial or extra turns, so the list itself allows Bracket 1.</p>`}
    <h3>Combos found</h3>${b.twoCardCombos.length ? html`<ul class="list">${b.twoCardCombos.map(c => html`<li>${c.cards.map((n, k) => html`${k ? " + " : ""}${cardLink(n)}`)} <span class="badge ${c.early ? "bad" : "warn"}">${c.early ? "early" : "late"}</span><p class="sub">${c.produces.join(", ")} · ${c.why}</p></li>`)}</ul>`
      : html`<p class="sub">${b.comboCheck === "live" ? "No two-card infinite combos." : "Combos weren’t checked."}</p>`}
    ${b.spellbookEstimate && b.spellbookEstimate.tag ? html`<h3>Second opinion</h3><p class="sub">Commander Spellbook rates this list “${b.spellbookEstimate.tag}”. Its letters don’t map one-to-one to brackets (R is roughly Bracket 4).</p>` : ""}
    <h3>Keep in mind</h3>${b.caveats.map(c => html`<p class="sub">${c}</p>`)}
    <p class="tiny">Rules: WotC Commander Brackets (beta), version ${b.rulesVersion}. Tutor limits were removed on 21 Oct 2025.</p></section>`;
}

function style(){
  const st = S.session.analysis.style, e = S.session.edhrec;
  return html`
  <section class="panel"><h2>Play style</h2><p class="sub">An assessment from what the cards do${st.usedEdhrec ? " and how other players build this commander" : ""}, not a fact about how the deck is piloted.</p>
    ${st.styles.map(s => html`<div style="margin-top:14px"><div class="spread"><strong>${s.name}</strong>${CONF(s.confidence)}</div>
      <div class="meter" aria-label="score ${Math.round(s.score * 100)} of 100"><span style="width:${Math.round(s.score * 100)}%"></span></div>
      <p class="sub">${s.describe}</p>${s.evidence.length ? html`<p class="tiny">Evidence: ${s.evidence.map((n, k) => html`${k ? ", " : ""}${cardLink(n)}`)}</p>` : ""}</div>`)}
  </section>
  ${e && e.themes.length ? html`<section class="panel"><h3>How others build ${e.commander}</h3><p class="sub">EDHREC themes across ${e.numDecks ? e.numDecks.toLocaleString() : "many"} decks:</p>
    <div class="row">${e.themes.slice(0, 8).map(t => html`<span class="badge">${t.name} · ${t.count.toLocaleString()}</span>`)}</div></section>` : ""}`;
}

function improve(){
  const a = S.session.analysis, G = S.session.data.recommend.goals, g = S.goal;
  const r = S.recs;
  return html`
  <section class="panel"><h2>What do you want?</h2>
    <div class="chips goals" role="radiogroup" aria-label="Goal">${G.map(x => html`<button class="chip" role="radio" aria-pressed="${g.id === x.id}" data-action="goal" data-goal="${x.id}">${x.name}</button>`)}</div>
    <p class="sub">${(G.find(x => x.id === g.id) || {}).describe}</p>
    ${g.id === "bracket" ? html`<label class="tiny" for="target">Target bracket (now ${a.bracket.floor})</label>
      <select id="target" data-action="target">${[1, 2, 3, 4].map(n => html`<option value="${n}" ${g.target === n ? raw("selected") : ""}>${n}: ${S.session.data.brackets.brackets[n - 1].name}</option>`)}</select>` : ""}
    ${g.id === "style" ? html`<label class="tiny" for="styleSel">Style</label>
      <select id="styleSel" data-action="style">${a.style.styles.map(s => html`<option value="${s.id}" ${g.styleId === s.id ? raw("selected") : ""}>${s.name}</option>`)}</select>` : ""}
    <div class="row" style="margin-top:10px"><label class="tiny" for="budget" style="flex:1">Max price per card (USD, optional)</label></div>
    <div class="row"><input id="budget" inputmode="decimal" placeholder="no limit" value="${S.budget}" data-action="budget" style="flex:1"><button class="primary" data-action="run-recs" ${S.recsLoading ? raw("disabled") : ""}>${S.recsLoading ? "Working…" : "Suggest"}</button></div>
  </section>
  ${S.recsError ? html`<div class="note err">${S.recsError}</div>` : ""}
  ${r ? recsView(r) : ""}`;
}

function recsView(r){
  const impact = x => x.bracketImpact.gameChanger ? html`<span class="badge warn">Game Changer</span>` : x.bracketImpact.completes ? html`<span class="badge warn">combo</span>` : "";
  return html`
  ${r.notes.map(n => html`<div class="note">${n}</div>`)}
  ${r.swaps.length ? html`<section class="panel"><h2>Swaps</h2><p class="sub">One-for-one, so the deck stays at 100.</p><ul class="list">${r.swaps.map(s => html`<li>${cardLink(s.cut)} <span class="gold">→</span> ${cardLink(s.add)}<p class="tiny">${s.reason}</p></li>`)}</ul></section>` : ""}
  ${r.adds.length ? html`<section class="panel"><h2>Add</h2><ul class="list">${r.adds.map(x => html`<li><div class="spread"><span>${cardLink(x.name)} ${impact(x)}</span><span class="tiny">${x.priceUsd != null ? "$" + x.priceUsd.toFixed(2) : ""}</span></div><p class="sub">${x.reason}</p><p class="tiny">Source: ${x.source}</p></li>`)}</ul></section>` : ""}
  ${r.cuts.length ? html`<section class="panel"><h2>Consider cutting</h2><ul class="list">${r.cuts.map(c => html`<li>${cardLink(c.name)}<p class="sub">${c.reason}</p></li>`)}</ul></section>` : ""}
  ${!r.adds.length && !r.cuts.length ? html`<div class="note">Nothing to suggest for this goal.</div>` : ""}`;
}

const GROUPS = [["Commander", c => false], ["Creatures", c => c.front.types.includes("creature")], ["Planeswalkers", c => c.front.types.includes("planeswalker")],
  ["Instants", c => c.front.types.includes("instant")], ["Sorceries", c => c.front.types.includes("sorcery")], ["Artifacts", c => c.front.types.includes("artifact")],
  ["Enchantments", c => c.front.types.includes("enchantment")], ["Battles", c => c.front.types.includes("battle")], ["Lands", c => c.front.types.includes("land")]];
const SHOW_ROLES = ["ramp", "draw", "removal", "board-wipe", "counterspell", "protection", "tutor", "recursion", "token-maker"];

function deck(){
  const a = S.session.analysis, cards = S.session.deckCards;
  const groups = new Map(GROUPS.map(([g]) => [g, []]));
  for (const e of a.deck.commanders) groups.get("Commander").push(e);
  for (const e of a.deck.main){ const c = cards.get(e.name); const g = c ? (GROUPS.slice(1).find(([, t]) => t(c)) || ["Other"])[0] : "Other"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(e); }
  const counts = a.roles.counts;
  return html`
  <section class="panel"><h3>Roles</h3><div class="row">${SHOW_ROLES.filter(r => counts[r]).map(r => html`<span class="badge">${r} ${counts[r]}</span>`)}<span class="badge">lands ${counts.land || 0}</span></div></section>
  ${[...groups].filter(([, l]) => l.length).map(([g, l]) => html`<section class="panel"><h3>${g} (${l.reduce((s, e) => s + e.qty, 0)})</h3><ul class="list">${l.map(e => {
    const rs = (a.roles.byCard[(cards.get(e.name) || {}).name] || []).filter(r => SHOW_ROLES.includes(r));
    return html`<li class="spread"><span>${e.qty > 1 ? e.qty + " " : ""}${cardLink(e.name)}</span><span class="tiny">${rs.join(" · ")}</span></li>`; })}</ul></section>`)}`;
}

const footer = () => html`<footer>Card data <a href="https://scryfall.com" target="_blank" rel="noopener">Scryfall</a> · combos <a href="https://commanderspellbook.com" target="_blank" rel="noopener">Commander Spellbook</a> · synergy <a href="https://edhrec.com" target="_blank" rel="noopener">EDHREC</a> · decks <a href="https://archidekt.com" target="_blank" rel="noopener">Archidekt</a><br>
  Deck Lab is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.<br>Free, no ads, decks stay on your device.<br><span class="tiny">Deck Lab ${APP_VERSION} · ${runtimeLabel()}</span></footer>`;

/* ------------------------------ card sheet ------------------------------ */
function showCard(name){
  const s = S.session;
  const c = (s && (s.deckCards.get(name) || (s.candidatesIndex && s.candidatesIndex.get(name)))) || null;
  $sheet.innerHTML = String(html`<div class="body" role="dialog" aria-modal="true" aria-label="${name}">
    <div class="spread"><h2>${name}</h2><button data-action="close-sheet" aria-label="Close">Close</button></div>
    ${c ? html`${c.image ? html`<img src="${c.image}" alt="${c.name}" loading="lazy">` : ""}<p class="tiny">${c.typeLine} · MV ${c.cmc}${c.priceUsd != null ? " · $" + c.priceUsd.toFixed(2) : ""}${c.gameChanger ? " · Game Changer" : ""}</p><p class="oracle">${c.oracle}</p>`
      : html`<p class="sub">Open it on <a href="https://scryfall.com/search?q=${encodeURIComponent('!"' + name + '"')}" target="_blank" rel="noopener">Scryfall</a>.</p>`}</div>`);
  $sheet.hidden = false;
  $sheet.querySelector("[data-action=close-sheet]").focus();
}

/* ------------------------------ wiring ------------------------------ */
function render(){
  $app.innerHTML = String(S.screen === "import" ? importView() : S.screen === "working" ? working() : deckView());
}

document.addEventListener("click", async ev => {
  const t = ev.target.closest("[data-action]"); if (!t) return;
  if (ev.target === $sheet || t.dataset.action === "close-sheet"){ $sheet.hidden = true; return; }
  const a = t.dataset.action;
  if (a === "analyze"){ const v = document.getElementById("deckInput").value; analyze(v); }
  else if (a === "paste-clipboard") pasteClipboard();
  else if (a === "tab"){ set({ tab: t.dataset.tab }); window.scrollTo(0, 0); }
  else if (a === "home") set({ screen: "import", session: null, error: null, guide: null, savedMsg: "" });
  else if (a === "card") showCard(t.dataset.name);
  else if (a === "goal") set({ goal: { ...S.goal, id: t.dataset.goal }, recs: null });
  else if (a === "run-recs") runRecs();
  else if (a === "save") save();
  else if (a === "pick-commander") pickCommander(t.dataset.name);
  else if (a === "open-saved"){ const d = S.saved.find(x => x.id === t.dataset.id); if (d) analyze(d.input); }
  else if (a === "delete-saved"){ await deleteDeck(t.dataset.id); set({ saved: await savedDecks() }); }
});
$sheet.addEventListener("click", ev => { if (ev.target === $sheet) $sheet.hidden = true; });
document.addEventListener("keydown", ev => { if (ev.key === "Escape") $sheet.hidden = true; });
document.addEventListener("change", ev => {
  const t = ev.target;
  if (t.id === "fileInput" && t.files && t.files[0]){ t.files[0].text().then(text => analyze(text)); }
  else if (t.dataset.action === "target") set({ goal: { ...S.goal, target: parseInt(t.value, 10) }, recs: null });
  else if (t.dataset.action === "style") set({ goal: { ...S.goal, styleId: t.value }, recs: null });
});
document.addEventListener("input", ev => { if (ev.target.dataset.action === "budget") S.budget = ev.target.value; else if (ev.target.id === "deckInput") S.input = ev.target.value; });

onIncomingDeck(v => analyze(v));
savedDecks().then(saved => set({ saved }));
render();
