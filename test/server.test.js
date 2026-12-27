import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startServer } from '../server/index.js';

const until = async (f, what) => { for (let i = 0; i < 300; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 10)); } throw new Error('timed out: ' + what); };
async function phone(app, name, code) {
  const p = { log: [], token: name.padEnd(20, 'x') };
  p.open = async (c = code) => {
    p.ws = new WebSocket(`ws://localhost:${app.port}/ws`);
    p.ws.on('message', (m) => { const d = JSON.parse(m); p.log.push(d); if (d.t === 'room') p.room = d; });
    await new Promise((r) => p.ws.on('open', r));
    p.send({ t: 'hello', token: p.token, name, avatar: '12345', code: c });
  };
  p.send = (m) => p.ws.send(JSON.stringify(m));
  await p.open();
  return p;
}

test('a night at the table: join, play, drop, rejoin, and everything is logged', async () => {
  const app = await startServer({ port: 0, adminKey: 'secret' });
  const get = (path, key) => fetch(`http://localhost:${app.port}${path}`, { headers: key ? { 'x-admin-key': key } : {} });
  try {
    const a = await phone(app, 'Ana');
    const code = (await until(() => a.room, 'room')).code;
    const b = await phone(app, '=Bo<b>', code.toLowerCase());
    await until(() => a.room.members.length === 2, 'second seat');
    assert.ok(!JSON.stringify(b.room).includes(a.token), 'login tokens stay private');

    b.send({ t: 'pick', g: 'fourrow' }); // not the host: ignored
    a.send({ t: 'pick', g: 'fourrow' });
    await until(() => b.room.picked === 'fourrow', 'pick');
    a.send({ t: 'start' });
    await until(() => a.room.match && b.room.match, 'match');

    b.ws.close();
    await until(() => a.room.members.some((m) => !m.on), 'drop is noticed');
    await b.open(code);
    await until(() => a.room.members.every((m) => m.on), 'rejoin');
    assert.equal(a.room.members.length, 2, 'rejoining keeps the same seat');

    // First mover stacks column 0, the other column 1.
    const col = {};
    for (let i = 0; i < 7; i++) {
      const n = i, who = await until(() => { const m = a.room.match; if (m.over || m.v.board.filter((x) => x >= 0).length !== n || !m.waiting) return null; return m.waiting[0]; }, 'turn ' + i);
      col[who] ??= Object.keys(col).length;
      (who === a.room.me ? a : b).send({ t: 'act', a: { c: col[who] } });
    }
    await until(() => a.room.match?.over, 'result');
    assert.equal(a.room.match.over.rows.filter((r) => r.won).length, 1);

    assert.equal((await get('/api/stats')).status, 401);
    assert.equal((await get('/api/stats', 'wrong!')).status, 401);
    const s = await (await get('/api/stats', 'secret')).json();
    assert.equal(s.totals.matches, 1);
    assert.equal(s.games[0].finished, 1);
    assert.equal(s.players.reduce((n, p) => n + p.wins, 0), 1);
    assert.ok(app.db.raw.prepare('SELECT MIN(play_ms) AS m FROM match_players').get().m > 0, 'play time is recorded');
    assert.equal(app.db.raw.prepare('SELECT COUNT(*) AS n FROM events').get().n, 7);
    assert.match(await (await get('/api/export/players.csv', 'secret')).text(), /'=Bo<b>/, 'spreadsheet formulas are defused');

    a.send({ t: 'again' });
    await until(() => a.room.match && !a.room.match.over, 'rematch');
    a.send({ t: 'end' });
    await until(() => !a.room.match, 'ended');
    assert.equal(app.db.raw.prepare("SELECT COUNT(*) AS n FROM matches WHERE status = 'abandoned'").get().n, 1);

    a.send({ t: 'kick', p: b.room.me });
    await until(() => b.log.some((m) => m.t === 'bye'), 'kick');
  } finally { await app.stop(); }
});

test('hosting passes on when the host disappears, and bad links are explained', async () => {
  const app = await startServer({ port: 0, rooms: { hostGrace: 0 } });
  try {
    const a = await phone(app, 'Ana'); await until(() => a.room, 'room');
    const b = await phone(app, 'Bo', a.room.code); await until(() => b.room, 'join');
    a.ws.close();
    await until(() => b.room.members.some((m) => !m.on), 'host gone');
    await new Promise((r) => setTimeout(r, 5)); app.rooms.sweep();
    await until(() => b.room.host === b.room.me, 'new host');
    const c = await phone(app, 'Cy', 'ZZZZ'); await until(() => c.log.some((m) => m.t === 'err' && m.gone), 'explained');
  } finally { await app.stop(); }
});

test('files outside the public folder cannot be fetched', async () => {
  const app = await startServer({ port: 0 });
  try {
    for (const p of ['/..%2fpackage.json', '/shared/..%2f..%2fdata/bigtable.db', '/%2e%2e%2fserver/index.js', '/..%5cpackage.json', '/js/%00']) assert.ok((await fetch(`http://localhost:${app.port}${p}`)).status >= 400, p);
    assert.equal((await fetch(`http://localhost:${app.port}/ABCD`)).status, 200);
  } finally { await app.stop(); }
});
