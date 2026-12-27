// The rules people argue about, checked one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, pick } from '../server/match.js';
import { DEFS } from '../server/games/index.js';
import { defaults, byId } from '../public/shared/catalog.js';
import { best, tally21, meldOf } from '../server/games/table.js';
import { boxScore } from '../server/games/classics.js';
import { HEX, VERT, EDGE, HARBORS } from '../public/shared/island.js';
import { ROUTES, CITIES, TOWN } from '../public/shared/worlds.js';

const start = (id, n = 2) => { const out = {}, m = new Match(DEFS[id], Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), defaults(byId[id]), { manual: true, online: () => true, end: (o) => { out.over = o; } }); m.start(); return Object.assign(out, { m, s: m.s }); };

test('poker: hands rank in the right order and kickers count', () => {
  const h = (x) => best(x.split(' ')), beats = (a, b) => { const x = h(a), y = h(b); for (let i = 0; i < 6; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const order = ['9h 10h Jh Qh Kh 2c 3d', '4c 4d 4h 4s Kd 2c 3h', '4c 4d 4h Ks Kd 2c 3h', '2h 5h 9h Jh Kh 3c 4d', 'Ac 2d 3h 4s 5c 9d Kh', '4c 4d 4h Ks Qd 2c 9h', '4c 4d Kh Ks Qd 2c 9h', '4c 4d Kh As Qd 2c 9h', '4c 7d Kh As Qd 2c 9h'];
  for (let i = 1; i < order.length; i++) assert.ok(beats(order[i - 1], order[i]), order[i]);
  assert.ok(beats('Ac Ad Kh 9s 4d', 'As Ah Qh 9c 4c')); assert.ok(!beats('Ac Ad Kh 9s 4d', 'As Ah Kd 9c 4c'));
});
test('poker: no chips appear or vanish, side pots included', () => {
  for (let k = 0; k < 40; k++) { const t = start('holdem', 5); for (let i = 0; i < 600 && !t.over; i++) { const s = t.s; if (s.phase === 'bet') { const id = s.turn, r = Math.random(); t.m.act(id, r < 0.25 ? { t: 'fold' } : r < 0.6 ? { t: 'call' } : { t: 'raise', n: pick([s.raise, s.chips[id] - (Math.max(...Object.values(s.bet)) - s.bet[id])]) }); if (s.phase === 'bet' && s.turn === id && r >= 0.6) t.m.act(id, { t: 'call' }); } else t.m.fire(); if (!t.over) assert.equal(Object.values(s.chips).reduce((a, b) => a + b, 0) + (s.pots ? 0 : Object.values(s.put).reduce((a, b) => a + b, 0)), 5000); } }
});
test('secrets stay secret', () => {
  const p = start('holdem', 3), v = JSON.stringify(p.m.viewFor('p1')); for (const c of p.s.hand.p0) assert.ok(!v.includes(`"${c}"`));
  const r = start('ruby', 3), w = r.m.viewFor('p0').v; assert.equal(w.truth, null); assert.deepEqual(w.hand, r.s.hand.p0); assert.ok(!('truthful' in w));
  const s = start('spywords', 4), boss = s.m.viewFor(s.s.phase && DEFS.spywords.boss(s.m, 0)).v, other = s.m.ids.find((id) => !s.m.viewFor(id).v.boss);
  assert.ok(boss.key.every((k) => k !== null)); assert.ok(s.m.viewFor(other).v.key.every((k) => k === null)); assert.ok(s.m.viewFor(null).v.key.every((k) => k === null));
  const b = start('battle', 2); assert.deepEqual(b.m.viewFor('p0').v.foe.ships, []); assert.deepEqual(b.m.viewFor(null).v.own.ships, []);
  const f = start('fuse', 3); assert.ok(!('nextCard' in f.m.viewFor('p0').v)); assert.equal(typeof f.m.viewFor('p0').v.deck, 'number');
});
test('twenty-one: aces bend', () => { assert.equal(tally21(['Ah', 'Kd']), 21); assert.equal(tally21(['Ah', 'Ad', '9c']), 21); assert.equal(tally21(['Ah', 'Kd', '5c']), 16); assert.equal(tally21(['Kh', 'Qd', '2c']), 22); });
test('rummy: sets and runs', () => { assert.ok(meldOf(['5c', '5h', '5s'])); assert.ok(meldOf(['9d', '7d', '8d'])); assert.ok(meldOf(['Ac', '2c', '3c'])); assert.ok(meldOf(['Qc', 'Kc', 'Ac'])); assert.ok(!meldOf(['Kc', 'Ac', '2c'])); assert.ok(!meldOf(['5c', '6c', '7h'])); assert.ok(!meldOf(['5c', '5c', '5h'])); assert.ok(!meldOf(['5c', '6c'])); });
test('dice dash: boxes score as expected', () => { assert.equal(boxScore('house', [2, 2, 3, 3, 3]), 25); assert.equal(boxScore('house', [2, 2, 3, 3, 4]), 0); assert.equal(boxScore('small', [3, 4, 5, 6, 6]), 30); assert.equal(boxScore('large', [2, 3, 4, 5, 6]), 40); assert.equal(boxScore('five', [4, 4, 4, 4, 4]), 50); assert.equal(boxScore('4', [4, 4, 1, 2, 4]), 12); assert.equal(boxScore('four', [4, 4, 1, 2, 4]), 0); });
test('island: the map is a real map', () => {
  assert.deepEqual([HEX.length, VERT.length, EDGE.length], [19, 54, 72]); assert.equal(new Set(HARBORS).size, 9);
  const corners = HARBORS.flatMap((e) => [EDGE[e].a, EDGE[e].b]); assert.equal(new Set(corners).size, 18);
});
test('island: houses keep their distance, cost goods, and the goal ends it', () => {
  const t = start('island'), { m, s } = t; while (s.phase === 'place') m.fire();
  for (const v in s.towns) assert.ok(!VERT[v].adj.some((a) => s.towns[a]));
  s.phase = 'main'; const id = s.turn, d = DEFS.island; s.hand[id] = { w: 9, b: 9, s: 9, g: 9, o: 9 };
  const e = d.options(m).road[0]; m.act(id, { t: 'road', i: e }); assert.equal(s.roads[e], id); assert.equal(s.hand[id].w, 8);
  m.act(id, { t: 'town', i: Number(Object.keys(s.towns)[0]) }); assert.equal(s.hand[id].s, 9);
  s.cards[id] = Array(9).fill('point'); m.act(id, { t: 'buy' }); m.fire(); assert.equal(t.over.rows[0].id, id);
});
test('island: trades need both sides to have the goods', () => {
  const { m, s } = start('island'); while (s.phase === 'place') m.fire(); s.phase = 'main'; const [a, b] = [s.turn, m.ids.find((x) => x !== s.turn)];
  s.hand[a] = { w: 1, b: 0, s: 0, g: 0, o: 0 }; s.hand[b] = { w: 0, b: 0, s: 0, g: 0, o: 0 };
  m.act(a, { t: 'offer', give: { w: 1 }, want: { o: 1 } }); m.act(b, { t: 'take' }); assert.equal(s.hand[a].w, 1); s.hand[b].o = 1; m.act(b, { t: 'take' }); assert.deepEqual([s.hand[a].o, s.hand[b].w], [1, 1]);
});
test('ruby: a right answer wins, a wrong one is out', () => {
  const t = start('ruby', 3), { m, s } = t, [w, h, r] = s.truth; m.act('p0', { t: 'accuse', w, h, r: r === 12 ? 13 : 12 }); assert.deepEqual(s.out, ['p0']); assert.equal(s.turn, 'p1');
  m.act('p1', { t: 'accuse', w, h, r }); m.fire(); assert.equal(t.over.rows[0].id, 'p1');
});
test('line of five: corners are free and two lines win', () => {
  const t = start('lines'), { m, s } = t; const put = (i) => { const id = m.waiting?.[0] ?? DEFS.lines.waiting(m)[0]; s.team = m.team[id]; s.hand[id][0] = 'Jd'; m.act(id, { t: 'put', c: 'Jd', i }); };
  const me = s.team; for (const i of [1, 2, 3]) s.chip[i] = me; put(4); assert.equal(s.runs[me].length, 1); s.team = me; s.count[me] = 0; for (const i of [10, 20, 30]) s.chip[i] = me; put(40); assert.equal(s.end, 'win');
});
test('hearts: lowest score is ranked first', () => { const t = start('hearts', 4); let i = 0; while (!t.over && i++ < 3000) t.m.fire(); const r = t.over.rows; assert.equal(r[0].score, Math.min(...r.map((x) => x.score))); assert.equal(r[0].place, 1); });
test('rail rush: every city can be reached and trips pay out', () => {
  const seen = new Set([0]); for (let k = 0; k < 30; k++) for (const q of ROUTES) { if (seen.has(q.a)) seen.add(q.b); if (seen.has(q.b)) seen.add(q.a); } assert.equal(seen.size, CITIES.length);
  const { m } = start('rail'); m.s.own[0] = 'p0'; assert.ok(DEFS.rail.linked(m, 'p0', 0, 1)); assert.ok(!DEFS.rail.linked(m, 'p1', 0, 1));
});
test('boom town: rent moves cash and never creates it', () => { assert.equal(TOWN.length, 28); const { m, s } = start('town'); s.own[1] = 'p1'; s.cash.p0 = 20; s.pos.p0 = 1; DEFS.town.pay(m, 'p0', 50, 'p1'); assert.deepEqual([s.cash.p0, s.cash.p1], [0, 1220]); assert.deepEqual(s.out, ['p0']); });
