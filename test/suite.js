// Plays every game many times using only the buttons and forms the real screens offer,
// so a mismatch between the server rules and the phone screens fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, pick, rnd } from '../server/match.js';
import { DEFS } from '../server/games/index.js';
import { GAMES, defaults } from '../public/shared/catalog.js';
import { UI, ctx } from '../public/js/games/index.js';
import { avatar } from '../public/js/kit.js';

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const sound = (id, html) => { const at = html.search(/undefined|NaN|\[object/); if (at >= 0) assert.fail(`${id}: broken text in ${html.slice(Math.max(0, at - 80), at + 30)}`); };
const people = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: i ? 'P' + i : '<b>"x"', avatar: '00000' }));
const JUNK = [{}, { t: 'play', id: 'x' }, { t: '__proto__' }, { i: -1 }, { i: 1e9 }, { c: '3' }, { p: '__proto__' }, { p: 'constructor' }, { to: 'constructor', r: 'A' }, { t: 'bid', n: NaN, f: 9 }, { t: 'ink', p: [null, 'x'] }, { t: 'word', i: '__proto__' }, { k: null }, { t: 'guess', text: { a: 1 } }, { t: 'take', c: ['__proto__', 'w'] }, { t: 'toss', c: '__proto__' }, { t: 'offer', give: { w: -3 }, want: { b: 1e9 } }, { t: 'offer', give: null, want: 'x' }, { t: 'bank', r: '__proto__', r2: 'w' }, { t: 'play', c: 'mono', r: 'constructor' }, { t: 'raise', n: -50 }, { t: 'raise', n: 0.5 }, { t: 'roll', keep: [9, 'x'] }, { t: 'box', b: 'toString' }, { t: 'give', c: [1, 2, 3] }, { t: 'meld', c: ['As', 'As', 'As'] }, { t: 'lay', i: 3, c: '__proto__' }, { t: 'accuse', w: 1, h: 1, r: 1 }, { f: '__proto__', to: 1 }, { n: 1e9 }];

function play(def, n, opt, { act = true, drop = false } = {}) {
  const off = new Set(), ui = {};
  let over = null, tn = {};
  const m = new Match(def, people(n), opt, { manual: true, online: (id) => !off.has(id), end: (o) => { over = o; } });
  m.start();
  for (let i = 0; i < 6000 && !over; i++) {
    if (drop && Math.random() < 0.03) { const id = pick(m.ids); off.has(id) ? off.delete(id) : off.add(id); m.settle(); if (over) break; }
    if (drop && def.dropIn && m.players.length < def.max && Math.random() < 0.02) m.addPlayer({ id: 'late' + i, name: 'Late', avatar: '00000' });
    const id = pick(m.ids), view = m.viewFor(id);
    if (tn[id] !== view.tn) { ui[id] = {}; tn[id] = view.tn; }
    const html = String(UI[def.id].render(ctx({ me: id, ...view, ui: ui[id] }, avatar)));
    sound(def.id, html);
    assert.ok(!html.includes('<b>"x"'), `${def.id}: unescaped name`);
    if (Math.random() < 0.1) m.act(id, pick(JUNK));
    if (act && !over) {
      const moves = [...html.matchAll(/data-a="([^"]*)"/g)].map((x) => JSON.parse(unesc(x[1])));
      const sets = [...html.matchAll(/data-u="([^"]*)"/g)].map((x) => JSON.parse(unesc(x[1])));
      const form = html.match(/data-f="([^"]*)"/)?.[1];
      if (sets.length && Math.random() < 0.5) Object.assign(ui[id], pick(sets));
      else if (moves.length) m.act(id, pick(moves));
      else if (form) m.act(id, { t: form, text: pick(['whale', 'x' + rnd(99), 'a cat', 'zebra 2']) });
      else if (def.id === 'tug') m.act(id, { t: 'tap', n: 3 });
    }
    if (!over && (!act || Math.random() < 0.35)) m.fire();
  }
  assert.ok(over, `${def.id} with ${n} players never finished`);
  assert.equal(over.rows.length, m.players.length);
  assert.ok(over.rows.every((r) => r.place >= 1 && Number.isFinite(r.score)));
  for (const id of [m.ids[0], null]) { const w = m.viewFor(id); String(UI[def.id].render(ctx({ me: id, ...w }, avatar))); }
}

export const suite = (cat) => { for (const g of GAMES.filter((x) => x.cat === cat)) {
  const times = g.id === 'chess' ? 2 : 6; // random chess runs to hundreds of moves
  test(`${g.id}: smallest, middle and largest groups finish`, () => {
    for (const n of new Set([g.min, Math.ceil((g.min + g.max) / 3), g.max])) for (let k = 0; k < times; k++) play(DEFS[g.id], n, defaults(g));
  });
  test(`${g.id}: finishes when nobody touches their phone`, () => play(DEFS[g.id], g.min, defaults(g), { act: false }));
  test(`${g.id}: survives people leaving and dropping in`, () => { for (let k = 0; k < times; k++) play(DEFS[g.id], Math.min(g.max, g.min + 2), defaults(g), { drop: true }); });
  test(`${g.id}: every option works`, () => { for (const o of g.opts || []) for (const [val] of o.choices) play(DEFS[g.id], g.min, { ...defaults(g), [o.id]: val }); });
  test(`${g.id}: every how-to-play step draws`, () => {
    assert.ok(UI[g.id].demo.length >= 2);
    const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, avatar: '00000' }));
    for (const s of UI[g.id].demo) for (const [v, ui] of [[s.v, s.ui0], [s.then || s.v, { ...s.ui0, ...s.ui }]]) {
      const html = String(UI[g.id].render(ctx({ me: 'a', players, team: { a: 0, b: 1, c: 0, d: 1 }, waiting: s.w || [], v, ui, demo: true }, avatar)));
      sound(g.id, html);
    }
  });
} };
