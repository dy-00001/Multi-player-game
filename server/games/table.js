import { pick, shuffle } from '../match.js';
const int = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUITS = [...'cdsh'];
const deck52 = () => SUITS.flatMap((u) => RANKS.map((r) => r + u));
const val = (c) => RANKS.indexOf(c.slice(0, -1)) + 2, suit = (c) => c.at(-1);
const bySuit = (a, b) => SUITS.indexOf(suit(a)) - SUITS.indexOf(suit(b)) || val(a) - val(b);

// ---------- Hold'em ----------
const HANDS = ['High card', 'A pair', 'Two pair', 'Three of a kind', 'A straight', 'A flush', 'A full house', 'Four of a kind', 'A straight flush'];
function rank5(c) {
  const v = c.map(val).sort((a, b) => b - a), n = {}; for (const x of v) n[x] = (n[x] || 0) + 1;
  const g = Object.entries(n).map(([k, m]) => [m, +k]).sort((a, b) => b[0] - a[0] || b[1] - a[1]), flush = c.every((x) => suit(x) === suit(c[0]));
  const low = v.join() === '14,5,4,3,2', run = g.length === 5 && (v[0] - v[4] === 4 || low);
  const k = run && flush ? 8 : g[0][0] === 4 ? 7 : g[0][0] === 3 && g[1][0] === 2 ? 6 : flush ? 5 : run ? 4 : g[0][0] === 3 ? 3 : g[0][0] === 2 && g[1][0] === 2 ? 2 : g[0][0] === 2 ? 1 : 0;
  return [k, ...(run ? [low ? 5 : v[0]] : g.map((x) => x[1]))];
}
const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; };
export function best(cards) { let top = [-1]; const n = cards.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) { const r = rank5([cards[a], cards[b], cards[c], cards[d], cards[e]]); if (cmp(r, top) > 0) top = r; } return top; }
export const holdem = {
  setup(g) { g.s = { chips: g.zero(1000), dealer: g.ids[0], hands: 0 }; this.deal(g); },
  live: ({ s }) => (id) => !s.fold[id] && s.hand[id],
  deal(g) {
    const s = g.s, inn = g.ids.filter((id) => s.chips[id] > 0);
    if (inn.length < 2 || s.hands >= g.opt.hands) { s.phase = 'end'; return g.timer(0.5, false); }
    s.hands++; s.blind = 10 * 2 ** Math.min(6, Math.floor((s.hands - 1) / 5));
    s.deck = shuffle(deck52()); s.board = []; s.hand = {}; s.fold = {}; s.bet = g.zero(); s.put = g.zero(); s.acted = []; s.note = {}; s.pots = null;
    for (const id of inn) s.hand[id] = s.deck.splice(0, 2);
    s.dealer = g.next(s.dealer, (id) => s.hand[id]);
    const sb = inn.length === 2 ? s.dealer : g.next(s.dealer, (id) => s.hand[id]), bb = g.next(sb, (id) => s.hand[id]);
    this.pay(g, sb, s.blind); this.pay(g, bb, s.blind * 2); s.raise = s.blind * 2; s.phase = 'bet'; s.turn = bb; g.fx('flip'); this.pass(g);
  },
  pay(g, id, n) { const s = g.s, k = Math.min(n, s.chips[id]); s.chips[id] -= k; s.bet[id] += k; s.put[id] += k; },
  top: ({ s }) => Math.max(...Object.values(s.bet)),
  pass(g) { // find who acts next, or close the betting round
    const s = g.s, live = g.ids.filter(this.live(g));
    if (live.length === 1) return this.show(g);
    const todo = (id) => live.includes(id) && s.chips[id] > 0 && (!s.acted.includes(id) || s.bet[id] < this.top(g));
    const n = live.filter(todo), able = live.filter((id) => s.chips[id] > 0);
    if (!n.length || (able.length <= 1 && s.bet[able[0]] >= this.top(g)) || !able.length) { s.phase = 'street'; return g.timer(1.3, false); }
    s.turn = g.next(s.turn, todo); s.phase = 'bet'; g.timer(35);
  },
  street(g) {
    const s = g.s; for (const id of g.ids) s.bet[id] = 0; s.acted = []; s.raise = s.blind * 2; for (const id in s.note) if (s.note[id] !== 'folds') delete s.note[id];
    if (s.board.length === 5) return this.show(g);
    s.board.push(...s.deck.splice(0, s.board.length ? 1 : 3)); g.fx('flip'); s.turn = s.dealer; this.pass(g);
  },
  show(g) {
    const s = g.s, live = g.ids.filter(this.live(g)), power = {};
    if (live.length > 1) for (const id of live) power[id] = best([...s.hand[id], ...s.board]);
    s.pots = {}; const put = { ...s.put };
    for (;;) { // peel off side pots, smallest stake first
      const inn = g.ids.filter((id) => put[id] > 0); if (!inn.length) break;
      const k = Math.min(...inn.map((id) => put[id])); for (const id of inn) put[id] -= k;
      const can = inn.filter((id) => live.includes(id)), field = can.length ? can : live;
      const win = live.length === 1 ? live : field.filter((id) => field.every((o) => cmp(power[id], power[o]) >= 0));
      const pot = k * inn.length; win.forEach((id, i) => { s.pots[id] = (s.pots[id] || 0) + Math.floor(pot / win.length) + (i < pot % win.length ? 1 : 0); });
    }
    for (const id in s.pots) s.chips[id] += s.pots[id];
    s.shown = live.length > 1 ? Object.fromEntries(live.map((id) => [id, HANDS[power[id][0]]])) : {};
    s.phase = 'show'; g.fx('good'); g.timer(live.length > 1 ? 8 : 4, false);
  },
  waiting: ({ s }) => (s.phase === 'bet' ? [s.turn] : null),
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'bet' || pid !== s.turn) return;
    const due = this.top(g) - s.bet[pid];
    if (a.t === 'fold') { s.fold[pid] = true; s.note[pid] = 'folds'; g.fx('flip'); }
    else if (a.t === 'call') { this.pay(g, pid, due); s.note[pid] = !s.chips[pid] ? 'all in' : due ? 'calls' : 'checks'; g.fx('drop'); }
    else if (a.t === 'raise' && Number.isInteger(a.n)) { // n = how much to put in on top of the call
      if (a.n < 1 || due + a.n > s.chips[pid] || (a.n < s.raise && due + a.n < s.chips[pid])) return;
      s.raise = Math.max(s.raise, a.n); this.pay(g, pid, due + a.n); s.note[pid] = s.chips[pid] ? `raises ${a.n}` : 'all in'; s.acted = []; g.fx('call');
    } else return;
    s.acted.push(pid); this.pass(g);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(s.chips, { unit: 'chips' });
    if (s.phase === 'street') return this.street(g);
    if (s.phase === 'show') return this.deal(g);
    this.action(g, s.turn, { t: this.top(g) > s.bet[s.turn] ? 'fold' : 'call' });
  },
  view(g, pid) {
    const s = g.s, due = pid ? this.top(g) - s.bet[pid] : 0, show = s.phase === 'show', pot = Object.values(s.put).reduce((a, b) => a + b, 0);
    return { phase: s.phase, turn: s.turn, board: s.board, hand: s.hand[pid] || [], bet: s.bet, chips: s.chips, pot, dealer: s.dealer, note: s.note, fold: s.fold, inn: Object.keys(s.hand), due: Math.min(due, s.chips[pid] ?? 0), min: s.raise, blind: s.blind, hands: s.hands, of: g.opt.hands, name: s.hand[pid] && s.board.length >= 3 ? HANDS[best([...s.hand[pid], ...s.board])[0]] : '', pots: show ? s.pots : null, shown: show ? s.shown : null, cards: show && Object.keys(s.shown).length ? Object.fromEntries(Object.keys(s.shown).map((id) => [id, s.hand[id]])) : null, badges: s.chips };
  },
};

// ---------- Twenty-One ----------
export const tally21 = (cards) => { let n = 0, aces = 0; for (const c of cards) { const v = val(c); if (v === 14) aces++; n += v === 14 ? 11 : Math.min(10, v); } while (n > 21 && aces) { n -= 10; aces--; } return n; };
export const twentyone = {
  setup(g) { g.s = { chips: g.zero(200), round: 0, deck: [] }; this.bets(g); },
  bets(g) { const s = g.s; if (s.round >= g.opt.rounds || g.ids.every((id) => s.chips[id] < 10)) { s.phase = 'end'; return g.timer(0.5, false); } s.round++; s.phase = 'bet'; s.bet = {}; s.hand = {}; s.done = {}; s.res = null; g.timer(20); },
  card(g) { const s = g.s; if (s.deck.length < 20) s.deck = shuffle([...deck52(), ...deck52(), ...deck52()]); return s.deck.pop(); },
  waiting: (g) => { const s = g.s; return s.phase === 'bet' ? g.ids.filter((id) => s.chips[id] >= 10 && !s.bet[id]) : s.phase === 'play' ? Object.keys(s.bet).filter((id) => !s.done[id]) : null; },
  action(g, pid, a) {
    const s = g.s;
    if (s.phase === 'bet') { if (!s.bet[pid] && [10, 25, 50, 100].includes(a.n) && s.chips[pid] >= a.n) { s.bet[pid] = a.n; s.chips[pid] -= a.n; g.fx('drop', {}, pid); } return; }
    if (s.phase !== 'play' || !s.bet[pid] || s.done[pid]) return;
    const h = s.hand[pid];
    if (a.t === 'stay') s.done[pid] = true;
    else if (a.t === 'hit') { h.push(this.card(g)); g.fx('flip', {}, pid); if (tally21(h) >= 21) s.done[pid] = true; }
    else if (a.t === 'double' && h.length === 2 && s.chips[pid] >= s.bet[pid]) { s.chips[pid] -= s.bet[pid]; s.bet[pid] *= 2; h.push(this.card(g)); s.done[pid] = true; g.fx('call', {}, pid); }
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(s.chips, { unit: 'chips' });
    if (s.phase === 'bet') { const inn = Object.keys(s.bet); if (!inn.length) return this.bets(g); for (const id of inn) { s.hand[id] = [this.card(g), this.card(g)]; if (tally21(s.hand[id]) === 21) s.done[id] = true; } s.house = [this.card(g), this.card(g)]; s.phase = 'play'; g.fx('flip'); return g.timer(35); }
    if (s.phase === 'play') { for (const id in s.bet) s.done[id] = true; s.phase = 'house'; return g.timer(1, false); }
    if (s.phase === 'house') {
      if (Object.keys(s.bet).some((id) => tally21(s.hand[id]) <= 21) && tally21(s.house) < 17) { s.house.push(this.card(g)); g.fx('flip'); return g.timer(0.9, false); }
      const d = tally21(s.house); s.res = {};
      for (const id in s.bet) { const h = s.hand[id], n = tally21(h), nat = n === 21 && h.length === 2, dn = d === 21 && s.house.length === 2, b = s.bet[id], back = n > 21 ? 0 : nat && !dn ? Math.floor(b * 2.5) : dn && !nat ? 0 : d > 21 || n > d ? b * 2 : n === d ? b : 0; s.chips[id] += back; s.res[id] = back - b; }
      s.phase = 'pay'; g.fx('reveal'); return g.timer(5, false);
    }
    this.bets(g);
  },
  view(g, pid) { const s = g.s; return { phase: s.phase, round: s.round, rounds: g.opt.rounds, chips: s.chips, bet: s.bet, hands: Object.fromEntries(Object.entries(s.hand).map(([id, h]) => [id, { c: h, n: tally21(h) }])), house: !s.house || s.phase === 'bet' ? [] : s.phase === 'play' ? [s.house[0], null] : s.house, hn: s.house && s.phase !== 'play' && s.phase !== 'bet' ? tally21(s.house) : null, done: !!s.done[pid], res: s.res, badges: s.chips }; },
};

// ---------- Hearts ----------
const pen = (c) => (suit(c) === 'h' ? 1 : c === 'Qs' ? 13 : 0);
export const hearts = {
  setup(g) { g.s = { score: g.zero(), round: 0 }; this.deal(g); },
  deal(g) {
    const s = g.s, n = g.ids.length, out = { 3: ['2d'], 4: [], 5: ['2d', '2c'], 6: ['2d', '2c', '2s', '3d'] }[n], d = shuffle(deck52().filter((c) => !out.includes(c)));
    s.round++; s.hand = {}; s.got = Object.fromEntries(g.ids.map((id) => [id, []])); s.give = {}; s.trick = []; s.broken = false; s.first = true; s.won = null;
    g.ids.forEach((id, i) => { s.hand[id] = d.filter((_, k) => k % n === i).sort(bySuit); });
    s.phase = 'give'; g.fx('flip'); g.timer(45);
  },
  waiting: (g) => (g.s.phase === 'give' ? g.ids.filter((id) => !g.s.give[id]) : g.s.phase === 'play' ? [g.s.turn] : null),
  legal({ s }, id) {
    const h = s.hand[id];
    if (!s.trick.length) { if (s.first) return [h.filter((c) => suit(c) === 'c')[0]]; const ok = h.filter((c) => s.broken || suit(c) !== 'h'); return ok.length ? ok : h; }
    const f = h.filter((c) => suit(c) === suit(s.trick[0].c)); if (f.length) return f;
    const clean = s.first ? h.filter((c) => !pen(c)) : h; return clean.length ? clean : h;
  },
  action(g, pid, a) {
    const s = g.s, h = s.hand[pid];
    if (s.phase === 'give') { if (a.t === 'give' && !s.give[pid] && Array.isArray(a.c) && a.c.length === 3 && new Set(a.c).size === 3 && a.c.every((c) => h.includes(c))) s.give[pid] = [...a.c]; return; }
    if (s.phase !== 'play' || pid !== s.turn || !this.legal(g, pid).includes(a.c)) return;
    s.hand[pid] = h.filter((c) => c !== a.c); s.trick.push({ p: pid, c: a.c }); if (suit(a.c) === 'h') s.broken = true; g.fx(a.c === 'Qs' ? 'hit' : 'flip');
    if (s.trick.length < g.ids.length) { s.turn = g.next(pid); return g.timer(25); }
    const lead = suit(s.trick[0].c); s.won = s.trick.filter((x) => suit(x.c) === lead).reduce((m, x) => (val(x.c) > val(m.c) ? x : m)).p; s.phase = 'sweep'; g.timer(1.7, false);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'give') {
      for (const id of g.ids) s.give[id] ??= [...s.hand[id]].sort((x, y) => val(y) - val(x)).slice(0, 3);
      for (const id of g.ids) s.hand[id] = s.hand[id].filter((c) => !s.give[id].includes(c));
      for (const id of g.ids) { const to = g.next(id); s.hand[to] = [...s.hand[to], ...s.give[id]].sort(bySuit); }
      const clubs = g.ids.flatMap((id) => s.hand[id].filter((c) => suit(c) === 'c').map((c) => [val(c), id])).sort((x, y) => x[0] - y[0]); s.turn = clubs[0][1]; s.phase = 'play'; return g.timer(25);
    }
    if (s.phase === 'play') return this.action(g, s.turn, { c: this.legal(g, s.turn).sort((x, y) => val(x) - val(y))[0] });
    if (s.phase === 'sweep') {
      s.got[s.won].push(...s.trick.map((x) => x.c)); s.turn = s.won; s.trick = []; s.first = false;
      if (s.hand[s.turn].length) { s.phase = 'play'; return g.timer(25); }
      s.add = Object.fromEntries(g.ids.map((id) => [id, s.got[id].reduce((n, c) => n + pen(c), 0)]));
      s.moon = g.ids.find((id) => s.add[id] === 26) || null; if (s.moon) for (const id of g.ids) s.add[id] = id === s.moon ? 0 : 26;
      for (const id of g.ids) s.score[id] += s.add[id];
      s.phase = 'tally'; g.fx('reveal'); return g.timer(6, false);
    }
    if (s.round >= g.opt.rounds) return g.finish(s.score, { low: true, note: 'Lowest score wins.' });
    this.deal(g);
  },
  view(g, pid) { const s = g.s, pts = Object.fromEntries(g.ids.map((id) => [id, s.got[id].reduce((n, c) => n + pen(c), 0)])); return { phase: s.phase, round: s.round, rounds: g.opt.rounds, turn: s.turn ?? null, hand: pid ? s.hand[pid] : [], can: s.phase === 'play' && pid === s.turn ? this.legal(g, pid) : [], gave: !!s.give[pid], to: pid ? g.next(pid) : null, trick: s.trick, won: s.phase === 'sweep' ? s.won : null, pts, add: s.phase === 'tally' ? s.add : null, moon: s.moon || null, broken: s.broken, badges: s.score }; },
};

// ---------- Rummy ----------
const lowv = (c) => (val(c) === 14 ? 1 : val(c));
export function meldOf(cards) {
  if (cards.length < 3 || new Set(cards).size !== cards.length) return null;
  if (cards.length <= 4 && cards.every((c) => val(c) === val(cards[0]))) return { k: 'set', c: [...cards].sort(bySuit) };
  if (!cards.every((c) => suit(c) === suit(cards[0]))) return null;
  for (const f of [lowv, val]) { const s = [...cards].sort((a, b) => f(a) - f(b)); if (s.every((c, i) => !i || f(c) === f(s[i - 1]) + 1)) return { k: 'run', c: s }; }
  return null;
}
const dead = (c) => (val(c) === 14 ? 1 : Math.min(10, val(c)));
export const rummy = {
  setup(g) { const n = g.ids.length, d = shuffle(deck52()), s = (g.s = { hand: {}, melds: [], turn: g.ids[0], phase: 'draw', mixes: 0, msg: '', took: null }); for (const id of g.ids) s.hand[id] = d.splice(0, n === 2 ? 10 : n < 5 ? 7 : 6); s.pile = [d.pop()]; s.deck = d; g.timer(35); },
  waiting: ({ s }) => (s.phase === 'end' ? null : [s.turn]),
  out(g) { const s = g.s; if (s.hand[s.turn].length) return false; s.winner = s.turn; s.phase = 'end'; g.fx('good'); g.timer(2, false); return true; },
  action(g, pid, a) {
    const s = g.s, h = s.hand[pid];
    if (s.phase === 'end' || pid !== s.turn) return;
    if (s.phase === 'draw') {
      if (a.t === 'pile' && s.pile.length) { s.took = s.pile.pop(); h.push(s.took); s.msg = `${g.name(pid)} took the ${s.took.slice(0, -1)}`; }
      else if (a.t === 'deck') { if (!s.deck.length) { const top = s.pile.pop(); s.deck = shuffle(s.pile); s.pile = top ? [top] : []; if (++s.mixes >= 2 || !s.deck.length) { s.phase = 'end'; s.winner = null; return g.timer(1.5, false); } } h.push(s.deck.pop()); s.took = null; s.msg = ''; }
      else return;
      s.phase = 'play'; g.fx('flip'); return g.timer(75);
    }
    if (a.t === 'meld' && Array.isArray(a.c) && a.c.length <= 13 && a.c.every((c) => h.includes(c))) { const m = meldOf(a.c); if (!m) return g.fx('toast', { x: 'Not a set or a run yet.' }, pid); s.hand[pid] = h.filter((c) => !a.c.includes(c)); s.melds.push(m); g.fx('good'); if (!this.out(g)) g.bump(); }
    else if (a.t === 'add' && int(a.i, s.melds.length) && h.includes(a.c)) { const m = meldOf([...s.melds[a.i].c, a.c]); if (!m) return g.fx('toast', { x: 'That card doesn\u2019t fit there.' }, pid); s.hand[pid] = h.filter((c) => c !== a.c); s.melds[a.i] = m; g.fx('drop'); if (!this.out(g)) g.bump(); }
    else if (a.t === 'toss' && h.includes(a.c)) { if (a.c === s.took && h.length > 1) return g.fx('toast', { x: 'You just picked that up. Throw another.' }, pid); s.hand[pid] = h.filter((c) => c !== a.c); s.pile.push(a.c); g.fx('drop'); if (this.out(g)) return; s.turn = g.next(pid); s.phase = 'draw'; g.timer(35); }
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') { const left = Object.fromEntries(g.ids.map((id) => [id, s.hand[id].reduce((n, c) => n + dead(c), 0)])); return g.finish(left, { low: true, winners: s.winner ? [s.winner] : undefined, unit: 'left in hand', note: s.winner ? '' : 'The cards ran out. Lightest hand wins.' }); }
    if (s.phase === 'draw') return this.action(g, s.turn, { t: 'deck' });
    this.action(g, s.turn, { t: 'toss', c: [...s.hand[s.turn]].filter((c) => c !== s.took).sort((a, b) => dead(b) - dead(a))[0] ?? s.took });
  },
  view(g, pid) { const s = g.s; return { phase: s.phase, turn: s.turn, hand: pid ? s.hand[pid] : [], melds: s.melds, top: s.pile.at(-1) ?? null, deck: s.deck.length, took: pid === s.turn ? s.took : null, msg: s.msg, winner: s.winner ?? null, badges: Object.fromEntries(g.ids.map((id) => [id, s.hand[id].length])) }; },
};

// ---------- Short Fuse ----------
const PETS = ['taco', 'melon', 'beard', 'disco'];
export const fuse = {
  setup(g) {
    const n = g.ids.length, big = n > 5 ? 2 : 1, s = (g.s = { hand: {}, out: [], turn: g.ids[0], owed: 1, pile: [], msg: '', phase: 'play', uid: 0 }), card = (k) => ({ id: s.uid++, k });
    s.deck = shuffle([...['skip', 'skip', 'skip', 'skip', 'double', 'double', 'double', 'peek', 'peek', 'peek', 'peek', 'mix', 'mix', 'mix', 'gift', 'gift', 'gift'], ...PETS.flatMap((p) => Array(4).fill(p))].flatMap((k) => Array.from({ length: big }, () => card(k))));
    for (const id of g.ids) s.hand[id] = [card('snuff'), ...s.deck.splice(0, 5)];
    s.deck = shuffle([...s.deck, ...Array.from({ length: n - 1 }, () => card('bomb')), card('snuff'), ...(n > 5 ? [card('snuff')] : [])]);
    g.timer(35);
  },
  waiting: ({ s }) => (s.phase === 'end' || s.phase === 'boom' ? null : s.phase === 'gift' ? [s.giver] : [s.turn]),
  next(g, owed = 1) { const s = g.s; s.turn = g.next(s.turn, (id) => !s.out.includes(id)); s.owed = owed; s.seen = null; s.phase = 'play'; g.timer(35); },
  drop(s, id, cid) { const i = s.hand[id].findIndex((c) => c.id === cid); return i < 0 ? null : s.hand[id].splice(i, 1)[0]; },
  action(g, pid, a) {
    const s = g.s;
    if (s.phase === 'gift') { if (pid === s.giver) { const c = this.drop(s, pid, a.c); if (c) { s.hand[s.turn].push(c); s.phase = 'play'; g.fx('good'); g.timer(35); } } return; }
    if (pid !== s.turn || s.phase === 'end' || s.phase === 'boom') return;
    if (s.phase === 'hide') { if (a.t === 'hide' && int(a.i, s.deck.length + 1)) { s.deck.splice(s.deck.length - a.i, 0, s.bomb); s.bomb = null; s.msg = `${g.name(pid)} hid the firework somewhere`; this.used(g); } return; }
    if (a.t === 'draw') {
      const c = s.deck.pop(); s.seen = null;
      if (c.k !== 'bomb') { s.hand[pid].push(c); s.msg = `${g.name(pid)} drew safely`; g.fx('flip'); return this.used(g); }
      const save = s.hand[pid].find((x) => x.k === 'snuff');
      if (save) { this.drop(s, pid, save.id); s.pile.push(save); s.bomb = c; s.phase = 'hide'; s.msg = `${g.name(pid)} snuffed out a firework!`; g.fx('call'); return g.timer(25); }
      s.out.push(pid); s.pile.push(...s.hand[pid], c); s.hand[pid] = []; s.msg = `Boom! ${g.name(pid)} is out`; s.phase = 'boom'; g.fx('hit'); return g.timer(2.6, false);
    }
    if (a.t === 'pair') {
      const two = PETS.includes(a.k) ? s.hand[pid].filter((c) => c.k === a.k).slice(0, 2) : [];
      if (two.length < 2 || !g.has(a.p) || a.p === pid || !s.hand[a.p].length) return;
      for (const c of two) s.pile.push(this.drop(s, pid, c.id));
      const c = pick(s.hand[a.p]); this.drop(s, a.p, c.id); s.hand[pid].push(c); s.msg = `${g.name(pid)} swiped a card from ${g.name(a.p)}`; g.fx('hit'); return g.bump();
    }
    if (a.t !== 'play') return;
    const c = s.hand[pid].find((x) => x.id === a.c);
    if (!c || !['skip', 'double', 'peek', 'mix', 'gift'].includes(c.k) || (c.k === 'gift' && (!g.has(a.p) || a.p === pid || !s.hand[a.p].length))) return;
    this.drop(s, pid, c.id); s.pile.push(c); g.fx('flip');
    if (c.k === 'skip') { s.msg = `${g.name(pid)} skipped`; return this.used(g); }
    if (c.k === 'double') { const n = s.owed > 1 ? s.owed + 1 : 2; this.next(g, n); s.msg = `${g.name(s.turn)} must take ${n} turns`; return; }
    if (c.k === 'peek') { s.seen = s.deck.slice(-3).reverse().map((x) => x.k); s.msg = `${g.name(pid)} peeked at the deck`; }
    if (c.k === 'mix') { s.deck = shuffle(s.deck); s.seen = null; s.msg = `${g.name(pid)} shuffled the deck`; }
    if (c.k === 'gift') { s.giver = a.p; s.phase = 'gift'; s.msg = `${g.name(a.p)} owes ${g.name(pid)} a card`; return g.timer(20); }
    g.bump();
  },
  used(g) { const s = g.s; if (s.owed > 1) { s.owed--; s.phase = 'play'; s.seen = null; return g.timer(35); } this.next(g); },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.out.includes(id) ? s.out.indexOf(id) + 1 : g.ids.length])), { unit: 'rank' });
    if (s.phase === 'boom') { if (g.ids.length - s.out.length === 1) { s.phase = 'end'; return g.timer(0.5, false); } return this.next(g); }
    if (s.phase === 'gift') return this.action(g, s.giver, { c: pick(s.hand[s.giver]).id });
    if (s.phase === 'hide') return this.action(g, s.turn, { t: 'hide', i: Math.floor(Math.random() * (s.deck.length + 1)) });
    this.action(g, s.turn, { t: 'draw' });
  },
  view(g, pid) { const s = g.s, me = pid === s.turn; return { phase: s.phase, turn: s.turn, owed: s.owed, hand: pid ? s.hand[pid] : [], deck: s.deck.length, bombs: s.deck.filter((c) => c.k === 'bomb').length + (s.bomb ? 1 : 0), top: s.pile.at(-1) ?? null, seen: me ? s.seen ?? null : null, out: s.out, giver: s.phase === 'gift' ? s.giver : null, msg: s.msg, counts: Object.fromEntries(g.ids.map((id) => [id, s.hand[id].length])), badges: Object.fromEntries(g.ids.map((id) => [id, s.out.includes(id) ? 'out' : s.hand[id].length])) }; },
};
