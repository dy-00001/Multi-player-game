import { h, act, set, raw, range, say, die, avatar, plural } from '../kit.js';

// ---------- Color Clash ----------
const CN = { r: 'red', y: 'yellow', g: 'green', b: 'blue', w: 'wild' };
const ICON = { skip: '<circle cx="15" cy="15" r="9"/><path d="M9 21L21 9"/>', rev: '<path d="M8 18V8M4 12l4-5 4 5M22 12v10M18 18l4 5 4-5"/>' };
const MARK = { r: 'M5 0l5 9H0z', y: 'M5 0l5 5-5 5-5-5z', g: 'M5 0a5 5 0 1 0 .01 0z', b: 'M0 0h10v10H0z' }; // each color also has a shape
const face = (v) => (ICON[v] ? raw(`<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[v]}</svg>`) : v === 'wild' ? '' : v);
const ccard = (c, cls = '', attrs = '', key = 'c' + c.id) => h`<button data-k="${key}" class="cc ${c.c} ${cls}" aria-label="${CN[c.c]} ${c.v}" ${attrs}><em>${face(c.v) || raw('&#9733;')}</em><span class="oval">${c.c === 'w' ? raw('<svg viewBox="0 0 20 20"><path d="M10 10V0A10 10 0 0 1 20 10z" fill="#1f6fd6"/><path d="M10 10h10a10 10 0 0 1-10 10z" fill="#1b9e4b"/><path d="M10 10v10A10 10 0 0 1 0 10z" fill="#ffbe2e"/><path d="M10 10H0A10 10 0 0 1 10 0z" fill="#e8412c"/></svg>') : ''}<b>${face(c.v)}</b></span>${MARK[c.c] && raw(`<svg class="mk" viewBox="0 0 10 10"><path d="${MARK[c.c]}"/></svg>`)}</button>`;
const clash = (c) => {
  const { v, ui } = c, wild = v.hand.find((x) => x.id === ui.wild), order = 'rygbw';
  const hand = [...v.hand].sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c) || a.v.localeCompare(b.v));
  return h`${say(v.out ? `${c.does(v.out, 'wins', 'win')} the hand!` : v.msg && !c.myTurn ? v.msg : c.myTurn ? (v.drew !== null ? 'Play the card you drew, or keep it.' : v.can.length ? 'Your turn. Play a lifted card.' : 'Nothing fits. Draw a card.') : `${c.nm(v.turn)} is playing`, c.myTurn && 'you')}
  <div class="clash"><svg data-k="ring" class="ring ${v.dir < 0 ? 'back' : ''}" viewBox="0 0 200 200" aria-label="Play goes ${v.dir > 0 ? 'clockwise' : 'counter-clockwise'}"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 60A82 82 0 0 1 170 60M158 55l13 6 4-14"/><path d="M170 140A82 82 0 0 1 30 140M42 145l-13-6-4 14"/></g></svg>
    <button data-k="deck" class="cc back ${c.myTurn && v.drew === null && !v.can.length ? 'go' : ''}" aria-label="Draw a card" ${c.myTurn && v.drew === null && act({ t: 'draw' })}><span class="oval"></span></button>
    <div data-k="top" class="pile ${v.color}">${ccard(v.top, 'top', '', 'p' + v.top.id)}</div><p data-k="cn" class="now ${v.color}">${CN[v.color]}</p></div>
  <div class="calls">${v.open && v.open !== c.me && h`<button class="btn hot" ${act({ t: 'catch' })}>Catch ${c.nm(v.open)}!</button>`}
    ${c.playing && !v.out && v.hand.length <= 2 && !v.called && (c.myTurn || v.open === c.me) && h`<button class="btn sun" ${act({ t: 'call' })}>Last card!</button>`}
    ${c.myTurn && v.drew !== null && h`<button class="btn" ${act({ t: 'pass' })}>Keep it</button>`}</div>
  ${c.myTurn && wild ? h`<div class="tray"><span>Pick the next color</span>${['r', 'y', 'g', 'b'].map((x) => h`<button class="swatch ${x}" aria-label="${CN[x]}" ${act({ t: 'play', id: wild.id, color: x })}>${raw(`<svg viewBox="0 0 10 10"><path d="${MARK[x]}"/></svg>`)}</button>`)}</div>` : ''}
  <div class="hand" style="--n:${hand.length}">${hand.map((x) => ccard(x, v.can.includes(x.id) ? 'can' : '', v.can.includes(x.id) && (x.c === 'w' ? set({ wild: x.id }) : act({ t: 'play', id: x.id }))))}</div>`;
};
const k = (id, c, v) => ({ id, c, v });
const CL = (hand, can, top, o = {}) => ({ hand, can, top, color: top.c, dir: 1, turn: 'a', drew: null, open: null, called: false, msg: '', out: null, ...o });
const H0 = [k(1, 'r', '7'), k(2, 'g', '3'), k(3, 'b', '9'), k(4, 'r', 'skip'), k(5, 'w', 'wild')];

// ---------- Playing cards ----------
const SUIT = { s: 'M10 1C6 6 2 8 2 12a4 4 0 0 0 7 3q0 3-2 4h6q-2-1-2-4a4 4 0 0 0 7-3c0-4-4-6-8-11z', h: 'M10 18C4 13 1 10 1 6a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 4-3 7-9 12z', d: 'M10 1l7 9-7 9-7-9z', c: 'M10 1a4 4 0 0 0-3.500 6A4 4 0 1 0 9 13q0 4-2 6h6q-2-2-2-6a4 4 0 1 0 2.500-6A4 4 0 0 0 10 1z' };
const suit = (u) => raw(`<svg viewBox="0 0 20 20" class="su"><path d="${SUIT[u]}"/></svg>`);
const pcard = (x, cls = '') => h`<span class="pc ${x.u === 'h' || x.u === 'd' ? 'red' : ''} ${cls}"><b>${x.r}</b>${suit(x.u)}</span>`;
const RN = { A: 'ace', J: 'jack', Q: 'queen', K: 'king' };
const rn = (r) => (RN[r] || r) + (r === '6' ? 'es' : 's');
const gofish = (c) => {
  const { v, ui, me } = c, L = v.last, ranks = [...new Set(v.hand.map((x) => x.r))], others = c.players.filter((p) => p.id !== me);
  const news = L ? `${c.nm(L.p)} asked ${c.to(L.to)} for ${rn(L.r)}: ${L.n ? `got ${L.n}!` : L.lucky ? 'Go fish! And fished one up!' : 'Go fish!'}${L.book ? ` ${c.nm(L.book.p)} finished the ${rn(L.book.r)}.` : ''}` : '';
  return h`${say(c.myTurn ? (!ui.r ? 'Your turn. Tap a card you want more of.' : `Who has ${rn(ui.r)}?`) : `${c.nm(v.turn)} is asking`, c.myTurn && 'you')}
  ${news && h`<p class="news ${L.n || L.lucky ? 'good' : ''}">${news}</p>`}
  <div class="pond"><svg data-k="pond" viewBox="0 0 200 90" aria-hidden="true"><ellipse cx="100" cy="50" rx="96" ry="38" fill="#0a5e94"/><ellipse cx="100" cy="45" rx="96" ry="38" fill="#4fc0ee"/><g class="fish"><path d="M48 44q10-10 24 0-14 10-24 0l-8 6V38z" fill="#ff8a3c"/><circle cx="65" cy="42" r="1.500"/></g><g class="fish f2"><path d="M152 58q-10-10-24 0 14 10 24 0l8 6V52z" fill="#ffd23f"/><circle cx="135" cy="56" r="1.500"/></g></svg><b>${v.deck}</b><span>${v.deck === 1 ? 'card' : 'cards'} in the pond</span></div>
  <div class="folk">${others.map((p) => h`<button class="who ${c.myTurn && ui.r && v.counts[p.id] ? 'can' : ''}" ${c.myTurn && ui.r && v.counts[p.id] ? act({ to: p.id, r: ui.r }) : ''}>${avatar(p.avatar)}<b>${p.name}</b><small>${plural(v.counts[p.id], 'card')}</small></button>`)}</div>
  <div class="fan">${ranks.map((r) => { const g = v.hand.filter((x) => x.r === r); return h`<button class="stack ${ui.r === r ? 'sel' : ''}" data-k="${r}" aria-label="${rn(r)}" ${c.myTurn && set({ r })}>${g.map((x) => pcard(x))}</button>`; })}</div>
  ${c.playing && h`<p class="sets">Your sets: ${v.books[me].length ? v.books[me].map((r) => h`<b>${r}</b>`) : 'none yet'}</p>`}`;
};
const GH = [{ r: '4', u: 's' }, { r: '7', u: 'h' }, { r: '7', u: 'c' }, { r: '7', u: 'd' }, { r: 'Q', u: 's' }];
const G = (o = {}) => ({ hand: GH, counts: { a: 5, b: 6, c: 7, d: 5 }, books: { a: [], b: [], c: ['9'], d: [] }, deck: 25, turn: 'a', last: null, ...o });

// ---------- Memory ----------
const memory = (c) => {
  const { v } = c, n = v.cards.length, cols = n <= 12 ? 3 : n <= 20 ? 4 : 5;
  return h`${say(v.hit === true ? 'A pair!' : v.hit === false ? 'No match. Remember those!' : c.myTurn ? (v.up.length ? 'Now find its twin.' : 'Your turn. Flip two cards.') : `${c.nm(v.turn)} is flipping`, c.myTurn && 'you')}
  <div class="mem" style="--cols:${cols};--rows:${Math.ceil(n / cols)}">${v.cards.map((f, i) => h`<button data-k="m${i}" class="mc ${f ? 'up' : ''} ${v.got[i] ? 'got' : ''} ${v.up.includes(i) && v.hit === false ? 'no' : ''}" aria-label="${f || `Card ${i + 1}`}" ${c.myTurn && !f && v.up.length < 2 && act({ i })}><span class="in"><i class="bk"></i><i class="fr">${f}</i></span></button>`)}</div>`;
};
const M = (up, o = {}) => { const all = ['🐙', '🍉', '🚀', '🦊', '🐙', '🎈', '🍉', '🦊', '🌵', '🚀', '🌵', '🎈'], got = o.got || {}; return { cards: all.map((f, i) => (up.includes(i) || got[i] ? f : null)), up, got, hit: null, turn: 'a', ...o }; };

// ---------- Liar's Dice ----------
const liar = (c) => {
  const { v, ui, me } = c, b = v.bid;
  const lowest = (f) => (b && f <= b.f ? b.n + 1 : b ? b.n : 1);
  const f = ui.f ?? (b ? (b.f < 6 ? b.f + 1 : 6) : 3), n = Math.min(v.total, Math.max(ui.n ?? 0, lowest(f))), ok = n >= lowest(f);
  return h`${say(v.show ? (v.show.count >= b.n ? `There were ${v.show.count}! ${c.does(v.show.caller, 'loses', 'lose')} a die.` : `Only ${v.show.count}! ${c.does(v.show.loser, 'was bluffing and loses', 'were bluffing and lose')} a die.`) : c.myTurn ? (b ? 'Raise the bid, or call them out.' : 'You open. Make a bid.') : `${c.nm(v.turn)} is thinking`, c.myTurn && 'you')}
  <div class="bid">${b ? h`<small>${c.does(b.p, 'says', 'say')} there are at least</small><div data-k="${b.n}-${b.f}"><b>${b.n}</b><span>\u00d7</span>${die(b.f, 'big')}</div><small>among all ${v.total} dice</small>` : h`<small>No bid yet</small><div><b>${v.total}</b></div><small>dice on the table</small>`}</div>
  ${v.all ? h`<div class="lay">${c.players.filter((p) => v.all[p.id]?.length).map((p) => h`<div>${avatar(p.avatar)}<span>${v.all[p.id].map((d) => die(d, d === b.f || d === 1 ? 'hit' : 'dim'))}</span></div>`)}</div>`
    : h`<div class="cups">${c.players.map((p) => h`<div class="cup ${v.left[p.id] ? '' : 'dead'} ${v.turn === p.id ? 'on' : ''}">${raw('<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 6h24l5 26q-17 8-34 0z" fill="#5a2413"/><path d="M8 6h9l-3 29q-6-.5-11-3z" fill="#7d3820"/><ellipse cx="20" cy="6" rx="12" ry="3" fill="#a4553a"/></svg>')}<small>${p.id === me ? 'You' : p.name}</small><b>${v.left[p.id]}</b></div>`)}</div>`}
  ${!!v.mine.length && !v.all && h`<div class="mine"><small>Only you can see these</small><div>${v.mine.map((d, i) => die(d, d === 1 ? 'big wild' : 'big', `${v.round}-${i}`))}</div></div>`}
  ${c.myTurn && !v.show ? h`<div class="bidder"><div class="faces">${[2, 3, 4, 5, 6].map((x) => h`<button class="${x === f ? 'sel' : ''}" aria-label="Face ${x}" ${set({ f: x })}>${die(x)}</button>`)}</div>
    <div class="row"><button class="chip" aria-label="Fewer" ${n > lowest(f) && set({ n: n - 1, f })}>\u2212</button><b class="num">${n}</b><button class="chip" aria-label="More" ${n < v.total && set({ n: n + 1, f })}>+</button><button class="btn sun" ${ok && act({ t: 'bid', n, f })} ${!ok && raw('disabled')}>Bid ${n} \u00d7 ${f}</button></div>
    ${b && h`<button class="btn hot wide" ${act({ t: 'liar' })}>Liar!</button>`}</div>` : ''}`;
};
const LD = (o = {}) => ({ mine: [1, 4, 4], all: null, left: { a: 3, b: 3, c: 2, d: 3 }, bid: null, show: null, turn: 'a', total: 11, round: 1, ...o });

export default {
  clash: { render: clash, demo: [
    { say: 'Match the card in the middle by color or by number. Cards you can play are lifted.', v: CL(H0, [1, 4, 5], k(9, 'r', '2')), w: ['a'], tap: '[aria-label="red 7"]', then: CL(H0.slice(1), [], k(1, 'r', '7'), { turn: 'b' }) },
    { say: 'Star cards go on anything. Play one and choose the next color.', v: CL(H0.slice(1), [5], k(10, 'y', '1')), w: ['a'], tap: '[aria-label="wild wild"]', ui: { wild: 5 } },
    { say: 'Action cards hit the next player: skip them, make them take cards, or reverse the direction.', v: CL(H0.slice(1, 3), [], k(11, 'g', '+2'), { turn: 'c', msg: 'Maya takes 2 cards', dir: -1 }), w: ['c'] },
    { say: 'Nothing fits? Tap the deck to draw one.', v: CL(H0.slice(1, 3), [], k(12, 'y', '5')), w: ['a'], tap: '.cc.back', then: CL([...H0.slice(1, 3), k(13, 'y', '8')], [13], k(12, 'y', '5'), { drew: 13 }) },
    { say: 'Down to one card? Hit \u201cLast card!\u201d before someone catches you. First empty hand wins.', v: CL(H0.slice(1, 3), [2], k(14, 'g', '6')), w: ['a'], tap: '.btn.sun', then: CL(H0.slice(2, 3), [], k(2, 'g', '3'), { turn: 'b', called: true, msg: 'You: last card!' }) }] },
  gofish: { render: gofish, demo: [
    { say: 'You want four of a kind. Tap a card you already hold.', v: G(), w: ['a'], tap: '[aria-label="7s"]', ui: { r: '7' } },
    { say: 'Then tap who you think has more of them.', v: G(), w: ['a'], ui0: { r: '7' }, tap: '.who', then: G({ hand: [GH[0], GH[4]], books: { a: ['7'], b: [], c: ['9'], d: [] }, counts: { a: 2, b: 5, c: 7, d: 5 }, last: { p: 'a', to: 'b', r: '7', n: 1, book: { p: 'a', r: '7' } } }) },
    { say: 'Got some? Ask again. If not, it\u2019s \u201cGo fish!\u201d: you take a card from the pond and the turn moves on.', v: G({ turn: 'b', deck: 24, last: { p: 'a', to: 'c', r: 'Q', n: 0 } }), w: ['b'] },
    { say: 'Listen to what others ask for. That tells you what they hold. Most sets wins.', v: G({ turn: 'c', deck: 20, last: { p: 'b', to: 'd', r: '4', n: 1 } }), w: ['c'] }] },
  memory: { render: memory, demo: [
    { say: 'Flip two cards.', v: M([0]), w: ['a'], tap: '.mc:nth-child(2)', then: M([0, 1], { hit: false }) },
    { say: 'No match? They flip back, so remember them. Everyone sees the same table.', v: M([0, 1], { hit: false }), w: [], wait: 1300, then: M([], { turn: 'b' }) },
    { say: 'Find a pair and you keep it and go again. Most pairs wins.', v: M([0]), w: ['a'], tap: '.mc:nth-child(5)', then: M([0, 4], { hit: true }) }] },
  liar: { render: liar, demo: [
    { say: 'Everyone rolls in secret. You only see your own dice.', v: LD(), w: ['b'] },
    { say: 'Bid how many dice of one face you think are on the whole table. Ones are wild and count as anything.', v: LD(), w: ['a'], ui0: { f: 4, n: 3 }, tap: '.btn.sun', then: LD({ turn: 'b', bid: { p: 'a', n: 3, f: 4 } }) },
    { say: 'Each bid must go higher: more dice, or the same number of a higher face.', v: LD({ turn: 'c', bid: { p: 'b', n: 5, f: 4 } }), w: ['c'] },
    { say: 'Don\u2019t believe it? Call \u201cLiar!\u201d and every cup lifts. Whoever was wrong loses a die. Last one with dice wins.', v: LD({ bid: { p: 'b', n: 6, f: 4 } }), w: ['a'], tap: '.btn.hot', then: LD({ bid: { p: 'b', n: 6, f: 4 }, all: { a: [1, 4, 4], b: [2, 3, 5], c: [4, 6], d: [1, 2, 6] }, show: { caller: 'a', count: 5, loser: 'b' } }) }] },
};
