import { rnd, pick, shuffle } from '../match.js';
import { SPYWORDS } from '../content/spywords.js';
const int = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const teamWin = (g, t, note = '') => g.finish(Object.fromEntries(g.ids.map((id) => [id, g.team[id] === t ? 1 : 0])), { winners: t == null ? [] : undefined, unit: 'win', note });

// ---------- Line of Five ----------
const DECK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].flatMap((r) => [...'shdc'].map((u) => r + u));
export const lines = {
  setup(g) {
    const n = g.ids.length, s = (g.s = { deck: shuffle([...DECK, ...DECK]), chip: Array(100).fill(-1), locked: [], runs: [[], []], hand: {}, team: 0, count: [0, 0], last: -1, msg: '', pile: [] });
    const cells = shuffle([...DECK, ...DECK].filter((c) => c[0] !== 'J'));
    s.board = range(100).map((i) => ([0, 9, 90, 99].includes(i) ? '*' : cells.pop()));
    const each = n <= 2 ? 7 : n <= 4 ? 6 : n <= 6 ? 5 : n <= 8 ? 4 : 3;
    for (const id of g.ids) s.hand[id] = s.deck.splice(0, each);
    g.timer(45);
  },
  waiting: (g) => (g.s.end ? null : [g.member(g.s.team, g.s.count[g.s.team])]),
  spots({ s }, card) {
    if (card === 'Jd' || card === 'Jc') return range(100).filter((i) => s.board[i] !== '*' && s.chip[i] < 0);        // wild
    if (card === 'Js' || card === 'Jh') return range(100).filter((i) => s.chip[i] === 1 - s.team && !s.locked.includes(i)); // remove
    return range(100).filter((i) => s.board[i] === card && s.chip[i] < 0);
  },
  take({ s }, id, card) { s.hand[id].splice(s.hand[id].indexOf(card), 1); s.pile.push(card); if (!s.deck.length) { s.deck = shuffle(s.pile); s.pile = []; } if (s.deck.length) s.hand[id].push(s.deck.pop()); },
  action(g, pid, a) {
    const s = g.s;
    if (s.end || this.waiting(g)[0] !== pid || !s.hand[pid].includes(a.c)) return;
    if (a.t === 'dead') { if (s.swapped || a.c[0] === 'J' || this.spots(g, a.c).length) return; this.take(g, pid, a.c); s.swapped = true; g.fx('flip'); return g.bump(); }
    if (!int(a.i, 100) || !this.spots(g, a.c).includes(a.i)) return;
    this.take(g, pid, a.c); s.last = a.i; s.swapped = false; s.msg = '';
    if (a.c === 'Js' || a.c === 'Jh') { s.chip[a.i] = -1; g.fx('hit'); s.msg = `${g.name(pid)} removed a chip`; }
    else { s.chip[a.i] = s.team; g.fx('drop'); this.look(g, a.i); }
    if (s.runs[s.team].length >= g.opt.goal) { s.end = 'win'; return g.timer(2.2, false); }
    s.turns = (s.turns || 0) + 1;
    if (s.turns > 400) { s.end = 'draw'; return g.timer(1, false); }
    s.count[s.team]++; s.team = 1 - s.team; g.timer(45);
  },
  look(g, at) {
    const s = g.s, on = (x, y) => x >= 0 && y >= 0 && x < 10 && y < 10 && (s.board[y * 10 + x] === '*' || s.chip[y * 10 + x] === s.team);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (let o = -4; o <= 0; o++) {
      const run = range(5).map((k) => [(at % 10) + dx * (o + k), Math.floor(at / 10) + dy * (o + k)]);
      if (!run.every(([x, y]) => on(x, y))) continue;
      const cells = run.map(([x, y]) => y * 10 + x);
      if (s.runs[s.team].some((r) => cells.filter((c) => r.includes(c)).length > 1)) continue; // may share one chip with an earlier line
      s.runs[s.team].push(cells); s.locked.push(...cells.filter((c) => s.board[c] !== '*')); s.msg = 'A line of five!'; g.fx('good'); return;
    }
  },
  timeout(g) {
    const s = g.s;
    if (s.end) return teamWin(g, s.end === 'win' ? s.team : null, s.end === 'draw' ? 'Nobody could finish.' : '');
    const id = this.waiting(g)[0], ok = s.hand[id].filter((c) => this.spots(g, c).length);
    if (ok.length) { const c = pick(ok); return this.action(g, id, { t: 'put', c, i: pick(this.spots(g, c)) }); }
    s.turns = (s.turns || 0) + 1; if (s.turns > 400) { s.end = 'draw'; return g.timer(1, false); }
    for (const c of [...s.hand[id]]) this.take(g, id, c);
    s.count[s.team]++; s.team = 1 - s.team; g.timer(45);
  },
  view(g, pid) {
    const s = g.s, me = pid && !s.end && this.waiting(g)[0] === pid;
    return { board: s.board, chip: s.chip, runs: s.runs, team: s.team, last: s.last, msg: s.msg, goal: g.opt.goal, end: s.end || '', hand: pid ? s.hand[pid] : [], spots: me ? Object.fromEntries([...new Set(s.hand[pid])].map((c) => [c, this.spots(g, c)])) : {}, swapped: !!s.swapped };
  },
};

// ---------- Checkers ----------
export const checkers = {
  setup(g) { g.s = { b: range(64).map((i) => ((Math.floor(i / 8) + (i % 8)) % 2 ? (i < 24 ? 'b' : i >= 40 ? 'r' : '') : '')), team: 0, count: [0, 0], last: null, chain: null, quiet: 0 }; g.timer(45); },
  waiting: (g) => (g.s.end ? null : [g.member(g.s.team, g.s.count[g.s.team])]),
  steps({ s }, i) {
    const p = s.b[i], me = s.team ? 'b' : 'r', out = { hop: [], jump: [] };
    if (!p || p.toLowerCase() !== me) return out;
    for (const dy of p === p.toUpperCase() ? [-1, 1] : [s.team ? 1 : -1]) for (const dx of [-1, 1]) {
      const at = (k) => { const x = (i % 8) + dx * k, y = Math.floor(i / 8) + dy * k; return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x; }, a = at(1), b = at(2);
      if (a >= 0 && !s.b[a]) out.hop.push(a);
      if (b >= 0 && s.b[a] && s.b[a].toLowerCase() !== me && !s.b[b]) out.jump.push(b);
    }
    return out;
  },
  moves(g) {
    const s = g.s, all = range(64).map((i) => [i, this.steps(g, i)]);
    if (s.chain != null) return { [s.chain]: this.steps(g, s.chain).jump };
    const must = all.some(([, m]) => m.jump.length);
    return Object.fromEntries(all.map(([i, m]) => [i, must ? m.jump : m.hop]).filter(([, m]) => m.length));
  },
  action(g, pid, a) {
    const s = g.s;
    if (s.end || this.waiting(g)[0] !== pid || !int(a.f, 64) || !int(a.to, 64) || !this.moves(g)[a.f]?.includes(a.to)) return;
    const p = s.b[a.f], jump = Math.abs(a.to - a.f) > 9;
    s.b[a.f] = ''; s.b[a.to] = p; s.last = [a.f, a.to]; s.ids = null; g.fx(jump ? 'hit' : 'drop');
    if (jump) s.b[(a.f + a.to) / 2] = '';
    const king = p === p.toLowerCase() && Math.floor(a.to / 8) === (s.team ? 7 : 0);
    if (king) { s.b[a.to] = p.toUpperCase(); g.fx('good'); }
    s.quiet = jump || p === p.toLowerCase() ? 0 : s.quiet + 1;
    if (jump && !king && this.steps(g, a.to).jump.length) { s.chain = a.to; return g.timer(30); }
    s.chain = null; s.count[s.team]++; s.team = 1 - s.team;
    if (!Object.keys(this.moves(g)).length) { s.end = 'win'; s.won = 1 - s.team; return g.timer(1.8, false); }
    if (s.quiet >= 40) { s.end = 'draw'; return g.timer(1.5, false); }
    g.timer(45);
  },
  timeout(g) { const s = g.s; if (s.end) return teamWin(g, s.won ?? null, s.end === 'draw' ? 'A draw. Nobody can break through.' : ''); const m = this.moves(g), f = pick(Object.keys(m)); this.action(g, this.waiting(g)[0], { f: +f, to: pick(m[f]) }); },
  view(g, pid) { const s = g.s, me = pid && !s.end && this.waiting(g)[0] === pid; return { b: s.b, team: s.team, last: s.last, chain: s.chain, moves: me ? this.moves(g) : {}, left: ['r', 'b'].map((c) => s.b.filter((x) => x.toLowerCase() === c).length), end: s.end || '', won: s.won ?? null }; },
};

// ---------- Flip It (reversi) ----------
export const flip = {
  setup(g) { const b = Array(64).fill(-1); b[27] = b[36] = 1; b[28] = b[35] = 0; g.s = { b, team: 0, count: [0, 0], last: -1, msg: '' }; g.timer(40); },
  waiting: (g) => (g.s.end ? null : [g.member(g.s.team, g.s.count[g.s.team])]),
  turns({ s }, i, t = s.team) {
    if (s.b[i] !== -1) return [];
    const out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const run = []; let x = (i % 8) + dx, y = Math.floor(i / 8) + dy;
      while (x >= 0 && y >= 0 && x < 8 && y < 8 && s.b[y * 8 + x] === 1 - t) { run.push(y * 8 + x); x += dx; y += dy; }
      if (run.length && x >= 0 && y >= 0 && x < 8 && y < 8 && s.b[y * 8 + x] === t) out.push(...run);
    }
    return out;
  },
  open(g, t) { return range(64).filter((i) => this.turns(g, i, t).length); },
  action(g, pid, a) {
    const s = g.s;
    if (s.end || this.waiting(g)[0] !== pid || !int(a.i, 64)) return;
    const f = this.turns(g, a.i);
    if (!f.length) return;
    for (const i of [a.i, ...f]) s.b[i] = s.team;
    s.last = a.i; s.msg = ''; g.fx('flip'); s.count[s.team]++;
    if (this.open(g, 1 - s.team).length) s.team = 1 - s.team;
    else if (this.open(g, s.team).length) s.msg = 'No move for the other side. Go again!';
    else { s.end = true; return g.timer(2, false); }
    g.timer(40);
  },
  timeout(g) { const s = g.s; if (s.end) { const n = [0, 1].map((t) => s.b.filter((x) => x === t).length); return teamWin(g, n[0] === n[1] ? null : n[0] > n[1] ? 0 : 1, `${n[0]} to ${n[1]}`); } this.action(g, this.waiting(g)[0], { i: pick(this.open(g, s.team)) }); },
  view(g, pid) { const s = g.s; return { b: s.b, team: s.team, last: s.last, msg: s.msg, open: pid && !s.end && this.waiting(g)[0] === pid ? this.open(g, s.team) : [], n: [0, 1].map((t) => s.b.filter((x) => x === t).length) }; },
};

// ---------- Sea Battle ----------
const FLEET = [4, 3, 3, 2];
function fleet() {
  const used = new Set(), out = [];
  for (const n of FLEET) for (;;) {
    const flat = rnd(2), x = rnd(flat ? 9 - n : 8), y = rnd(flat ? 8 : 9 - n), cells = range(n).map((k) => (y + (flat ? 0 : k)) * 8 + x + (flat ? k : 0));
    if (cells.some((c) => used.has(c))) continue;
    for (const c of cells) for (const d of [-9, -8, -7, -1, 0, 1, 7, 8, 9]) { const q = c + d; if (q >= 0 && q < 64 && Math.abs((q % 8) - (c % 8)) <= 1) used.add(q); }
    out.push(cells); break;
  }
  return out;
}
export const battle = {
  setup(g) { g.s = { ships: [fleet(), fleet()], shots: [[], []], phase: 'plan', ok: [], team: 0, count: [0, 0], msg: '' }; g.timer(30); },
  captain: (g, t) => g.member(t, 0),
  waiting(g) { const s = g.s; if (s.phase === 'plan') return [0, 1].map((t) => this.captain(g, t)).filter((id) => !s.ok.includes(id)); return s.phase === 'end' ? null : [g.member(s.team, s.count[s.team])]; },
  action(g, pid, a) {
    const s = g.s, t = g.team[pid];
    if (!this.waiting(g)?.includes(pid)) return;
    if (s.phase === 'plan') { if (a.t === 'mix') { s.ships[t] = fleet(); g.fx('flip', {}, pid); } if (a.t === 'ok') s.ok.push(pid); return; }
    if (!int(a.i, 64) || s.shots[t].includes(a.i)) return;
    s.shots[t].push(a.i);
    const ship = s.ships[1 - t].find((c) => c.includes(a.i));
    if (!ship) { s.msg = 'Splash! A miss.'; g.fx('splash'); s.count[t]++; s.team = 1 - t; return g.timer(35); }
    const sunk = ship.every((c) => s.shots[t].includes(c)); s.msg = sunk ? 'Hit and sunk! Fire again.' : 'Direct hit! Fire again.'; g.fx(sunk ? 'good' : 'hit');
    if (s.ships[1 - t].flat().every((c) => s.shots[t].includes(c))) { s.phase = 'end'; return g.timer(2.5, false); }
    g.timer(35);
  },
  timeout(g) { const s = g.s; if (s.phase === 'plan') { s.phase = 'fire'; g.fx('go'); return g.timer(35); } if (s.phase === 'end') return teamWin(g, s.team); this.action(g, this.waiting(g)[0], { i: pick(range(64).filter((i) => !s.shots[s.team].includes(i))) }); },
  view(g, pid) {
    const s = g.s, t = pid ? g.team[pid] : 0, sea = (o) => ({ shots: s.shots[1 - o], hits: s.shots[1 - o].filter((i) => s.ships[o].flat().includes(i)), sunk: s.ships[o].filter((c) => c.every((x) => s.shots[1 - o].includes(x))) });
    return { phase: s.phase, team: s.team, me: t, msg: s.msg, ready: pid ? s.ok.includes(pid) || this.captain(g, t) !== pid : true, own: { ...sea(t), ships: pid || s.phase === 'end' ? s.ships[t] : [] }, foe: { ...sea(1 - t), ships: s.phase === 'end' ? s.ships[1 - t] : [] }, fleet: FLEET };
  },
};

// ---------- Dice Dash ----------
export const BOXES = ['1', '2', '3', '4', '5', '6', 'three', 'four', 'house', 'small', 'large', 'five', 'any'];
export function boxScore(box, d) {
  const n = range(7).map((v) => d.filter((x) => x === v).length), all = d.reduce((a, b) => a + b, 0), has = (...v) => v.every((x) => n[x]);
  if (/^\d$/.test(box)) return n[+box] * +box;
  if (box === 'three') return n.some((x) => x >= 3) ? all : 0;
  if (box === 'four') return n.some((x) => x >= 4) ? all : 0;
  if (box === 'house') return (n.includes(3) && n.includes(2)) || n.includes(5) ? 25 : 0;
  if (box === 'small') return has(1, 2, 3, 4) || has(2, 3, 4, 5) || has(3, 4, 5, 6) ? 30 : 0;
  if (box === 'large') return has(1, 2, 3, 4, 5) || has(2, 3, 4, 5, 6) ? 40 : 0;
  if (box === 'five') return n.includes(5) ? 50 : 0;
  return all;
}
export const dicey = {
  setup(g) { g.s = { card: Object.fromEntries(g.ids.map((id) => [id, {}])), round: 0 }; this.deal(g); },
  boxes: (g) => (g.opt.size === 13 ? BOXES : ['4', '5', '6', 'three', 'house', 'small', 'any']),
  deal(g) { const s = g.s; s.round++; s.dice = {}; s.roll = g.zero(1); s.done = {}; for (const id of g.ids) s.dice[id] = range(5).map(() => 1 + rnd(6)); g.fx('dice'); g.timer(60); },
  waiting: (g) => (g.s.phase === 'show' ? null : g.ids.filter((id) => !g.s.done[id])),
  total(g, id) { const c = g.s.card[id], up = range(6).reduce((n, i) => n + (c[i + 1] || 0), 0); return Object.values(c).reduce((a, b) => a + b, 0) + (g.opt.size === 13 && up >= 63 ? 35 : 0); },
  action(g, pid, a) {
    const s = g.s;
    if (s.phase === 'show' || s.done[pid]) return;
    if (a.t === 'roll' && s.roll[pid] < 3 && Array.isArray(a.keep) && a.keep.length <= 5 && a.keep.every((k) => int(k, 5)) && new Set(a.keep).size < 5) { s.dice[pid] = s.dice[pid].map((d, i) => (a.keep.includes(i) ? d : 1 + rnd(6))); s.roll[pid]++; g.fx('dice', {}, pid); }
    else if (a.t === 'box' && this.boxes(g).includes(a.b) && s.card[pid][a.b] === undefined) { const n = boxScore(a.b, s.dice[pid]); s.card[pid][a.b] = n; s.done[pid] = { b: a.b, n }; g.fx(n >= 25 ? 'good' : 'drop', {}, pid); }
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'show') { s.phase = ''; if (s.round >= this.boxes(g).length) return g.finish(Object.fromEntries(g.ids.map((id) => [id, this.total(g, id)]))); return this.deal(g); }
    for (const id of g.ids) if (!s.done[id]) { const best = this.boxes(g).filter((b) => s.card[id][b] === undefined).sort((x, y) => boxScore(y, s.dice[id]) - boxScore(x, s.dice[id]))[0]; this.action(g, id, { t: 'box', b: best }); }
    s.phase = 'show'; g.timer(3.5, false);
  },
  view(g, pid) { const s = g.s, d = s.dice[pid]; return { round: s.round, boxes: this.boxes(g), dice: d || null, roll: s.roll[pid] ?? 0, done: s.done[pid] || null, card: s.card[pid] || {}, might: d ? Object.fromEntries(this.boxes(g).map((b) => [b, boxScore(b, d)])) : {}, bonus: g.opt.size === 13, all: s.phase === 'show' ? s.done : null, badges: Object.fromEntries(g.ids.map((id) => [id, this.total(g, id)])) }; },
};

// ---------- Secret Words ----------
export const spywords = {
  setup(g) {
    const key = shuffle([...Array(9).fill(0), ...Array(8).fill(1), ...Array(7).fill(2), 3]); // 0 red, 1 yellow, 2 nobody, 3 trap
    g.s = { words: g.draw(SPYWORDS, 25, 'spywords'), key, up: Array(25).fill(false), team: 0, phase: 'clue', clue: null, left: 0, point: {}, turns: 0, log: [] };
    g.timer(120);
  },
  boss: (g, t) => g.member(t, 0),
  waiting(g) { const s = g.s; return s.phase === 'clue' ? [this.boss(g, s.team)] : s.phase === 'guess' ? g.ids.filter((id) => g.team[id] === s.team && id !== this.boss(g, s.team)) : null; },
  need: ({ s }, t) => s.key.filter((k, i) => k === t && !s.up[i]).length,
  action(g, pid, a) {
    const s = g.s;
    if (!this.waiting(g)?.includes(pid)) return;
    if (s.phase === 'clue') {
      if (a.t !== 'clue') return;
      const m = String(a.text ?? '').trim().match(/^([^\s\d]{1,20})\s+(\d)$/);
      if (!m) return g.fx('toast', { x: 'Type one word and a number, like: ocean 2' }, pid);
      if (s.words.some((w, i) => !s.up[i] && (w.toLowerCase().includes(m[1].toLowerCase()) || m[1].toLowerCase().includes(w.toLowerCase())))) return g.fx('toast', { x: 'That word is on the table.' }, pid);
      s.clue = { w: m[1], n: +m[2] }; s.left = +m[2] ? +m[2] + 1 : 25; s.log.unshift({ t: s.team, ...s.clue }); s.phase = 'guess'; s.point = {}; g.fx('call'); return g.timer(120);
    }
    if (a.t === 'pass') return this.swap(g);
    if (a.t !== 'tap' || !int(a.i, 25) || s.up[a.i]) return;
    if (s.point[pid] === a.i) { delete s.point[pid]; return; }
    s.point[pid] = a.i;
    // A card flips when more than half the team that is online points at it.
    const on = this.waiting(g).filter((id) => g.online(id)), votes = on.filter((id) => s.point[id] === a.i).length;
    if (votes * 2 <= on.length) return;
    s.up[a.i] = true; s.point = {}; s.last = a.i;
    const k = s.key[a.i];
    if (k === 3) { s.won = 1 - s.team; s.note = `${s.words[a.i]} was the trap.`; s.phase = 'end'; g.fx('bad'); return g.timer(3.5, false); }
    for (const t of [0, 1]) if (!this.need(g, t)) { s.won = t; s.phase = 'end'; g.fx('good'); return g.timer(3, false); }
    if (k !== s.team) { g.fx('bad'); return this.swap(g); }
    g.fx('good'); if (--s.left <= 0) return this.swap(g);
    g.bump();
  },
  swap(g) { const s = g.s; s.team = 1 - s.team; s.phase = 'clue'; s.clue = null; s.point = {}; if (++s.turns >= 24) { s.phase = 'end'; const n = [this.need(g, 0), this.need(g, 1)]; s.won = n[0] === n[1] ? null : n[0] < n[1] ? 0 : 1; s.note = 'Out of turns. Fewest words left wins.'; return g.timer(1.5, false); } g.timer(120); },
  timeout(g) { const s = g.s; if (s.phase === 'end') return teamWin(g, s.won, s.note || ''); this.swap(g); },
  view(g, pid) {
    const s = g.s, bosses = [this.boss(g, 0), this.boss(g, 1)], see = bosses.includes(pid) || s.phase === 'end';
    return { words: s.words, up: s.up, key: s.key.map((k, i) => (see || s.up[i] ? k : null)), team: s.team, phase: s.phase, clue: s.clue, left: s.left, bosses, boss: bosses.includes(pid), point: s.point, need: [this.need(g, 0), this.need(g, 1)], last: s.last ?? -1, log: s.log.slice(0, 4), won: s.won ?? null, badges: Object.fromEntries(bosses.map((id) => [id, 'spy'])) };
  },
};
