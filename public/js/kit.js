// Small building blocks shared by every screen. Nothing here needs the DOM except morph().
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const val = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : v === null || v === undefined || v === false || v === true ? '' : esc(v));
// Tagged template: everything put into it is escaped unless it came from h or raw.
export const h = (parts, ...vals) => new Raw(parts.reduce((out, p, i) => out + val(vals[i - 1]) + p));
export const act = (a) => h` data-a="${JSON.stringify(a)}"`;  // send a move to the server
export const set = (u) => h` data-u="${JSON.stringify(u)}"`;  // change something only on this phone
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// ---------- Characters: five digits = color, head, eyes, mouth, hat ----------
export const SKINS = ['#ff6b57', '#ffd23f', '#2bb3a3', '#4a8fe7', '#ff9ec4', '#9bcf53', '#f58a2c', '#b086e8', '#f3e3c3', '#6fcdf0'];
const DARK = ['#d44733', '#e0ab10', '#1a8a7c', '#2f6cbd', '#e0739f', '#74a834', '#cc6713', '#8a5fc4', '#d3bd90', '#43a5cb'];
const HEADS = ['M50 18c22 0 32 16 32 36S70 88 50 88 18 74 18 54s10-36 32-36z', 'M26 22h48q10 0 10 12v36q0 18-18 18H34q-18 0-18-18V34q0-12 10-12z', 'M50 16c8 0 14 10 22 24s14 26 6 36-16 12-28 12-20-2-28-12 -2-22 6-36 14-24 22-24z', 'M22 30q6-12 28-12t28 12q8 14 2 32T50 88 20 62q-6-18 2-32z', 'M30 20q8 8 20 8t20-8q14 8 14 32 0 36-34 36T16 52q0-24 14-32z'];
const EYES = [
  '<circle cx="38" cy="50" r="7.500" fill="#fff"/><circle cx="62" cy="50" r="7.500" fill="#fff"/><circle cx="39.500" cy="51" r="3.800"/><circle cx="60.500" cy="51" r="3.800"/>',
  '<circle cx="50" cy="48" r="12" fill="#fff"/><circle cx="50" cy="50" r="5.500"/>',
  '<path d="M31 51q6-8 13 0M56 51q6-8 13 0" fill="none" stroke="#2a1533" stroke-width="4" stroke-linecap="round"/>',
  '<circle cx="38" cy="50" r="4.500"/><circle cx="62" cy="50" r="4.500"/><path d="M31 40l12 3M69 40l-12 3" stroke="#2a1533" stroke-width="3.500" stroke-linecap="round"/>',
  '<g fill="#fff" stroke="#2a1533" stroke-width="3.500"><circle cx="37" cy="50" r="9.500"/><circle cx="63" cy="50" r="9.500"/><path d="M46.500 49h7"/></g><circle cx="38" cy="50" r="3.200"/><circle cx="62" cy="50" r="3.200"/>'];
const MOUTHS = [
  '<path d="M40 66q10 10 20 0" fill="none" stroke="#2a1533" stroke-width="4" stroke-linecap="round"/>', '<path d="M38 64h24q-1 14-12 14T38 64z"/><path d="M43 74q7-5 14 0-3 4-7 4t-7-4z" fill="#ff6b57"/>',
  '<circle cx="50" cy="69" r="5"/>', '<path d="M41 69h17" stroke="#2a1533" stroke-width="4" stroke-linecap="round"/><path d="M52 69h7v5q-3.500 4-7 0z" fill="#ff7a90"/>',
  '<path d="M38 64h24v5q-3 6-12 6t-12-6z" fill="#fff" stroke="#2a1533" stroke-width="3"/><path d="M50 64v11" stroke="#2a1533" stroke-width="2"/>'];
const HATS = ['',
  '<path d="M50 -4L68 27Q50 34 32 27z" fill="#e8412c"/><path d="M42 11l19 5M37 20l28 7" stroke="#ffd23f" stroke-width="4"/><circle cx="50" cy="-2" r="5" fill="#fff"/>',
  '<path d="M27 26l-3-24 13 11L50-2l13 15L76 2l-3 24q-23 8-46 0z" fill="#ffbe2e"/><circle cx="50" cy="17" r="4" fill="#e8412c"/>',
  '<path d="M22 28Q22 4 50 4t28 24z" fill="#1f6fd6"/><path d="M52 23h40q2 8-6 8H50z" fill="#174f9b"/>',
  '<path d="M30 26Q26 2 38 6q4-12 14-4 12-6 14 6 12 2 6 18-22-10-42 0z" fill="#5b2c1b"/>',
  '<path d="M33 0h34l2 24H31z" fill="#2a1533"/><path d="M31 17h38l1 7H30z" fill="#e8412c"/><rect x="18" y="23" width="64" height="7" rx="3.500" fill="#2a1533"/>',
  '<path d="M50 22Q46 4 34 2q-4 14 16 20Q54 4 66 2q4 14-16 20z" fill="#3aa34a"/>',
  '<path d="M18 48Q18 10 50 10t32 38" fill="none" stroke="#2a1533" stroke-width="6"/><rect x="10" y="42" width="13" height="22" rx="6" fill="#e8412c"/><rect x="77" y="42" width="13" height="22" rx="6" fill="#e8412c"/>'];
export function avatar(code = '00000', cls = '') {
  const [c, hd, e, m, t] = [...code].map(Number);
  const k = c % 10, head = HEADS[hd % 5];
  return raw(`<svg class="av ${cls}" viewBox="0 -8 100 100" aria-hidden="true"><path d="${head}" fill="${SKINS[k]}"/><path d="M50 88c14 0 32-8 32-34 0-8-1-15-4-21 2 30-20 44-52 44 6 8 14 11 24 11z" fill="${DARK[k]}" opacity=".75" style="clip-path:path('${head}')"/><g fill="#2a1533">${EYES[e % 5]}${MOUTHS[m % 5]}</g>${HATS[t % 8]}</svg>`);
}
export const randomAvatar = () => [10, 5, 5, 5, 8].map((n) => Math.floor(Math.random() * n)).join('');

// ---------- Pieces used by several games ----------
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = (n, cls = '', key = '') => h`<span class="die ${cls}" ${key && raw(`data-k="${key}"`)} role="img" aria-label="${n || 'hidden'}">${range(9).map((i) => h`<i class="${PIPS[n]?.includes(i) ? 'on' : ''}"></i>`)}</span>`;
export const SEAT = ['#e8412c', '#1f6fd6', '#ffbe2e', '#1b9e4b', '#b44bd1', '#f58a2c', '#0aa6b5', '#e23f7d', '#6b4a2f', '#7a8794', '#8fc31f', '#3a2b6b'];
export const TEAMS = ['Red', 'Yellow'];
export const TEAMC = ['#e8412c', '#ffc928'];
export const say = (x, cls = '') => h`<p class="say ${cls}" aria-live="polite">${x}</p>`;
export const seatOf = (c, id) => SEAT[Math.max(0, c.players.findIndex((p) => p.id === id)) % SEAT.length];

// ---------- Update the page in place so moving pieces animate instead of jumping ----------
export function morph(el, html) {
  const t = document.createElement('template');
  t.innerHTML = String(html);
  kids(el, t.content);
}
const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') : null);
function kids(a, b) {
  const keyed = new Map();
  for (const n of a.childNodes) { const k = keyOf(n); if (k) keyed.set(k, n); }
  const want = new Set([...b.childNodes].map(keyOf).filter(Boolean));
  let cur = a.firstChild;
  const skipStale = () => { while (cur && keyOf(cur) && !want.has(keyOf(cur))) { const x = cur.nextSibling; cur.remove(); cur = x; } };
  for (const n of [...b.childNodes]) {
    skipStale();
    const k = keyOf(n);
    let m = k ? keyed.get(k) : cur && !keyOf(cur) && cur.nodeName === n.nodeName ? cur : null;
    if (m && m.nodeName !== n.nodeName) m = null;
    if (!m) { a.insertBefore(n, cur); continue; }
    if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
    if (m.nodeType !== 1) { if (m.nodeValue !== n.nodeValue) m.nodeValue = n.nodeValue; continue; }
    if (m.hasAttribute('data-keep')) continue;
    for (const { name } of [...m.attributes]) if (!n.hasAttribute(name)) m.removeAttribute(name);
    for (const { name, value } of n.attributes) if (m.getAttribute(name) !== value) m.setAttribute(name, value);
    kids(m, n);
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
}
