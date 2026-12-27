import { rnd, pick, shuffle } from '../match.js';

// ---------- Color Clash ----------
const COLORS = ['r', 'y', 'g', 'b'];
function clashDeck(copies) {
  const d = []; let id = 0;
  for (let k = 0; k < copies; k++) {
    for (const c of COLORS) {
      d.push({ id: id++, c, v: '0' });
      for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', '+2']) d.push({ id: id++, c, v }, { id: id++, c, v });
    }
    for (let i = 0; i < 4; i++) d.push({ id: id++, c: 'w', v: 'wild' }, { id: id++, c: 'w', v: '+4' });
  }
  return shuffle(d);
}
const worth = (c) => (c.c === 'w' ? 50 : /^\d$/.test(c.v) ? +c.v : 20);
export const clash = {
  setup(g) {
    const s = (g.s = { deck: clashDeck(g.ids.length > 6 ? 2 : 1), hand: {}, turn: g.ids[0], dir: 1, drew: null, open: null, called: {}, msg: '' });
    for (const id of g.ids) s.hand[id] = s.deck.splice(0, g.opt.deal);
    const i = s.deck.findIndex((c) => /^\d$/.test(c.v));
    s.top = s.deck.splice(i, 1)[0]; s.pile = []; s.color = s.top.c;
    g.timer(30);
  },
  waiting: ({ s }) => (s.out ? null : [s.turn]),
  ok: ({ s }, c) => c.c === 'w' || c.c === s.color || c.v === s.top.v,
  give(g, pid, n) {
    const s = g.s;
    for (let i = 0; i < n; i++) { if (!s.deck.length) { s.deck = shuffle(s.pile); s.pile = []; } if (!s.deck.length) return; s.hand[pid].push(s.deck.pop()); }
    s.called[pid] = false;
  },
  pass(g, skip = 0) { const s = g.s; for (let i = 0; i <= skip; i++) s.turn = g.next(s.turn, undefined, s.dir); s.drew = null; g.timer(30); },
  action(g, pid, a) {
    const s = g.s;
    if (s.out) return;
    if (a.t === 'call') { if (s.hand[pid].length <= 2) { s.called[pid] = true; if (s.open === pid) s.open = null; g.fx('call'); s.msg = `${g.name(pid)}: last card!`; } return; }
    if (a.t === 'catch') { if (s.open && s.open !== pid) { this.give(g, s.open, 2); s.msg = `${g.name(pid)} caught ${g.name(s.open)}. Two extra cards!`; s.open = null; g.fx('bad'); } return; }
    if (pid !== s.turn) return;
    if (a.t === 'draw' && s.drew === null) {
      s.open = null; g.fx('flip');
      const had = s.hand[pid].length;
      this.give(g, pid, 1);
      const c = s.hand[pid].length > had ? s.hand[pid].at(-1) : null;
      s.stall = c ? 0 : (s.stall || 0) + 1;
      // Deck empty and nobody can move: lightest hand wins.
      if (s.stall > g.ids.length) { const sum = (id) => s.hand[id].reduce((n, x) => n + worth(x), 0); s.out = g.ids.reduce((a, b) => (sum(b) < sum(a) ? b : a)); return g.timer(1.6, false); }
      s.msg = c ? `${g.name(pid)} drew a card` : 'The deck is empty';
      if (c && this.ok(g, c)) { s.drew = c.id; g.timer(15); } else this.pass(g);
    } else if (a.t === 'pass' && s.drew !== null) this.pass(g);
    else if (a.t === 'play') {
      const c = s.hand[pid].find((x) => x.id === a.id);
      if (!c || !this.ok(g, c) || (s.drew !== null && s.drew !== c.id) || (c.c === 'w' && !COLORS.includes(a.color))) return;
      s.hand[pid] = s.hand[pid].filter((x) => x !== c);
      s.pile.push(s.top); s.top = c; s.color = c.c === 'w' ? a.color : c.c; s.msg = ''; s.open = null; s.stall = 0;
      g.fx('flip');
      const left = s.hand[pid].length;
      if (!left) { s.out = pid; return g.timer(1.6, false); }
      if (left === 1 && !s.called[pid]) s.open = pid;
      let skip = 0;
      if (c.v === 'rev') { s.dir *= -1; if (g.ids.length === 2) skip = 1; }
      if (c.v === 'skip') skip = 1;
      if (c.v[0] === '+') { const v = g.next(pid, undefined, s.dir); this.give(g, v, +c.v[1]); s.msg = `${g.name(v)} takes ${c.v[1]} cards`; skip = 1; g.fx('hit'); }
      this.pass(g, skip);
    }
  },
  timeout(g) {
    const s = g.s;
    if (s.out) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.hand[id].reduce((n, c) => n + worth(c), 0)])), { winners: [s.out], unit: 'left in hand', low: true });
    // Out of time: play something legal, so a distracted player never stalls the table.
    const can = s.hand[s.turn].filter((c) => this.ok(g, c) && (s.drew === null || s.drew === c.id));
    if (can.length) this.action(g, s.turn, { t: 'play', id: pick(can).id, color: pick(COLORS) }); else this.action(g, s.turn, { t: 'draw' });
  },
  view(g, pid) {
    const s = g.s, hand = pid ? s.hand[pid] : [], mine = pid === s.turn && !s.out;
    return { hand, can: mine ? hand.filter((c) => this.ok(g, c) && (s.drew === null || s.drew === c.id)).map((c) => c.id) : [], top: s.top, color: s.color, dir: s.dir, turn: s.turn, drew: mine ? s.drew : null, open: s.open, called: !!s.called[pid], msg: s.msg, out: s.out,
      badges: Object.fromEntries(g.ids.map((id) => [id, s.hand[id].length])) };
  },
};

// ---------- Go Fish ----------
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['s', 'h', 'd', 'c'];
export const gofish = {
  setup(g) {
    const deck = shuffle(RANKS.flatMap((r) => SUITS.map((u) => ({ r, u }))));
    const s = (g.s = { deck, hand: {}, books: Object.fromEntries(g.ids.map((id) => [id, []])), turn: g.ids[0], last: null });
    for (const id of g.ids) s.hand[id] = deck.splice(0, g.ids.length > 3 ? 5 : 7);
    this.tidy(g); this.step(g);
  },
  waiting: ({ s }) => (s.done ? null : [s.turn]),
  tidy(g) {
    const s = g.s;
    for (let again = true; again;) {
      again = false;
      for (const id of g.ids) {
        for (const r of RANKS) if (s.hand[id].filter((c) => c.r === r).length === 4) { s.hand[id] = s.hand[id].filter((c) => c.r !== r); s.books[id].push(r); if (s.last) s.last.book = { p: id, r }; g.fx('good'); }
        if (!s.hand[id].length && s.deck.length) { s.hand[id] = s.deck.splice(0, 3); again = true; }
      }
    }
    s.done = g.ids.every((id) => !s.hand[id].length);
  },
  step(g) { const s = g.s; if (s.done) return g.timer(2, false); if (!s.hand[s.turn].length) s.turn = g.next(s.turn, (id) => s.hand[id].length > 0); g.timer(35); },
  action(g, pid, a) {
    const s = g.s;
    if (s.done || pid !== s.turn || !g.has(a.to) || a.to === pid || !s.hand[a.to].length || !s.hand[pid].some((c) => c.r === a.r)) return;
    const got = s.hand[a.to].filter((c) => c.r === a.r);
    s.last = { p: pid, to: a.to, r: a.r, n: got.length };
    let again = got.length > 0;
    if (got.length) { s.hand[a.to] = s.hand[a.to].filter((c) => c.r !== a.r); s.hand[pid].push(...got); g.fx('flip'); }
    else if (s.deck.length) { const c = s.deck.pop(); s.hand[pid].push(c); again = s.last.lucky = c.r === a.r; g.fx(again ? 'good' : 'splash'); }
    this.tidy(g);
    if (!again) s.turn = g.next(pid, (id) => s.hand[id].length > 0);
    this.step(g);
  },
  timeout(g) {
    const s = g.s;
    if (s.done) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.books[id].length])), { unit: 'sets' });
    this.action(g, s.turn, { to: pick(g.ids.filter((id) => id !== s.turn && s.hand[id].length)), r: pick(s.hand[s.turn]).r });
  },
  view: (g, pid) => {
    const s = g.s;
    return { hand: pid ? [...s.hand[pid]].sort((a, b) => RANKS.indexOf(a.r) - RANKS.indexOf(b.r)) : [], counts: Object.fromEntries(g.ids.map((id) => [id, s.hand[id].length])), books: s.books, deck: s.deck.length, turn: s.turn, last: s.last,
      badges: Object.fromEntries(g.ids.map((id) => [id, s.books[id].length])) };
  },
};

// ---------- Memory ----------
const FACES = [...'🐙🦊🐸🦁🐼🦉🐳🦋🌵🍄🌻🍉🍒🍕🧁🚀⛵🎈🎸🪁⚽🔔🧩🎩'];
export const memory = {
  setup(g) {
    const faces = shuffle(FACES).slice(0, g.opt.pairs);
    g.s = { cards: shuffle([...faces, ...faces]), up: [], got: {}, turn: g.ids[0], score: g.zero(), phase: 'flip' };
    g.timer(20);
  },
  waiting: ({ s }) => (s.phase === 'flip' ? [s.turn] : null),
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'flip' || pid !== s.turn || !Number.isInteger(a.i) || !s.cards[a.i] || s.got[a.i] || s.up.includes(a.i)) return;
    s.up.push(a.i); g.fx('flip');
    if (s.up.length < 2) return g.timer(15);
    s.hit = s.cards[s.up[0]] === s.cards[s.up[1]]; s.phase = 'look';
    if (s.hit) g.fx('good');
    g.timer(s.hit ? 0.8 : 1.5, false);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'flip') return this.action(g, s.turn, { i: pick(s.cards.map((_, i) => i).filter((i) => !s.got[i] && !s.up.includes(i))) });
    if (s.hit) { s.up.forEach((i) => { s.got[i] = s.turn; }); s.score[s.turn]++; } else s.turn = g.next(s.turn);
    s.up = []; s.phase = 'flip';
    if (Object.keys(s.got).length === s.cards.length) return g.finish(s.score, { unit: 'pairs' });
    g.timer(20);
  },
  view: ({ s }) => ({ cards: s.cards.map((f, i) => (s.up.includes(i) || s.got[i] ? f : null)), got: s.got, up: s.up, hit: s.phase === 'look' ? s.hit : null, turn: s.turn, badges: s.score }),
};

// ---------- Liar's Dice ----------
export const liar = {
  setup(g) { g.s = { left: g.zero(g.opt.dice), turn: g.ids[0], outs: [], round: 0 }; this.roll(g); },
  roll(g) {
    const s = g.s; s.dice = {}; s.bid = null; s.show = null; s.round++;
    for (const id of g.ids) s.dice[id] = Array.from({ length: s.left[id] }, () => 1 + rnd(6)).sort();
    g.fx('dice'); g.timer(45);
  },
  total: ({ s }) => Object.values(s.left).reduce((a, b) => a + b, 0),
  waiting: ({ s }) => (s.show ? null : [s.turn]),
  action(g, pid, a) {
    const s = g.s, b = s.bid;
    if (s.show || pid !== s.turn) return;
    if (a.t === 'bid') {
      if (!Number.isInteger(a.n) || !Number.isInteger(a.f) || a.n < 1 || a.n > this.total(g) || a.f < 2 || a.f > 6) return;
      if (b && !(a.n > b.n || (a.n === b.n && a.f > b.f))) return;
      s.bid = { p: pid, n: a.n, f: a.f }; g.fx('drop');
      s.turn = g.next(pid, (id) => s.left[id] > 0); g.timer(45);
    } else if (a.t === 'liar' && b) {
      const count = Object.values(s.dice).flat().filter((d) => d === b.f || d === 1).length;
      const loser = count >= b.n ? pid : b.p;
      s.show = { caller: pid, count, loser }; g.fx(count >= b.n ? 'bad' : 'hit'); g.timer(7, false);
    }
  },
  timeout(g) {
    const s = g.s;
    if (!s.show) return s.bid ? this.action(g, s.turn, { t: 'liar' }) : this.action(g, s.turn, { t: 'bid', n: 1, f: 2 + rnd(5) });
    const l = s.show.loser;
    if (--s.left[l] === 0) s.outs.push(l);
    const alive = g.ids.filter((id) => s.left[id] > 0);
    if (alive.length === 1) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.left[id] ? g.ids.length : s.outs.indexOf(id) + 1])), { unit: 'rank' });
    s.turn = s.left[l] ? l : g.next(l, (id) => s.left[id] > 0);
    this.roll(g);
  },
  view(g, pid) {
    const s = g.s;
    return { mine: pid ? s.dice[pid] : [], all: s.show ? s.dice : null, left: s.left, bid: s.bid, show: s.show, turn: s.turn, total: this.total(g), round: s.round, badges: s.left };
  },
};
