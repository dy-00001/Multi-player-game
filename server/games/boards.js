import { Chess } from 'chess.js';
import { rnd, pick, shuffle } from '../match.js';
import { LADDERS, SNAKES } from '../../public/shared/catalog.js';

const isCell = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const teamScores = (g, team) => Object.fromEntries(g.ids.map((id) => [id, g.team[id] === team ? 1 : 0]));

export const fourrow = {
  setup(g) { g.s = { board: Array(42).fill(-1), team: 0, count: [0, 0], last: -1, line: null }; g.timer(30); },
  waiting: (g) => (g.s.line || g.s.full ? null : [g.member(g.s.team, g.s.count[g.s.team])]),
  action(g, pid, a) {
    const s = g.s;
    if (s.line || s.full || this.waiting(g)[0] !== pid || !isCell(a.c, 7)) return;
    let r = 5;
    while (r >= 0 && s.board[r * 7 + a.c] !== -1) r--;
    if (r < 0) return;
    const at = r * 7 + a.c;
    s.board[at] = s.team; s.last = at; g.fx('drop');
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [at];
      for (const d of [1, -1]) {
        let y = r + dr * d, x = a.c + dc * d;
        while (y >= 0 && y < 6 && x >= 0 && x < 7 && s.board[y * 7 + x] === s.team) { line.push(y * 7 + x); y += dr * d; x += dc * d; }
      }
      if (line.length >= 4) s.line = line;
    }
    s.full = !s.board.includes(-1);
    if (s.line || s.full) return g.timer(1.6, false);
    s.count[s.team]++; s.team = 1 - s.team; g.timer(30);
  },
  timeout(g) {
    const s = g.s;
    if (s.line) return g.finish(teamScores(g, s.team), { unit: 'win' });
    if (s.full) return g.finish(g.zero(), { winners: [], unit: 'win', note: 'A draw. The board is full.' });
    this.action(g, this.waiting(g)[0], { c: pick([0, 1, 2, 3, 4, 5, 6].filter((c) => s.board[c] === -1)) });
  },
  view: (g) => ({ board: g.s.board, turn: g.s.team, last: g.s.last, line: g.s.line }),
};

export const chess = {
  setup(g) { g.s = { c: new Chess(), count: [0, 0], last: null, end: '' }; g.timer(g.opt.secs); },
  side: (g) => (g.s.c.turn() === 'w' ? 0 : 1),
  waiting(g) { const t = this.side(g); return g.s.end ? null : [g.member(t, g.s.count[t])]; },
  action(g, pid, a) {
    const s = g.s;
    if (s.end || this.waiting(g)[0] !== pid) return;
    const t = this.side(g);
    let m;
    try { m = s.c.move({ from: String(a.from), to: String(a.to), promotion: ['q', 'r', 'b', 'n'].includes(a.p) ? a.p : 'q' }); } catch { return; }
    s.count[t]++; s.last = [m.from, m.to]; g.fx(m.captured ? 'hit' : 'drop');
    if (s.c.isCheckmate()) { s.end = 'Checkmate'; s.win = t; }
    else if (s.c.isStalemate()) s.end = 'Stalemate';
    else if (s.c.isDraw()) s.end = 'Draw';
    if (s.end) g.timer(2.5, false); else g.timer(g.opt.secs);
  },
  timeout(g) {
    const s = g.s;
    if (s.end) return s.win == null ? g.finish(g.zero(), { winners: [], unit: 'win', note: s.end }) : g.finish(teamScores(g, s.win), { unit: 'win', note: s.end });
    const m = pick(s.c.moves({ verbose: true }));
    this.action(g, this.waiting(g)[0], { from: m.from, to: m.to, p: 'q' });
  },
  view(g, pid) {
    const s = g.s, moves = {};
    if (pid && this.waiting(g)?.[0] === pid) {
      // Listing legal moves is the slow part, so do it once per position.
      if (s.legal?.tn !== g.tn) s.legal = { tn: g.tn, all: s.c.moves({ verbose: true }) };
      for (const m of s.legal.all) { const l = (moves[m.from] ??= []); if (!l.includes(m.to)) l.push(m.to); }
    }
    return { fen: s.c.fen().split(' ')[0], turn: this.side(g), check: s.c.inCheck(), last: s.last, moves, end: s.end };
  },
};

export const snakes = {
  setup(g) { g.s = { pos: g.zero(), turn: g.ids[0], phase: 'roll', roll: 0, rolls: 0 }; g.timer(20); },
  waiting: (g) => (g.s.phase === 'roll' ? [g.s.turn] : null),
  action(g, pid) {
    const s = g.s;
    if (s.phase !== 'roll' || pid !== s.turn) return;
    s.roll = 1 + rnd(6); s.rolls++; s.note = null;
    s.left = s.pos[pid] + s.roll <= 100 ? s.roll : 0;
    s.phase = 'walk'; g.fx('dice'); g.timer(0.9, false);
  },
  timeout(g) {
    const s = g.s, p = s.turn;
    if (s.phase === 'roll') return this.action(g, p);
    if (s.phase === 'walk') {
      if (s.left > 0) { s.left--; s.pos[p]++; g.fx('step'); return g.timer(0.23, false); }
      const to = LADDERS[s.pos[p]] || SNAKES[s.pos[p]];
      if (to) { s.note = to > s.pos[p] ? 'ladder' : 'snake'; g.fx(to > s.pos[p] ? 'good' : 'bad'); s.pos[p] = to; s.phase = 'slide'; return g.timer(1.1, false); }
    }
    if (s.pos[p] === 100) return g.finish(s.pos, { unit: 'square' });
    if (s.roll !== 6) s.turn = g.next(p);
    s.phase = 'roll'; g.timer(20);
  },
  view: ({ s }) => ({ pos: s.pos, turn: s.turn, phase: s.phase, roll: s.roll, rolls: s.rolls, note: s.note, badges: s.pos }),
};

const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const HOME = 56;
export const ludo = {
  setup(g) {
    const seats = g.ids.length === 2 ? [0, 2] : [0, 1, 2, 3];
    const s = (g.s = { color: {}, tok: {}, turn: g.ids[0], phase: 'roll', roll: 0, rolls: 0, sixes: 0 });
    g.ids.forEach((id, i) => { s.color[id] = seats[i]; s.tok[id] = Array(g.opt.tokens).fill(-1); if (g.opt.tokens === 2) s.tok[id][0] = 0; });
    g.timer(20);
  },
  movable: ({ s }) => s.tok[s.turn].map((p, i) => i).filter((i) => { const p = s.tok[s.turn][i]; return p === -1 ? s.roll === 6 : p + s.roll <= HOME; }),
  waiting: ({ s }) => (s.phase === 'roll' || s.phase === 'pick' ? [s.turn] : null),
  action(g, pid, a) {
    const s = g.s;
    if (pid !== s.turn) return;
    if (s.phase === 'roll' && a.t === 'roll') {
      s.roll = 1 + rnd(6); s.rolls++; s.sixes = s.roll === 6 ? s.sixes + 1 : 0; s.note = '';
      g.fx('dice');
      if (s.sixes === 3) { s.note = 'Three sixes. Turn over.'; s.phase = 'pass'; return g.timer(1.8, false); }
      const m = this.movable(g);
      if (!m.length) { s.phase = 'pass'; return g.timer(1.3, false); }
      if (m.length === 1 || new Set(m.map((i) => s.tok[pid][i])).size === 1) { s.phase = 'auto'; s.mv = m[0]; return g.timer(0.9, false); }
      s.phase = 'pick'; g.timer(20);
    } else if (s.phase === 'pick' && a.t === 'move' && this.movable(g).includes(a.i)) this.go(g, a.i);
  },
  go(g, i) {
    const s = g.s; s.mv = i; s.phase = 'walk';
    s.left = s.tok[s.turn][i] === -1 ? 1 : s.roll;
    g.timer(0.05, false);
  },
  timeout(g) {
    const s = g.s, me = s.turn, tok = s.tok[me];
    if (s.phase === 'roll') return this.action(g, me, { t: 'roll' });
    if (s.phase === 'pick') return this.go(g, pick(this.movable(g)));
    if (s.phase === 'auto') return this.go(g, s.mv);
    let again = s.roll === 6;
    if (s.phase === 'walk') {
      if (s.left > 0) { s.left--; tok[s.mv]++; g.fx('step'); return g.timer(0.2, false); }
      const p = tok[s.mv], abs = (s.color[me] * 13 + p) % 52;
      if (p === HOME) { again = true; g.fx('good'); }
      if (p <= 50 && !SAFE.has(abs)) for (const o of g.ids) if (o !== me) s.tok[o].forEach((q, j) => {
        if (q >= 0 && q <= 50 && (s.color[o] * 13 + q) % 52 === abs) { s.tok[o][j] = -1; again = true; s.note = `${g.name(me)} bumped ${g.name(o)} home!`; g.fx('hit'); }
      });
      if (tok.every((q) => q === HOME)) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.tok[id].reduce((x, q) => x + q + 1, 0)])), { unit: 'steps' });
    }
    if (s.phase === 'pass') again = again && s.sixes < 3;
    if (!again) { s.turn = g.next(me); s.sixes = 0; }
    s.phase = 'roll'; g.timer(20);
  },
  view(g) {
    const s = g.s;
    return { color: s.color, tok: s.tok, turn: s.turn, phase: s.phase, roll: s.roll, rolls: s.rolls, note: s.note, can: s.phase === 'pick' ? this.movable(g) : [],
      badges: Object.fromEntries(g.ids.map((id) => [id, `${s.tok[id].filter((q) => q === HOME).length}/${s.tok[id].length}`])) };
  },
};

export const dots = {
  setup(g) { g.s = { n: g.opt.size, lines: {}, boxes: {}, turn: g.ids[0], score: g.zero(), last: '' }; g.timer(25); },
  waiting: ({ s }) => (s.done ? null : [s.turn]),
  free: ({ s }) => {
    const out = [];
    for (let r = 0; r <= s.n; r++) for (let c = 0; c <= s.n; c++) { if (c < s.n) out.push(`h${r}${c}`); if (r < s.n) out.push(`v${r}${c}`); }
    return out.filter((k) => !s.lines[k]);
  },
  action(g, pid, a) {
    const s = g.s;
    if (s.done || pid !== s.turn || !this.free(g).includes(a.k)) return;
    s.lines[a.k] = pid; s.last = a.k; g.fx('drop');
    let won = 0;
    for (let r = 0; r < s.n; r++) for (let c = 0; c < s.n; c++) {
      const k = `${r}${c}`;
      if (!s.boxes[k] && s.lines[`h${r}${c}`] && s.lines[`h${r + 1}${c}`] && s.lines[`v${r}${c}`] && s.lines[`v${r}${c + 1}`]) { s.boxes[k] = pid; s.score[pid]++; won++; }
    }
    if (won) g.fx('good'); else s.turn = g.next(pid);
    s.done = !this.free(g).length;
    if (s.done) g.timer(1.6, false); else g.timer(25);
  },
  timeout(g) { if (g.s.done) g.finish(g.s.score, { unit: 'boxes' }); else this.action(g, g.s.turn, { k: pick(this.free(g)) }); },
  view: ({ s }) => ({ n: s.n, lines: s.lines, boxes: s.boxes, turn: s.turn, last: s.last, badges: s.score }),
};
