import { shuffle } from '../match.js';
import TRIVIA from '../content/trivia.js';
import RIDDLES from '../content/emoji.js';
import { DRAW } from '../content/words.js';

const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '').replace(/^(the|an|a)(?=.{3})/, '');
function near(a, b) { // edit distance of at most 1 (2 for long answers)
  const max = b.length > 9 ? 2 : b.length > 4 ? 1 : 0;
  if (Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nx = [i];
    for (let j = 1; j <= b.length; j++) nx[j] = Math.min(row[j] + 1, nx[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = nx;
  }
  return row[b.length] <= max;
}
// Blank out a phrase, showing `n` letters.
const mask = (word, shown) => [...word].map((ch, i) => (/[a-z0-9]/i.test(ch) && !shown.includes(i) ? '_' : ch)).join('');
const spots = (word) => shuffle([...word].map((c, i) => i).filter((i) => /[a-z0-9]/i.test(word[i])));

const SECS = 15;
export const trivia = {
  setup(g) {
    const bank = g.opt.topic === 'mix' ? TRIVIA : TRIVIA.filter((q) => q.c === g.opt.topic);
    g.s = { qs: g.draw(bank, g.opt.n, 'trivia:' + g.opt.topic), i: -1, score: g.zero(), streak: g.zero(), ans: {}, gain: {} };
    this.ask(g);
  },
  join: (g, id) => { g.s.score[id] = 0; g.s.streak[id] = 0; },
  ask(g) { const s = g.s; s.i++; s.ans = {}; s.gain = {}; s.phase = 'ask'; s.opts = shuffle(s.qs[s.i].a); g.timer(SECS); },
  waiting: (g) => (g.s.phase === 'ask' ? g.ids.filter((id) => !g.s.ans[id]) : null),
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'ask' || s.ans[pid] || !Number.isInteger(a.i) || !s.opts[a.i]) return;
    s.ans[pid] = { i: a.i, left: Math.max(0, g.deadline - Date.now()) / (SECS * 1000) };
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'ask') {
      const right = s.opts.indexOf(s.qs[s.i].a[0]);
      for (const id of g.ids) {
        const x = s.ans[id];
        if (x?.i === right) { s.streak[id]++; s.gain[id] = Math.round((50 + 50 * x.left) / 5) * 5 + Math.min(s.streak[id] - 1, 4) * 10; s.score[id] += s.gain[id]; }
        else s.streak[id] = 0;
      }
      s.phase = 'reveal'; g.fx('reveal'); return g.timer(5, false);
    }
    if (s.i + 1 >= s.qs.length) return g.finish(s.score);
    this.ask(g);
  },
  view(g, pid) {
    const s = g.s, q = s.qs[s.i], show = s.phase === 'reveal';
    return { i: s.i, n: s.qs.length, q: q.q, c: q.c, opts: s.opts, phase: s.phase, mine: s.ans[pid]?.i ?? null, streak: s.streak[pid] || 0, badges: s.score,
      right: show ? s.opts.indexOf(q.a[0]) : null, gain: show ? s.gain : null, picks: show ? Object.fromEntries(Object.entries(s.ans).map(([k, x]) => [k, x.i])) : null };
  },
};

export const emoji = {
  setup(g) { g.s = { qs: g.draw(RIDDLES, g.opt.n, 'emoji'), i: -1, score: g.zero() }; this.ask(g); },
  join: (g, id) => { g.s.score[id] = 0; },
  ask(g) { const s = g.s; s.i++; s.done = []; s.gain = {}; s.tries = {}; s.shown = []; s.seg = 0; s.phase = 'ask'; g.timer(20, 45); },
  waiting: (g) => (g.s.phase === 'ask' ? g.ids.filter((id) => !g.s.done.includes(id)) : null),
  action(g, pid, a) {
    const s = g.s;
    if (s.phase !== 'ask' || s.done.includes(pid)) return;
    const t = norm(a.text).slice(0, 60);
    if (!t) return;
    if (s.qs[s.i].a.some((x) => near(t, norm(x)))) {
      s.gain[pid] = Math.max(40, 100 - 15 * s.done.length - 15 * s.seg); s.done.push(pid); s.score[pid] += s.gain[pid]; g.fx('good', {}, pid);
    } else { s.tries[pid] = String(a.text).slice(0, 60); g.fx('bad', {}, pid); }
  },
  timeout(g) {
    const s = g.s, word = s.qs[s.i].a[0];
    if (s.phase === 'ask') {
      if (s.seg < 2 && this.waiting(g).some((id) => g.online(id))) {
        s.seg++; s.shown = spots(word).slice(0, Math.max(1, Math.floor(word.length * 0.18 * s.seg)));
        return g.timer(s.seg === 1 ? 13 : 12, null);
      }
      s.phase = 'reveal'; g.fx('reveal'); return g.timer(4.5, false);
    }
    if (s.i + 1 >= s.qs.length) return g.finish(s.score);
    this.ask(g);
  },
  view(g, pid) {
    const s = g.s, q = s.qs[s.i], show = s.phase === 'reveal' || s.done.includes(pid);
    return { i: s.i, n: s.qs.length, e: q.e, k: q.k, phase: s.phase, answer: show ? q.a[0] : null, mask: mask(q.a[0], s.shown), done: s.done, gain: s.gain, tried: s.tries[pid] || '', badges: s.score };
  },
};

export const sketch = {
  setup(g) { g.s = { turn: -1, order: Array.from({ length: g.opt.turns }, () => shuffle(g.ids)).flat(), score: g.zero() }; this.nextTurn(g); },
  join: (g, id) => { g.s.score[id] = 0; g.s.order.push(id); },
  nextTurn(g) {
    const s = g.s;
    do s.turn++; while (s.turn < s.order.length && !g.online(s.order[s.turn]));
    if (s.turn >= s.order.length) return g.finish(s.score);
    s.who = s.order[s.turn]; s.word = ''; s.ink = []; s.got = []; s.gain = {}; s.chat = []; s.shown = []; s.seg = 0;
    s.words = g.draw(DRAW, 3, 'draw'); s.phase = 'choose'; g.fx('inkclear'); g.timer(15);
  },
  begin(g, i) { const s = g.s; s.word = s.words[i]; s.phase = 'draw'; g.timer(g.opt.secs * 0.45, g.opt.secs); g.fx('turn'); },
  waiting(g) {
    const s = g.s;
    if (s.phase === 'choose') return [s.who];
    if (s.phase !== 'draw') return null;
    return g.online(s.who) ? g.ids.filter((id) => id !== s.who && !s.got.includes(id)) : [s.who];
  },
  action(g, pid, a) {
    const s = g.s;
    if (a.t === 'sync') return g.fx('inkall', { ink: s.ink || [] }, pid);
    if (pid === s.who) {
      if (s.phase === 'choose' && a.t === 'word' && s.words[a.i]) return this.begin(g, a.i);
      if (s.phase !== 'draw') return;
      if (a.t === 'undo') { let n = s.ink.at(-1)?.id; s.ink = s.ink.filter((k) => k.id !== n); return g.fx('inkall', { ink: s.ink }); }
      if (a.t === 'wipe') { s.ink = []; return g.fx('inkall', { ink: [] }); }
      if (a.t === 'ink' && Array.isArray(a.p) && a.p.length <= 200 && s.ink.length < 4000) {
        const k = { id: Number(a.id) || 0, c: /^#[0-9a-f]{6}$/.test(a.c) ? a.c : '#221a33', w: Math.min(60, Math.max(2, Number(a.w) || 6)), p: a.p.map((x) => Math.min(1000, Math.max(0, Math.round(Number(x)) || 0))) };
        s.ink.push(k); g.fx('ink', { k, by: pid });
      }
      return;
    }
    if (s.phase !== 'draw' || a.t !== 'guess' || s.got.includes(pid)) return;
    const raw = String(a.text ?? '').trim().slice(0, 40), t = norm(raw), w = norm(s.word);
    if (!t) return;
    if (t === w) {
      s.gain[pid] = Math.max(40, 100 - 15 * s.got.length); s.got.push(pid); s.score[pid] += s.gain[pid];
      s.gain[s.who] = (s.gain[s.who] || 0) + Math.round(60 / Math.max(1, g.ids.length - 1)) + 10;
      s.chat.push({ p: pid, ok: true }); g.fx('good');
    } else {
      s.chat.push({ p: pid, x: raw });
      if (near(t, w)) g.fx('toast', { x: `\u201c${raw}\u201d is very close!` }, pid);
    }
    s.chat = s.chat.slice(-30);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'choose') return g.online(s.who) ? this.begin(g, 0) : this.nextTurn(g);
    if (s.phase === 'draw') {
      if (s.seg < 2 && g.online(s.who) && this.waiting(g).some((id) => g.online(id))) {
        s.seg++; s.shown.push(...spots(s.word).filter((i) => !s.shown.includes(i)).slice(0, s.word.length > 6 ? 2 : 1));
        return g.timer(g.opt.secs * (s.seg === 1 ? 0.3 : 0.25), null);
      }
      s.score[s.who] += s.gain[s.who] || 0; s.phase = 'reveal'; g.fx('reveal'); return g.timer(5, false);
    }
    this.nextTurn(g);
  },
  view(g, pid) {
    const s = g.s, know = pid === s.who || s.phase === 'reveal' || s.got.includes(pid);
    return { turn: s.turn, n: s.order.length, who: s.who, phase: s.phase, words: pid === s.who && s.phase === 'choose' ? s.words : null, word: know ? s.word : null, mask: mask(s.word, s.shown), got: s.got, gain: s.phase === 'reveal' ? s.gain : null, chat: s.chat, badges: s.score };
  },
};
