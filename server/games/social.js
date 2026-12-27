import { pick, shuffle } from '../match.js';
import { WYR, LIKELY, BLUFF, PAIRS } from '../content/party.js';
import { ACT } from '../content/words.js';

const clean = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const key = (t) => t.toLowerCase().replace(/^(the|an|a) /, '').replace(/[^\p{L}\p{N}]/gu, '');
const tally = (votes) => { const n = {}; for (const v of Object.values(votes)) n[v] = (n[v] || 0) + 1; return n; };

export const wyr = {
  setup(g) { g.s = { qs: g.draw(WYR, g.opt.n, 'wyr'), i: -1, score: g.zero() }; this.ask(g); },
  join: (g, id) => { g.s.score[id] = 0; },
  ask(g) { const s = g.s; s.i++; s.pick = {}; s.guess = {}; s.gain = {}; s.phase = 'ask'; g.timer(30); },
  waiting: (g) => (g.s.phase === 'ask' ? g.ids.filter((id) => g.s.guess[id] === undefined) : null),
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'ask' || ![0, 1].includes(a.i)) return;
    if (a.t === 'pick' && s.pick[pid] === undefined) s.pick[pid] = a.i;
    else if (a.t === 'guess' && s.pick[pid] !== undefined && s.guess[pid] === undefined) s.guess[pid] = a.i;
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'ask') {
      for (const id of g.ids) {
        if (s.guess[id] === undefined) continue;
        const o = Object.entries(s.pick).filter(([k]) => k !== id).map(([, v]) => v);
        const mine = o.filter((v) => v === s.guess[id]).length;
        if (o.length && mine * 2 >= o.length) { s.gain[id] = 1; s.score[id]++; }
      }
      s.phase = 'reveal'; g.fx('reveal'); return g.timer(8, false);
    }
    if (s.i + 1 >= s.qs.length) return g.finish(s.score, { unit: 'reads', note: 'Best mind reader' });
    this.ask(g);
  },
  view(g, pid) {
    const s = g.s, show = s.phase === 'reveal';
    return { i: s.i, n: s.qs.length, q: s.qs[s.i], phase: s.phase, pick: s.pick[pid] ?? null, guess: s.guess[pid] ?? null, picks: show ? s.pick : null, gain: show ? s.gain : null, badges: s.score };
  },
};

export const likely = {
  setup(g) { g.s = { qs: g.draw(LIKELY, g.opt.n, 'likely'), i: -1, score: g.zero(), crowns: g.zero() }; this.ask(g); },
  join: (g, id) => { g.s.score[id] = 0; g.s.crowns[id] = 0; },
  ask(g) { const s = g.s; s.i++; s.vote = {}; s.phase = 'ask'; g.timer(30); },
  waiting: (g) => (g.s.phase === 'ask' ? g.ids.filter((id) => !g.s.vote[id]) : null),
  action(g, pid, a) { const s = g.s; if (s.phase === 'ask' && !s.vote[pid] && g.has(a.p)) s.vote[pid] = a.p; },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'ask') {
      const n = tally(s.vote), top = Math.max(0, ...Object.values(n));
      s.top = Object.keys(n).filter((k) => n[k] === top);
      s.gain = {};
      for (const p of s.top) s.crowns[p]++;
      for (const [id, v] of Object.entries(s.vote)) if (s.top.includes(v)) { s.gain[id] = 1; s.score[id]++; }
      s.phase = 'reveal'; g.fx('reveal'); return g.timer(8, false);
    }
    if (s.i + 1 >= s.qs.length) {
      const best = g.ids.reduce((a, b) => (s.crowns[b] > s.crowns[a] ? b : a));
      return g.finish(s.score, { unit: 'matches', note: s.crowns[best] ? `${g.name(best)} was named most: ${s.crowns[best]} times` : '' });
    }
    this.ask(g);
  },
  view(g, pid) {
    const s = g.s, show = s.phase === 'reveal';
    return { i: s.i, n: s.qs.length, q: s.qs[s.i], phase: s.phase, mine: s.vote[pid] ?? null, votes: show ? s.vote : null, top: show ? s.top : null, gain: show ? s.gain : null, badges: s.score };
  },
};

export const bluff = {
  setup(g) { g.s = { qs: g.draw(BLUFF, g.opt.n, 'bluff'), i: -1, score: g.zero() }; this.ask(g); },
  join: (g, id) => { g.s.score[id] = 0; },
  ask(g) { const s = g.s; s.i++; s.lie = {}; s.vote = {}; s.gain = {}; s.opts = null; s.phase = 'write'; g.timer(60); },
  waiting: (g) => (g.s.phase === 'write' ? g.ids.filter((id) => !g.s.lie[id]) : g.s.phase === 'vote' ? g.ids.filter((id) => g.s.vote[id] === undefined) : null),
  action(g, pid, a) {
    const s = g.s, q = s.qs[s.i];
    if (s.phase === 'write' && !s.lie[pid]) {
      const t = clean(a.text, 50);
      if (!key(t)) return;
      if ([q.a, ...(q.alt || [])].some((x) => key(x) === key(t))) return g.fx('toast', { x: 'That\u2019s the real answer! Write a lie instead.' }, pid);
      s.lie[pid] = t;
    } else if (s.phase === 'vote' && s.vote[pid] === undefined && s.opts[a.i] && !s.opts[a.i].by.includes(pid)) s.vote[pid] = a.i;
  },
  timeout(g) {
    const s = g.s, q = s.qs[s.i];
    if (s.phase === 'write') {
      const opts = [{ x: q.a, by: [], real: true }];
      for (const [id, x] of Object.entries(s.lie)) { const same = opts.find((o) => key(o.x) === key(x)); if (same) same.by.push(id); else opts.push({ x, by: [id] }); }
      for (const x of shuffle(q.d)) if (opts.length < 4 && !opts.some((o) => key(o.x) === key(x))) opts.push({ x, by: [], house: true });
      s.opts = shuffle(opts); s.phase = 'vote'; return g.timer(40);
    }
    if (s.phase === 'vote') {
      const add = (id, n) => { s.gain[id] = (s.gain[id] || 0) + n; s.score[id] += n; };
      for (const [id, i] of Object.entries(s.vote)) { const o = s.opts[i]; if (o.real) add(id, 2); else o.by.forEach((b) => add(b, 1)); }
      s.phase = 'reveal'; g.fx('reveal'); return g.timer(11, false);
    }
    if (s.i + 1 >= s.qs.length) return g.finish(s.score);
    this.ask(g);
  },
  view(g, pid) {
    const s = g.s, show = s.phase === 'reveal';
    return { i: s.i, n: s.qs.length, q: s.qs[s.i].q, phase: s.phase, lie: s.lie[pid] || '', mine: s.vote[pid] ?? null, badges: s.score, gain: show ? s.gain : null, votes: show ? s.vote : null,
      opts: s.opts?.map((o) => (show ? o : { x: o.x, own: o.by.includes(pid) })) ?? null };
  },
};

export const undercover = {
  setup(g) {
    const n = g.ids.length, pair = shuffle(g.draw(PAIRS, 1, 'pairs')[0]);
    const spies = shuffle(g.ids).slice(0, n >= 13 ? 3 : n >= 7 ? 2 : 1);
    g.s = { spies, words: pair, alive: [...g.ids], out: [], log: [], round: 0 };
    this.clue(g);
  },
  clue(g) { const s = g.s; s.round++; s.clues = {}; s.vote = {}; s.phase = 'clue'; s.order = shuffle(s.alive); g.timer(75); },
  waiting({ s }) {
    if (s.phase === 'clue') return s.alive.filter((id) => !s.clues[id]);
    if (s.phase === 'vote') return s.alive.filter((id) => !s.vote[id]);
    return null;
  },
  word: ({ s }, id) => s.words[s.spies.includes(id) ? 1 : 0],
  action(g, pid, a) {
    const s = g.s;
    if (!s.alive.includes(pid)) return;
    if (s.phase === 'clue' && !s.clues[pid]) {
      const t = clean(a.text, 30);
      if (!key(t)) return;
      if (key(t).includes(key(this.word(g, pid)))) return g.fx('toast', { x: 'You can\u2019t use your own word.' }, pid);
      s.clues[pid] = t;
    } else if (s.phase === 'vote' && !s.vote[pid] && s.alive.includes(a.p) && a.p !== pid) s.vote[pid] = a.p;
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'clue') { s.log.push(s.clues); s.phase = 'vote'; g.fx('reveal'); return g.timer(100); }
    if (s.phase === 'vote') {
      const n = tally(s.vote), top = Math.max(0, ...Object.values(n)), who = Object.keys(n).filter((k) => n[k] === top);
      s.gone = who.length === 1 ? who[0] : null;
      if (s.gone) { s.alive = s.alive.filter((id) => id !== s.gone); s.out.push(s.gone); g.fx(s.spies.includes(s.gone) ? 'good' : 'bad'); }
      s.phase = 'reveal'; return g.timer(7, false);
    }
    const bad = s.alive.filter((id) => s.spies.includes(id)).length, good = s.alive.length - bad;
    const end = (spyWin, note) => { const winners = g.ids.filter((id) => s.spies.includes(id) === spyWin); g.finish(Object.fromEntries(g.ids.map((id) => [id, winners.includes(id) ? 1 : 0])), { winners, unit: 'win', note: `${note} The words were ${s.words[0]} and ${s.words[1]}.` }); };
    if (!bad) return end(false, 'The odd one out was caught.');
    if (bad >= good || s.round >= 6) return end(true, `${s.spies.map((id) => g.name(id)).join(' and ')} fooled everyone.`);
    this.clue(g);
  },
  view(g, pid) {
    const s = g.s;
    return { phase: s.phase, round: s.round, word: pid ? this.word(g, pid) : null, spyCount: s.spies.length, alive: s.alive, order: s.order, mine: s.clues[pid] || '', clues: s.phase === 'clue' ? null : s.clues, vote: s.vote[pid] ?? null, votes: s.phase === 'reveal' ? s.vote : null, gone: s.phase === 'reveal' ? s.gone : undefined, goneSpy: s.phase === 'reveal' && s.gone ? s.spies.includes(s.gone) : null,
      badges: Object.fromEntries(s.out.map((id) => [id, 'out'])) };
  },
};

export const werewolf = {
  setup(g) {
    const n = g.ids.length, wolves = Math.max(1, Math.floor(n / 4)), ids = shuffle(g.ids), role = {};
    ids.forEach((id, i) => { role[id] = i < wolves ? 'wolf' : i === wolves ? 'seer' : i === wolves + 1 && n >= 6 ? 'doctor' : 'villager'; });
    g.s = { role, alive: [...g.ids], day: 0, seen: {}, phase: 'roles', ready: [], out: [] };
    g.timer(25);
  },
  waiting({ s }) {
    if (s.phase === 'roles') return s.alive.filter((id) => !s.ready.includes(id));
    if (s.phase === 'night') return s.alive.filter((id) => !s.act[id]);
    if (s.phase === 'day') return s.alive.filter((id) => !s.vote[id]);
    return null;
  },
  wolves: ({ s }) => s.alive.filter((id) => s.role[id] === 'wolf'),
  action(g, pid, a) {
    const s = g.s;
    if (!s.alive.includes(pid)) return;
    if (s.phase === 'roles') { if (!s.ready.includes(pid)) s.ready.push(pid); return; }
    if (!s.alive.includes(a.p) && !(s.phase === 'day' && a.p === 'skip')) return;
    if (s.phase === 'night' && !s.act[pid]) {
      const r = s.role[pid];
      if (r === 'wolf' && s.role[a.p] === 'wolf') return;
      if (r !== 'doctor' && a.p === pid) return;
      if (r === 'doctor' && a.p === s.lastSave) return;
      s.act[pid] = a.p;
      if (r === 'seer') s.seen[a.p] = s.role[a.p] === 'wolf';
    } else if (s.phase === 'day' && !s.vote[pid] && a.p !== pid) s.vote[pid] = a.p;
  },
  night(g) { const s = g.s; s.day++; s.act = {}; s.phase = 'night'; g.fx('night'); g.timer(40); },
  over(g) {
    const s = g.s, w = this.wolves(g).length;
    if (w && w < s.alive.length - w) return false;
    const winners = g.ids.filter((id) => (s.role[id] === 'wolf') === w > 0);
    g.finish(Object.fromEntries(g.ids.map((id) => [id, winners.includes(id) ? 1 : 0])), { winners, unit: 'win', note: w ? `The wolves win: ${g.ids.filter((id) => s.role[id] === 'wolf').map((id) => g.name(id)).join(', ')}` : 'The village is safe. Every wolf is gone.' });
    return true;
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'roles') return this.night(g);
    if (s.phase === 'night') {
      let bites = this.wolves(g).map((id) => s.act[id]).filter(Boolean);
      // If every wolf dozed off, someone still gets bitten, or the game could go on forever.
      if (!bites.length) bites = [pick(s.alive.filter((id) => s.role[id] !== 'wolf'))];
      const n = tally(bites), top = Math.max(0, ...Object.values(n)), hit = bites.length ? pick(Object.keys(n).filter((k) => n[k] === top)) : null;
      const doc = s.alive.find((id) => s.role[id] === 'doctor'); s.lastSave = doc ? s.act[doc] : null;
      s.saved = !!hit && hit === s.lastSave;
      s.gone = hit && !s.saved ? hit : null;
      if (s.gone) { s.alive = s.alive.filter((id) => id !== hit); s.out.push(hit); }
      s.phase = 'dawn'; g.fx(s.gone ? 'bad' : 'good'); return g.timer(7, false);
    }
    if (s.phase === 'dawn') { if (this.over(g)) return; s.vote = {}; s.phase = 'day'; return g.timer(g.opt.talk); }
    if (s.phase === 'day') {
      const n = tally(s.vote), top = Math.max(0, ...Object.values(n)), who = Object.keys(n).filter((k) => n[k] === top);
      s.gone = who.length === 1 && who[0] !== 'skip' ? who[0] : null;
      if (s.gone) { s.alive = s.alive.filter((id) => id !== s.gone); s.out.push(s.gone); }
      s.phase = 'dusk'; g.fx('reveal'); return g.timer(8, false);
    }
    if (!this.over(g)) this.night(g);
  },
  view(g, pid) {
    const s = g.s, role = s.role[pid], known = {};
    if (role === 'wolf') for (const id of g.ids) if (s.role[id] === 'wolf') known[id] = 'wolf';
    if (role === 'seer') for (const id in s.seen) known[id] = s.seen[id] ? 'wolf' : 'safe';
    for (const id of s.out) known[id] = s.role[id];
    return { phase: s.phase, day: s.day, role, alive: s.alive, known, ready: s.ready.includes(pid), act: s.act?.[pid] ?? null, saved: s.saved, lastSave: role === 'doctor' ? s.lastSave : null,
      packVotes: role === 'wolf' && s.phase === 'night' ? Object.fromEntries(this.wolves(g).filter((id) => s.act[id]).map((id) => [id, s.act[id]])) : null,
      gone: s.phase === 'dawn' || s.phase === 'dusk' ? s.gone : undefined, vote: s.vote?.[pid] ?? null, votes: s.phase === 'day' || s.phase === 'dusk' ? s.vote : null, badges: Object.fromEntries(s.out.map((id) => [id, 'out'])) };
  },
};

// ---------- Whole room ----------
const BUMP = { 0: [1, 15], 1: [16, 30], 2: [31, 45], 3: [46, 60], 4: [61, 75] };
const LINES = [...Array(5)].flatMap((_, i) => [[0, 1, 2, 3, 4].map((c) => i * 5 + c), [0, 1, 2, 3, 4].map((r) => r * 5 + i)]).concat([[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]]);
export const bingo = {
  setup(g) { g.s = { bag: shuffle(Array.from({ length: 75 }, (_, i) => i + 1)), called: [], card: {}, mark: {}, wait: {}, msg: '' }; g.ids.forEach((id) => this.join(g, id)); g.timer(4, false); },
  join(g, id) {
    const cols = Object.values(BUMP).map(([lo]) => shuffle(Array.from({ length: 15 }, (_, i) => lo + i)).slice(0, 5));
    g.s.card[id] = Array.from({ length: 25 }, (_, i) => (i === 12 ? 0 : cols[i % 5][Math.floor(i / 5)])); g.s.mark[id] = [12]; g.s.wait[id] = 0;
  },
  waiting: () => null,
  lines: ({ s }, id) => LINES.filter((l) => l.every((i) => s.mark[id].includes(i))).length,
  won(g, id) { const n = this.lines(g, id); return g.opt.goal === 'full' ? g.s.mark[id].length === 25 : n >= (g.opt.goal === 'two' ? 2 : 1); },
  action(g, pid, a) {
    const s = g.s;
    if (s.winner) return;
    if (a.t === 'mark' && Number.isInteger(a.i) && a.i >= 0 && a.i < 25 && a.i !== 12) {
      if (s.mark[pid].includes(a.i)) s.mark[pid] = s.mark[pid].filter((i) => i !== a.i);
      else if (s.called.includes(s.card[pid][a.i])) s.mark[pid].push(a.i);
      else g.fx('toast', { x: 'That number hasn\u2019t been called yet.' }, pid);
    } else if (a.t === 'bingo' && s.called.length >= s.wait[pid]) {
      if (this.won(g, pid)) { s.winner = pid; g.fx('good'); g.timer(3, false); }
      else { s.wait[pid] = s.called.length + 3; s.msg = `False alarm from ${g.name(pid)}!`; g.fx('bad'); }
    }
  },
  timeout(g) {
    const s = g.s;
    if (s.winner || !s.bag.length) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.mark[id].length - 1])), { winners: s.winner ? [s.winner] : [], unit: 'daubed', note: s.winner ? `Bingo after ${s.called.length} calls` : 'Every number was called.' });
    s.called.push(s.bag.pop()); s.msg = ''; g.fx('call'); g.timer(g.opt.pace, false);
  },
  view(g, pid) {
    const s = g.s;
    return { card: s.card[pid] || null, mark: s.mark[pid] || [], called: s.called, goal: g.opt.goal, can: pid ? this.won(g, pid) : false, locked: pid ? Math.max(0, s.wait[pid] - s.called.length) : 0, winner: s.winner, msg: s.msg,
      badges: Object.fromEntries(g.ids.map((id) => [id, this.lines(g, id)])) };
  },
};

export const tug = {
  setup(g) { g.s = { wins: [0, 0], round: 0, taps: g.zero() }; this.ready(g); },
  ready(g) { const s = g.s; s.round++; s.pos = 0; s.phase = 'ready'; s.cap = {}; g.timer(4, 4); },
  waiting: () => null,
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'pull' || !Number.isInteger(a.n) || a.n < 1) return;
    // Nobody taps faster than about 16 a second, so ignore anything beyond that.
    const allowed = Math.floor(((Date.now() - s.t0) / 1000) * 16) + 4 - (s.cap[pid] || 0);
    const n = Math.min(a.n, allowed);
    if (n < 1) return;
    s.cap[pid] = (s.cap[pid] || 0) + n; s.taps[pid] += n;
    const t = g.team[pid], size = g.ids.filter((id) => g.team[id] === t && g.online(id)).length || 1;
    s.pos += (t ? 1 : -1) * (n / size) * 3.2;
    if (Math.abs(s.pos) >= 100) this.wrap(g);
  },
  wrap(g) { const s = g.s; s.won = s.pos === 0 ? null : s.pos > 0 ? 1 : 0; if (s.won !== null) s.wins[s.won]++; s.phase = 'won'; g.fx('good'); g.timer(3.5, false); },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'ready') { s.phase = 'pull'; s.t0 = Date.now(); g.fx('go'); return g.timer(20); }
    if (s.phase === 'pull') return this.wrap(g);
    if (Math.max(...s.wins) === 2 || s.round >= 5) {
      const w = s.wins[0] === s.wins[1] ? null : s.wins[1] > s.wins[0] ? 1 : 0;
      const best = g.ids.reduce((a, b) => (s.taps[b] > s.taps[a] ? b : a));
      return g.finish(s.taps, { winners: g.ids.filter((id) => g.team[id] === w), unit: 'taps', note: s.taps[best] ? `Strongest arms: ${g.name(best)}` : '' });
    }
    this.ready(g);
  },
  view: ({ s }) => ({ phase: s.phase, round: s.round, pos: Math.max(-100, Math.min(100, s.pos)), wins: s.wins, won: s.won, badges: s.taps }),
};
export const charades = {
  setup(g) { g.s = { turn: 0, count: [0, 0], pts: [0, 0], phase: 'ready', done: [] }; this.up(g); },
  up(g) { const s = g.s; s.team = s.turn % 2; s.who = g.member(s.team, s.count[s.team]++); s.phase = 'ready'; s.done = []; s.word = null; g.timer(45); },
  waiting: ({ s }) => (s.phase === 'ready' ? [s.who] : null),
  action(g, pid, a) {
    const s = g.s;
    if (pid !== s.who) return;
    if (s.phase === 'ready' && a.t === 'go') { s.phase = 'act'; s.word = g.draw(ACT, 1, 'act')[0]; g.fx('go'); g.timer(g.opt.secs); }
    else if (s.phase === 'act' && (a.t === 'got' || a.t === 'skip')) {
      s.done.push({ w: s.word, ok: a.t === 'got' });
      if (a.t === 'got') { s.pts[s.team]++; g.fx('good'); } else g.fx('flip');
      s.word = g.draw(ACT, 1, 'act')[0];
    }
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'act') { s.phase = 'recap'; g.fx('reveal'); return g.timer(6, false); }
    s.turn++;
    if (s.turn >= g.opt.turns * 2) return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.pts[g.team[id]]])), { winners: s.pts[0] === s.pts[1] ? [] : undefined, unit: 'words', note: s.pts[0] === s.pts[1] ? 'Dead even.' : '' });
    this.up(g);
  },
  view(g, pid) {
    const s = g.s, see = pid && (pid === s.who || g.team[pid] !== s.team);
    return { phase: s.phase, team: s.team, who: s.who, pts: s.pts, turn: s.turn, n: g.opt.turns * 2, word: see ? s.word : null, done: s.done };
  },
};
