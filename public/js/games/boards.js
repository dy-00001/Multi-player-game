import { h, act, set, raw, range, say, die, avatar, seatOf, TEAMS, TEAMC } from '../kit.js';
import { LADDERS, SNAKES } from '../../shared/catalog.js';

const turnSay = (c, mine, other) => say(c.myTurn ? mine : c.v.turn !== undefined ? other(c.nm(c.v.turn)) : '', c.myTurn && 'you');
const upName = (c) => (c.waiting?.[0] ? c.nm(c.waiting[0]) : '');

// ---------- Four in a Row ----------
const fourrow = (c) => {
  const { v } = c;
  return h`${say(v.line ? `${TEAMS[v.turn]} makes four!` : c.myTurn ? 'Your turn. Tap a column.' : `${upName(c)} is up for ${TEAMS[v.turn]}`, c.myTurn && 'you')}
  <div class="four"><div class="four-in">
    ${range(42).map((i) => v.board[i] < 0 ? '' : h`<b data-k="d${i}" class="disc t${v.board[i]} ${v.line?.includes(i) ? 'hit' : ''} ${v.last === i ? 'last' : ''}" style="--c:${i % 7};--r:${Math.floor(i / 7)}"></b>`)}
    <svg data-k="grid" class="four-g" viewBox="0 0 70 60" aria-hidden="true"><defs><mask id="holes"><rect width="70" height="60" fill="#fff"/>${range(42).map((i) => h`<circle cx="${(i % 7) * 10 + 5}" cy="${Math.floor(i / 7) * 10 + 5}" r="4"/>`)}</mask></defs><rect width="70" height="60" rx="3" fill="#2b7df0" mask="url(#holes)"/>${range(42).map((i) => h`<circle cx="${(i % 7) * 10 + 5}" cy="${Math.floor(i / 7) * 10 + 5}" r="4.200" fill="none" stroke="#0c3f93" stroke-width=".7"/>`)}</svg>
    <div data-k="cols" class="four-c">${range(7).map((i) => h`<button class="col" aria-label="Column ${i + 1}" ${c.myTurn && v.board[i] < 0 && act({ c: i })}><i class="t${v.turn}"></i></button>`)}</div>
  </div></div>
  <div class="versus">${[0, 1].map((t) => h`<div class="${v.turn === t ? 'on' : ''}"><i class="disc-s t${t}"></i>${c.players.filter((p) => c.team[p.id] === t).slice(0, 6).map((p) => avatar(p.avatar))}</div>`)}</div>`;
};
const fb = (moves) => { const b = Array(42).fill(-1); moves.forEach(([i, t]) => { b[i] = t; }); return b; };
const F0 = [[38, 0], [37, 1], [39, 0], [30, 1], [31, 0], [24, 1]], F = { turn: 0, last: 24, line: null };

// ---------- Chess ----------
const MEN = {
  p: '<circle cx="22.500" cy="14" r="6.500"/><path d="M14 36q2-11 6-16h5q4 5 6 16z"/>',
  r: '<path d="M11 9h6v4h3V9h5v4h3V9h6v10l-4 3 1 14H14l1-14-4-3z"/>',
  n: '<path d="M14 36c0-9 8-11 8-17l-7 5-5-4 9-11 1-5 5 4c8 2 12 11 10 28z"/><circle cx="21" cy="14" r="1.600" class="cut"/>',
  b: '<circle cx="22.500" cy="6.500" r="2.800"/><path d="M22.500 9c8 6 9 12 4 18l3 9H15.500l3-9c-5-6-4-12 4-18z"/><path d="M22.500 13v8M18.500 17h8" class="line"/>',
  q: '<path d="M7 13l8 10 2-15 5.500 13L28 8l2 15 8-10-5 23H12z"/><circle cx="7" cy="12" r="2.500"/><circle cx="17" cy="7" r="2.500"/><circle cx="28" cy="7" r="2.500"/><circle cx="38" cy="12" r="2.500"/>',
  k: '<path d="M21 3h3v3h3v3h-3v5h-3V9h-3V6h3z"/><path d="M12 36l-4-14c2-8 11-7 14.500 0 3.500-7 12.500-8 14.500 0l-4 14z"/>',
};
const man = (p) => raw(`<svg class="man ${p === p.toUpperCase() ? 'wh' : 'bl'}" viewBox="0 0 45 45" aria-hidden="true">${MEN[p.toLowerCase()]}<rect x="9" y="36" width="27" height="5" rx="2"/></svg>`);
const chess = (c) => {
  const { v, ui } = c, flip = c.team[c.me] === 1, rows = v.fen.split('/').map((r) => [...r].flatMap((x) => (/\d/.test(x) ? Array(+x).fill('') : [x])));
  const to = v.moves[ui.sel] || [];
  const side = ['White', 'Black'][v.turn];
  return h`${say(v.end ? v.end : c.myTurn ? (v.check ? 'Check! Protect your king.' : ui.sel ? 'Now tap where it goes.' : `You\u2019re ${side.toLowerCase()}. Tap a piece.`) : `${upName(c)} is thinking (${side.toLowerCase()})${v.check ? '. Check!' : ''}`, c.myTurn && 'you')}
  <div class="chess">${range(64).map((n) => {
    const i = flip ? 63 - n : n, r = Math.floor(i / 8), f = i % 8, sq = 'abcdefgh'[f] + (8 - r), p = rows[r][f], can = to.includes(sq);
    const promo = can && /p/i.test(rows[8 - ui.sel[1]][ui.sel.charCodeAt(0) - 97]) && (r === 0 || r === 7);
    return h`<button aria-label="${sq} ${p}" class="sq ${(r + f) % 2 ? 'dk' : ''} ${v.last?.includes(sq) ? 'was' : ''} ${ui.sel === sq ? 'sel' : ''} ${can ? 'can' : ''} ${v.moves[sq] ? 'mv' : ''} ${v.check && p === (v.turn ? 'k' : 'K') ? 'chk' : ''}" ${promo ? set({ promo: sq }) : can ? act({ from: ui.sel, to: sq }) : v.moves[sq] ? set({ sel: sq }) : ''}>${p && man(p)}</button>`;
  })}</div>
  ${ui.promo && h`<div class="tray"><span>Turn your pawn into</span>${['q', 'r', 'b', 'n'].map((p) => h`<button class="chip man-b" aria-label="${p}" ${act({ from: ui.sel, to: ui.promo, p })}>${man(v.turn ? p : p.toUpperCase())}</button>`)}</div>`}`;
};
const C0 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR', C = { turn: 0, check: false, last: ['e7', 'e5'], moves: { g1: ['f3', 'h3', 'e2'] }, end: '' };

// ---------- Snakes & Ladders ----------
const xy = (n) => { const r = Math.floor((n - 1) / 10), k = (n - 1) % 10; return [(r % 2 ? 9 - k : k) * 10 + 5, (9 - r) * 10 + 5]; };
const SC = ['#e8412c', '#7a3fb0', '#0d8f86', '#d9467a', '#1f6fd6', '#b5541c', '#3a7d1e', '#c2256b'];
const snakeArt = raw(range(100).map((i) => { const [x, y] = xy(i + 1); return `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${['#fff3cf', '#ffd977', '#bfe6c6'][(i * 7 + Math.floor(i / 10)) % 3]}"/><text x="${x - 4.3}" y="${y - 2}" font-size="2.600" fill="#2a1533" opacity=".65">${i + 1}</text>`; }).join('')
  + Object.entries(LADDERS).map(([a, b]) => { const [x1, y1] = xy(+a), [x2, y2] = xy(b), L = Math.hypot(x2 - x1, y2 - y1), dx = ((y2 - y1) / L) * 1.7, dy = (-(x2 - x1) / L) * 1.7, n = Math.round(L / 4); return `<g stroke="#8a4b16" stroke-width="1.100" stroke-linecap="round"><path d="M${x1 - dx} ${y1 - dy}L${x2 - dx} ${y2 - dy}M${x1 + dx} ${y1 + dy}L${x2 + dx} ${y2 + dy}"/>${range(n - 1).map((i) => { const t = (i + 1) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; return `<path d="M${x - dx} ${y - dy}L${x + dx} ${y + dy}" stroke="#c57a2f"/>`; }).join('')}</g>`; }).join('')
  + Object.entries(SNAKES).map(([a, b], k) => { const [x1, y1] = xy(+a), [x2, y2] = xy(b), L = Math.hypot(x2 - x1, y2 - y1), nx = (y2 - y1) / L, ny = -(x2 - x1) / L, seg = Math.max(2, Math.round(L / 12)); let d = `M${x1} ${y1}`; for (let i = 0; i < seg; i++) { const t = (i + .5) / seg, e = (i + 1) / seg, w = (i % 2 ? -1 : 1) * 6; d += `Q${x1 + (x2 - x1) * t + nx * w} ${y1 + (y2 - y1) * t + ny * w} ${x1 + (x2 - x1) * e} ${y1 + (y2 - y1) * e}`; } return `<path d="${d}" fill="none" stroke="#2a1533" stroke-opacity=".25" stroke-width="3" transform="translate(.6 .8)" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${SC[k]}" stroke-width="2.500" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".7" stroke-dasharray="1 2.400" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="2.500" fill="${SC[k]}"/><circle cx="${x1 - .9}" cy="${y1 - .7}" r=".8" fill="#fff"/><circle cx="${x1 + .9}" cy="${y1 - .7}" r=".8" fill="#fff"/><circle cx="${x1 - .9}" cy="${y1 - .6}" r=".4"/><circle cx="${x1 + .9}" cy="${y1 - .6}" r=".4"/>`; }).join(''));
const snakes = (c) => {
  const { v } = c, at = {};
  return h`${say(v.note === 'ladder' ? `Ladder! ${c.does(v.turn, 'climbs', 'climb')}.` : v.note === 'snake' ? `Snake! ${c.does(v.turn, 'slides', 'slide')} down.` : c.myTurn ? (v.roll === 6 && v.rolls ? 'Roll again!' : 'Your turn. Roll!') : `${c.nm(v.turn)} ${v.phase === 'roll' ? 'to roll' : `rolled ${v.roll}`}`, c.myTurn && 'you')}
  <div class="snk"><svg data-k="b" viewBox="0 0 100 100" aria-hidden="true">${snakeArt}</svg>
  ${c.players.map((p) => { const n = v.pos[p.id], k = (at[n] = (at[n] ?? -1) + 1), [x, y] = n ? xy(n) : [5 + (k % 10) * 9, 105]; return h`<b data-k="t${p.id}" class="tok ${v.phase === 'slide' && v.turn === p.id ? 'slow' : ''} ${v.turn === p.id ? 'up' : ''}" style="left:${x + (n ? ((k % 3) - (k ? 1 : 0)) * 2 : 0)}%;top:${y - (n ? k * 1.4 : 0)}%;--s:${seatOf(c, p.id)}">${avatar(p.avatar)}</b>`; })}</div>
  <div class="roller"><button class="dice-btn ${c.myTurn ? 'go' : ''}" aria-label="Roll the dice" ${c.myTurn && act({ t: 'roll' })}>${die(v.roll || 5, 'big roll', 'r' + v.rolls)}</button><span>${c.myTurn ? 'Tap to roll' : ''}</span></div>`;
};
const SP = (a, b, o = {}) => ({ pos: { a, b, c: 9, d: 21 }, turn: 'a', phase: 'roll', roll: 0, rolls: 0, note: null, ...o });

// ---------- Ludo ----------
const PATH = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]];
const LC = ['#e8412c', '#1b9e4b', '#ffbe2e', '#1f6fd6'];
const turn90 = ([r, k], n) => { for (; n > 0; n--) [r, k] = [k, 14 - r]; return [r, k]; };
const spot = (col, p, i) => (p < 0 ? turn90([[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]][i], col) : p <= 50 ? PATH[(col * 13 + p) % 52] : turn90(p === 56 ? [7, 6] : [7, p - 50], col));
const ludoArt = raw('<rect width="15" height="15" rx=".6" fill="#fffaf0"/>'
  + range(4).map((q) => { const [r, k] = [[0, 0], [0, 9], [9, 9], [9, 0]][q]; return `<rect x="${k}" y="${r}" width="6" height="6" rx=".5" fill="${LC[q]}"/><rect x="${k + 1}" y="${r + 1}" width="4" height="4" rx=".6" fill="#fffaf0"/>${[[2, 2], [2, 4], [4, 2], [4, 4]].map(([a, b]) => `<circle cx="${k + a}" cy="${r + b}" r=".62" fill="${LC[q]}" opacity=".35"/>`).join('')}`; }).join('')
  + PATH.map(([r, k], i) => `<rect x="${k + .04}" y="${r + .04}" width=".92" height=".92" rx=".14" fill="${i % 13 === 0 ? LC[i / 13] : '#fff'}" stroke="#cbbfae" stroke-width=".05"/>${i % 13 === 8 || i % 13 === 0 ? `<path transform="translate(${k + .5} ${r + .53}) scale(.36)" d="M0-1l.3.68.74.07-.56.5.17.73L0 .6l-.65.38.17-.73-.56-.5.74-.07z" fill="${i % 13 ? '#b9ad9b' : '#fff'}"/>` : ''}`).join('')
  + range(4).map((q) => range(5).map((i) => { const [r, k] = turn90([7, i + 1], q); return `<rect x="${k + .04}" y="${r + .04}" width=".92" height=".92" rx=".14" fill="${LC[q]}"/>`; }).join('')).join('')
  + `<path d="M6 6L7.500 7.500 6 9z" fill="${LC[0]}"/><path d="M6 6h3L7.500 7.500z" fill="${LC[1]}"/><path d="M9 6v3L7.500 7.500z" fill="${LC[2]}"/><path d="M6 9h3L7.500 7.500z" fill="${LC[3]}"/>`);
const ludo = (c) => {
  const { v } = c, at = {};
  const toks = c.players.flatMap((p) => v.tok[p.id].map((q, i) => { const s = spot(v.color[p.id], q, i), k = s.join(); at[k] = (at[k] ?? -1) + 1; return { p, i, s, n: at[k], can: c.myTurn && p.id === c.me && v.can.includes(i) }; }));
  return h`${say(c.myTurn && v.phase === 'pick' ? 'Pick a token to move.' : v.note ? v.note : c.myTurn ? 'Your turn. Roll!' : `${c.nm(v.turn)} ${v.phase === 'roll' ? 'to roll' : `rolled ${v.roll}`}`, c.myTurn && 'you')}
  <div class="ludo"><svg data-k="b" viewBox="0 0 15 15" aria-hidden="true">${ludoArt}</svg>
  ${toks.map(({ p, i, s, n, can }) => h`<button data-k="t${p.id}${i}" tabindex="${can ? 0 : -1}" class="pawn ${can ? 'can' : ''}" aria-label="Token ${i + 1}" style="left:${((s[1] + .5 + n * .16) / 15) * 100}%;top:${((s[0] + .5 - n * .12) / 15) * 100}%;--s:${LC[v.color[p.id]]}" ${can && act({ t: 'move', i })}><svg viewBox="0 0 20 26"><ellipse cx="10" cy="23" rx="8" ry="2.600" fill="#2a1533" opacity=".3"/><path d="M3 22q1-9 5-11h4q4 2 5 11-7 3-14 0z" fill="var(--s)" stroke="#2a1533" stroke-width="1.200"/><circle cx="10" cy="7" r="5.400" fill="var(--s)" stroke="#2a1533" stroke-width="1.200"/><circle cx="8.400" cy="5.400" r="1.500" fill="#fff" opacity=".7"/></svg></button>`)}</div>
  <div class="roller"><button class="dice-btn ${c.myTurn && v.phase === 'roll' ? 'go' : ''}" aria-label="Roll the dice" ${c.myTurn && v.phase === 'roll' && act({ t: 'roll' })}>${die(v.roll || 6, 'big roll', 'r' + v.rolls)}</button><span class="ludo-me" style="--s:${LC[v.color[c.me]] ?? '#fff'}">${v.color[c.me] !== undefined ? 'You are this color' : ''}</span></div>`;
};
const L = (a, b, o = {}) => ({ color: { a: 0, b: 1, c: 2, d: 3 }, tok: { a, b, c: [-1, 20], d: [-1, 7] }, turn: 'a', phase: 'roll', roll: 0, rolls: 0, note: '', can: [], ...o });

// ---------- Dots & Boxes ----------
const dots = (c) => {
  const { v } = c, S = 20, P = 6, W = v.n * S + P * 2, ln = [];
  for (let r = 0; r <= v.n; r++) for (let k = 0; k <= v.n; k++) { if (k < v.n) ln.push(['h', r, k]); if (r < v.n) ln.push(['v', r, k]); }
  return h`${say(c.myTurn ? 'Your turn. Tap between two dots.' : `${c.nm(v.turn)} is drawing a line`, c.myTurn && 'you')}
  <svg class="dots" viewBox="0 0 ${W} ${W}" role="group" aria-label="Dots and boxes board"><rect data-k="bg" width="${W}" height="${W}" rx="5" fill="#fffaf0"/>
  ${Object.entries(v.boxes).map(([k, id]) => h`<g data-k="b${k}" class="box"><rect x="${P + k[1] * S}" y="${P + k[0] * S}" width="${S}" height="${S}" fill="${seatOf(c, id)}" opacity=".85"/><text x="${P + k[1] * S + 10}" y="${P + k[0] * S + 13.6}" text-anchor="middle" font-size="10" fill="#fff">${[...c.nm(id)][0]}</text></g>`)}
  ${ln.map(([t, r, k]) => { const id = t + r + k, x = P + k * S, y = P + r * S, who = v.lines[id], d = t === 'h' ? `M${x + 2.500} ${y}h${S - 5}` : `M${x} ${y + 2.500}v${S - 5}`; return who ? h`<path data-k="${id}" class="ln ${v.last === id ? 'new' : ''}" d="${d}" stroke="${seatOf(c, who)}"/>` : h`<path data-k="f${id}" id="${c.demo ? 'demo-' : ''}${id}" class="ln free" d="${d}" ${c.myTurn && act({ k: id })}/>`; })}
  ${range((v.n + 1) ** 2).map((i) => h`<circle data-k="o${i}" cx="${P + (i % (v.n + 1)) * S}" cy="${P + Math.floor(i / (v.n + 1)) * S}" r="1.900" fill="#2a1533"/>`)}</svg>`;
};
const DL = { h00: 'a', h10: 'b', v00: 'a', h11: 'b', v11: 'a', h22: 'b', v02: 'b' };
const D = (lines, boxes, o = {}) => ({ n: 3, lines, boxes, turn: 'a', last: '', ...o });

export default {
  fourrow: { render: fourrow, demo: [
    { say: 'Tap a column and your disc falls to the lowest free spot.', v: { ...F, board: fb(F0) }, w: ['a'], tap: '.col:nth-child(5)', then: { ...F, board: fb([...F0, [32, 0]]), last: 32, turn: 1 } },
    { say: 'Line up four in any direction: across, down or diagonal.', v: { ...F, board: fb([...F0, [32, 0], [23, 1], [16, 1], [40, 1], [33, 1], [25, 0]]), last: 33 }, w: ['a'], tap: '.col:nth-child(6)', then: { ...F, board: fb([...F0, [32, 0], [23, 1], [16, 1], [40, 1], [33, 1], [25, 0], [26, 0], [17, 1], [18, 0], [11, 0]]), last: 11, line: [11, 18, 25, 32] } },
    { say: 'More than two of you? You split into two teams and take turns dropping. Help each other out loud.', v: { ...F, turn: 1, board: fb(F0) }, w: ['b'] }] },
  chess: { render: chess, demo: [
    { say: 'Tap one of your pieces. Dots show every place it can go.', v: { ...C, fen: C0 }, w: ['a'], tap: '[aria-label="g1 N"]', ui: { sel: 'g1' } },
    { say: 'Tap a dot to move. Land on an enemy piece to capture it.', v: { ...C, fen: C0 }, ui0: { sel: 'g1' }, w: ['a'], tap: '[aria-label="f3 "]', then: { ...C, moves: {}, turn: 1, last: ['g1', 'f3'], fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R' } },
    { say: 'Attack the king so it cannot escape: that is checkmate, and you win.', v: { ...C, moves: {}, turn: 1, check: true, end: 'Checkmate', last: ['h5', 'f7'], fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR' }, w: [] },
    { say: 'With more players you share a side. One teammate moves at a time, in order.', v: { ...C, moves: {}, fen: C0 }, w: ['b'] }] },
  snakes: { render: snakes, demo: [
    { say: 'Tap the dice and your token walks that many squares.', v: SP(4, 13), w: ['a'], tap: '.dice-btn', then: SP(8, 13, { phase: 'walk', roll: 4, rolls: 1 }) },
    { say: 'Stop at the foot of a ladder and you climb it.', v: SP(8, 13, { phase: 'walk', roll: 4, rolls: 1 }), w: [], wait: 900, then: SP(30, 13, { phase: 'slide', roll: 4, rolls: 1, note: 'ladder' }) },
    { say: 'Stop on a snake\u2019s head and down you go.', v: SP(48, 60, { phase: 'walk', roll: 2, rolls: 2 }), w: [], wait: 900, then: SP(26, 60, { phase: 'slide', roll: 2, rolls: 2, note: 'snake' }) },
    { say: 'Roll a 6 to go again. Land exactly on 100 to win. Rolled too much? You stay put.', v: SP(96, 60), w: ['a'], tap: '.dice-btn', then: SP(100, 60, { phase: 'walk', roll: 4, rolls: 3 }) }] },
  ludo: { render: ludo, demo: [
    { say: 'Roll a 6 to bring a token out of your corner. A 6 also gives you another roll.', v: L([-1, -1], [30, -1]), w: ['a'], tap: '.dice-btn', then: L([0, -1], [30, -1], { phase: 'walk', roll: 6, rolls: 1 }) },
    { say: 'Tap the token you want to move. It walks clockwise around the board.', v: L([0, 5], [30, -1], { phase: 'pick', roll: 4, rolls: 2, can: [0, 1] }), w: ['a'], tap: '.pawn.can', then: L([4, 5], [30, -1], { phase: 'walk', roll: 4, rolls: 2 }) },
    { say: 'Land on a rival to bump them back to their corner and roll again. Star squares are safe.', v: L([12, 5], [2, -1], { phase: 'walk', roll: 3, rolls: 3 }), w: [], wait: 900, then: L([15, 5], [-1, -1], { phase: 'walk', roll: 3, rolls: 3, note: 'You bumped Maya home!' }) },
    { say: 'Go all the way round, up your colored lane, and get every token to the middle first.', v: L([53, 56], [30, -1]), w: ['a'], tap: '.dice-btn', then: L([56, 56], [30, -1], { phase: 'walk', roll: 3, rolls: 4 }) }] },
  dots: { render: dots, demo: [
    { say: 'Tap between two dots to draw a line.', v: D({ h00: 'a', h10: 'b', v00: 'a', h22: 'b' }, {}), w: ['a'], tap: '#demo-v11', then: D({ h00: 'a', h10: 'b', v00: 'a', h22: 'b', v11: 'a' }, {}, { turn: 'b', last: 'v11' }) },
    { say: 'Draw the fourth side of a box and it is yours. Then you go again.', v: D({ ...DL, h01: 'b' }, {}), w: ['a'], tap: '#demo-v01', then: D({ ...DL, h01: 'b', v01: 'a' }, { '00': 'a', '01': 'a' }, { last: 'v01' }) },
    { say: 'Careful: draw a third side and you hand the box to the next player. Most boxes wins.', v: D({ ...DL, h01: 'b', v01: 'a' }, { '00': 'a', '01': 'a' }), w: ['a'] }] },
};
