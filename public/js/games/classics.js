import { h, act, set, raw, range, say, avatar } from '../kit.js';

const up = (c) => c.waiting?.[0];
const squad = (c, t, chip, n) => h`<div class="${c.v.team === t ? 'on' : ''}">${chip}${n !== undefined ? h`<b>${n}</b>` : ''}${c.players.filter((p) => c.team[p.id] === t).slice(0, 5).map((p) => avatar(p.avatar))}</div>`;

// ---------- Checkers ----------
const CK = ['Red', 'Black'];
const checkers = (c) => {
  const { v, ui } = c, from = v.chain ?? ui.f, to = (c.myTurn && v.moves[from]) || [];
  return h`${say(v.end === 'win' ? `${CK[v.won]} wins!` : v.end ? 'It\u2019s a draw.' : c.myTurn ? (v.chain !== null ? 'Jump again!' : to.length ? 'Now tap where to go.' : 'Your turn. Tap a glowing piece.') : up(c) ? `${c.does(up(c), 'is', 'are')} up for ${CK[v.team]}` : '', c.myTurn && 'you')}
  <div class="ckr">${v.b.map((p, i) => { const go = to.includes(i), can = c.myTurn && v.moves[i], dark = (Math.floor(i / 8) + i) % 2; return h`<button class="${dark ? 'dk' : ''} ${v.last?.includes(i) ? 'was' : ''} ${go ? 'to' : ''}" aria-label="${p ? CK[p.toLowerCase() === 'r' ? 0 : 1] + (p !== p.toLowerCase() ? ' king' : '') : 'Square'}" ${go ? act({ f: +from, to: i }) : can ? set({ f: i }) : ''}>${p ? h`<i class="ck ${p.toLowerCase()} ${can ? 'can' : ''} ${+from === i ? 'sel' : ''}">${p !== p.toLowerCase() ? raw('<svg viewBox="0 0 20 20"><path d="M3 15L2 5l5 4 3-6 3 6 5-4-1 10z" fill="#ffbe2e"/></svg>') : ''}</i>` : ''}</button>`; })}</div>
  <div class="versus">${[0, 1].map((t) => squad(c, t, h`<i class="ck ${'rb'[t]} s"></i>`, v.left[t]))}</div>`;
};
const cb = (o) => range(64).map((i) => o[i] || '');
const C0 = { 1: 'b', 3: 'b', 5: 'b', 10: 'b', 12: 'b', 14: 'b', 28: 'b', 35: 'r', 40: 'r', 42: 'r', 44: 'r', 51: 'r', 53: 'r', 56: 'r', 60: 'r' };
const CV = (b, moves, o = {}) => ({ b: cb(b), team: 0, last: null, chain: null, moves, left: [8, 7], end: '', won: null, ...o });

// ---------- Flip It ----------
const FN = ['Black', 'White'];
const flip = (c) => {
  const { v } = c;
  return h`${say(v.msg || (c.myTurn ? 'Your turn. Tap a dot.' : up(c) ? `${c.does(up(c), 'is', 'are')} up for ${FN[v.team]}` : 'Board full. Count them up!'), c.myTurn && 'you')}
  <div class="rev">${v.b.map((x, i) => h`<button class="${v.open.includes(i) ? 'can' : ''} ${v.last === i ? 'last' : ''}" aria-label="${x < 0 ? 'Empty' : FN[x]}" ${v.open.includes(i) ? act({ i }) : ''}>${x >= 0 ? h`<i class="${x ? 'wh' : ''}"><b></b><b></b></i>` : ''}</button>`)}</div>
  <div class="versus">${[0, 1].map((t) => squad(c, t, h`<i class="rv ${t ? 'wh' : ''}"></i>`, v.n[t]))}</div>`;
};
const rb = (bl, wh) => { const b = Array(64).fill(-1); bl.forEach((i) => { b[i] = 0; }); wh.forEach((i) => { b[i] = 1; }); return b; };
const RV = (bl, wh, o = {}) => ({ b: rb(bl, wh), team: 0, last: -1, msg: '', open: [], n: [bl.length, wh.length], ...o });

// ---------- Sea Battle ----------
const boat = (s) => { const flat = s.length < 2 || s[1] - s[0] === 1, n = s.length, x = s[0] % 8, y = Math.floor(s[0] / 8); return raw(`<svg class="boat" data-k="b${s[0]}-${s.length}${flat}" viewBox="0 0 ${flat ? n * 20 : 20} ${flat ? 20 : n * 20}" style="left:${x * 12.5}%;top:${y * 12.5}%;width:${(flat ? n : 1) * 12.5}%;height:${(flat ? 1 : n) * 12.5}%"><g transform="${flat ? '' : 'translate(20 0) rotate(90)'}"><path d="M2 10q2-7 9-7h${n * 20 - 26}q9 1 13 7-4 6-13 7H11q-7 0-9-7z" fill="#5f6f86" stroke="#2a1533" stroke-width="1.500"/><path d="M12 7h${n * 20 - 30}v6H12z" fill="#a9b8cc"/><circle cx="${n * 10}" cy="10" r="3.500" fill="#e8412c"/></g></svg>`); };
const sea = (o, live, cls) => h`<div class="sea ${cls}">${[...o.ships, ...(o.ships.length ? [] : o.sunk)].map(boat)}${range(64).map((i) => { const s = o.shots.includes(i), hit = o.hits.includes(i); return h`<button class="${hit ? 'boom' : s ? 'miss' : ''} ${live && !s ? 'live' : ''}" aria-label="Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}" ${live && !s ? act({ i }) : ''}>${hit ? raw('<svg viewBox="0 0 20 20"><path d="M10 1l2.500 5 5.500-2-2 5.500 4 3-5 1 0 5-5-3-4.500 3 .5-5.500-5-1.500 4-3L2.500 3 8 5.500z" fill="#ff5a2e"/><circle cx="10" cy="10.500" r="3" fill="#ffd23f"/></svg>') : s ? h`<i></i>` : ''}</button>`; })}</div>`;
const battle = (c) => {
  const { v } = c, plan = v.phase === 'plan', shooting = c.myTurn && v.phase === 'fire', ours = v.team === v.me;
  return h`${say(plan ? (v.ready ? 'Waiting for the captains' : 'Happy with your ships?') : v.phase === 'end' ? (c.playing ? (ours ? 'You sank the whole fleet!' : 'All your ships are down.') : 'Fleet destroyed!') : shooting ? (v.msg.startsWith('Hit') || v.msg.startsWith('Direct') ? v.msg : 'Your shot. Tap the sea!') : up(c) ? `${v.msg ? v.msg.replace(' Fire again.', '') + ' ' : ''}${c.does(up(c), 'is', 'are')} aiming` : v.msg, (shooting || (plan && !v.ready)) && 'you')}
  ${plan ? sea(v.own, false, 'big') : sea(v.foe, shooting, 'big')}
  ${plan ? (!v.ready ? h`<div class="row"><button class="btn" ${act({ t: 'mix' })}>Move ships</button><button class="btn sun" ${act({ t: 'ok' })}>Ready!</button></div>` : '') : h`<div class="sea-b"><div><b>Your fleet</b>${sea(v.own, false, 'small')}</div><div><b>Theirs</b><p>${v.fleet.map((n, i) => { const down = v.foe.sunk.map((s) => s.length), gone = v.fleet.slice(0, i + 1).filter((x) => x === n).length <= down.filter((x) => x === n).length; return h`<span class="${gone ? 'gone' : ''}">${range(n).map(() => h`<i></i>`)}</span>`; })}</p></div></div>`}`;
};
const SH = [[9, 10, 11, 12], [30, 38, 46], [33, 34, 35], [56, 57]], none = { shots: [], hits: [], sunk: [], ships: [] };
const SB = (o = {}) => ({ phase: 'fire', team: 0, me: 0, msg: '', ready: true, own: { ...none, ships: SH, shots: [3, 34], hits: [34] }, foe: { ...none, shots: [18, 27, 44], hits: [27] }, fleet: [4, 3, 3, 2], ...o });

export default {
  checkers: { render: checkers, demo: [
    { say: 'Move diagonally forward, one square at a time, on the dark squares.', v: CV({ ...C0, 28: '' , 35: '' }, { 42: [33, 35], 44: [35, 37] }), w: ['a'], ui0: { f: 42 }, tap: '.ckr .to', then: CV({ ...C0, 28: '', 35: '', 42: '', 33: 'r' }, {}, { team: 1, last: [42, 33] }), w2: ['b'], ui: { f: null } },
    { say: 'Jump over an enemy piece to capture it. If you can jump, you must!', v: CV(C0, { 35: [21] }), w: ['a'], ui0: { f: 35 }, tap: '.ckr .to', then: CV({ ...C0, 28: '', 35: '', 21: 'r' }, { 21: [7] }, { chain: 21, last: [35, 21], left: [8, 6] }) },
    { say: 'Another jump waiting? Keep going in the same turn.', v: CV({ ...C0, 28: '', 35: '', 21: 'r' }, { 21: [7] }, { chain: 21, left: [8, 6] }), w: ['a'], tap: '.ckr .to', then: CV({ ...C0, 28: '', 35: '', 14: '', 7: 'R' }, {}, { team: 1, last: [21, 7], left: [8, 5] }), w2: ['b'] },
    { say: 'Reach the far side and you get a king, which moves backward too. Take every piece to win. Teams take turns moving.', v: CV({ 7: 'R', 40: 'r', 3: 'b' }, {}, { team: 1, left: [2, 1] }), w: ['b'] }] },
  flip: { render: flip, demo: [
    { say: 'Place a disc so you trap a line of theirs between two of yours.', v: RV([28, 35], [27, 36], { open: [19, 26, 37, 44] }), w: ['a'], tap: '.rev .can', then: RV([28, 35, 19, 27], [36], { team: 1, last: 19 }), w2: ['b'] },
    { say: 'Every trapped disc flips to your color. Lines work in all directions.', v: RV([28, 35, 19, 27, 45], [36, 18, 20, 29, 37], { open: [9, 11, 21, 38] }), w: ['a'], tap: '.rev .can:nth-child(39)', then: RV([28, 35, 19, 27, 45, 38, 37, 29], [36, 18, 20], { team: 1, last: 38 }), w2: ['b'] },
    { say: 'Corners can never be flipped back, so grab them! Most discs at the end wins.', v: RV([0, 1, 2, 8, 9, 16, 27, 28], [3, 10, 17, 18, 19, 35, 36], { team: 1 }), w: ['b'] }] },
  battle: { render: battle, demo: [
    { say: 'Your ships are hidden from the other side. Move them until you like the layout.', v: SB({ phase: 'plan', ready: false, own: { ...none, ships: SH } }), w: ['a'], tap: '.row .btn', then: SB({ phase: 'plan', ready: false, own: { ...none, ships: [[2, 10, 18, 26], [21, 22, 23], [40, 41, 42], [54, 62]] } }) },
    { say: 'Take a shot at their sea. A splash means a miss, and the turn passes.', v: SB(), w: ['a'], tap: '.sea.big button:nth-of-type(43)', then: SB({ team: 1, msg: 'Splash! A miss.', foe: { ...none, shots: [18, 27, 44, 42], hits: [27] } }), w2: ['b'] },
    { say: 'Hit something? Fire again! Work out which way the ship points.', v: SB(), w: ['a'], tap: '.sea.big button:nth-of-type(29)', then: SB({ msg: 'Direct hit! Fire again.', foe: { ...none, shots: [18, 27, 44, 28], hits: [27, 28] } }) },
    { say: 'Sink all four ships to win. On teams, you take turns shooting.', v: SB({ msg: 'Hit and sunk! Fire again.', foe: { ...none, shots: [18, 27, 44, 28, 29], hits: [27, 28, 29], sunk: [[27, 28, 29]] } }), w: ['a'] }] },
};
