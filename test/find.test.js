import test from 'node:test';
import assert from 'node:assert/strict';
import { findGames, SIZES, LENGTHS } from '../public/shared/find.js';
import { GAMES } from '../public/shared/catalog.js';
const ids = (o) => findGames(o).map((g) => g.id);

test('no filters shows every game in order', () => assert.deepEqual(ids(), GAMES.map((g) => g.id)));
test('famous names, own names, punctuation and typos find the game', () => {
  for (const [q, id] of Object.entries({ catan: 'island', Clue: 'ruby', sequence: 'lines', monopoly: 'town', monoply: 'town', cattan: 'island', 'connect 4': 'fourrow', connect4: 'fourrow', uno: 'clash', holdem: 'holdem', 'hold\u2019em': 'holdem', 'four in': 'fourrow', blackjack: 'twentyone', chess: 'chess', ches: 'chess', battelship: 'battle', ' HEARTS ': 'hearts', 'snakes & ladders': 'snakes' })) assert.equal(ids({ q })[0], id, q);
});
test('odd searches are safe', () => { for (const q of ['zzzz', '__proto__', '\u4f60\u597d']) assert.deepEqual(ids({ q }), [], q); for (const q of ['   ', '((', '\\', '%']) assert.equal(ids({ q }).length, GAMES.length, q); });
test('filters combine', () => {
  for (const n of SIZES) { const r = findGames({ n }); assert.ok(r.length, `nothing for ${n}`); assert.ok(r.every((g) => g.min <= n && g.max >= n)); }
  assert.equal(Object.keys(LENGTHS).reduce((s, len) => s + findGames({ len }).length, 0), GAMES.length);
  assert.ok(!ids({ q: 'catan', n: 8 }).length); assert.deepEqual(ids({ q: 'catan', n: 4, len: 'long', cat: 'strategy' }), ['island']);
});
