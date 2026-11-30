// Tiny safe templating: html`...` escapes every interpolated value unless it is raw() or an array of html results.
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ESC[c]);
class Raw { constructor(s){ this.s = s; } toString(){ return this.s; } }
export const raw = s => new Raw(s);
const part = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join("") : v === false || v == null ? "" : esc(v);
export const html = (strings, ...vals) => raw(strings.reduce((out, s, i) => out + s + (i < vals.length ? part(vals[i]) : ""), ""));
export const pips = colors => html`<span class="pips" aria-label="${(colors.length ? colors.join(" ") : "colorless")}">${(colors.length ? colors : ["C"]).map(c => html`<span class="pip ${c}"></span>`)}</span>`;
export const cardLink = name => html`<button class="cardlink" data-action="card" data-name="${name}">${name}</button>`;
