import http from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { openDb, TABLES } from './db.js';
import { Rooms, cleanName, cleanAvatar } from './rooms.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'self'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
};

export function startServer({ port = 3000, dbFile = ':memory:', adminKey = null, rooms: roomOpt } = {}) {
  const db = openDb(dbFile), rooms = new Rooms(db, roomOpt);
  const allowed = (req, url) => {
    const given = Buffer.from(String(req.headers['x-admin-key'] ?? url.searchParams.get('key') ?? '')), want = Buffer.from(adminKey ?? '');
    return !!adminKey && given.length === want.length && timingSafeEqual(given, want);
  };
  const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...SECURITY }); res.end(JSON.stringify(body)); };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let path = posix.normalize(decodeURIComponent(url.pathname).replaceAll('\\', '/'));
      if (path.includes('\0')) { res.writeHead(400); return res.end(); }
      if (path === '/healthz') return json(res, 200, { ok: true });
      if (path.startsWith('/api/')) {
        if (!allowed(req, url)) return json(res, 401, { error: 'Send your ADMIN_KEY in an x-admin-key header.' });
        if (path === '/api/stats') return json(res, 200, db.overview());
        const [, table, ext] = path.match(/^\/api\/export\/(\w+)\.(csv|json)$/) ?? [];
        if (!TABLES.includes(table)) return json(res, 404, { error: 'Unknown table', tables: TABLES });
        if (ext === 'json') return json(res, 200, [...db.table(table)]);
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${table}.csv"`, 'Cache-Control': 'no-store' });
        // A leading = + - @ would run as a formula in a spreadsheet, so text cells get a quote in front.
        const cell = (v) => { if (typeof v === 'number') return v; let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
        let head = false;
        for (const row of db.table(table)) { if (!head) { res.write(Object.keys(row).join(',') + '\n'); head = true; } res.write(Object.values(row).map(cell).join(',') + '\n'); }
        return res.end();
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      if (path === '/' || /^\/[A-Za-z]{4}$/.test(path)) path = '/index.html';
      const file = path === '/vendor/qrcode.mjs' ? join(ROOT, 'node_modules/qrcode-generator/dist/qrcode.mjs')
        : join(ROOT, 'public', path);
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
      const tag = `"${info.size.toString(36)}-${info.mtimeMs.toString(36)}"`;
      const headers = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', ETag: tag, 'Cache-Control': extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache', ...SECURITY };
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, headers); return res.end(); }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      createReadStream(file).pipe(res);
    } catch (e) {
      if (e instanceof URIError) { res.writeHead(400); return res.end(); }
      console.error(e);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
  wss.on('connection', (ws) => {
    let me = null, budget = 80, refill = Date.now();
    ws.alive = true;
    ws.tell = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('close', () => { if (me && ws.room) ws.room.drop(me.id, ws); });
    ws.on('message', (raw) => {
      const now = Date.now();
      budget = Math.min(80, budget + (now - refill) * 0.04); refill = now;
      if (--budget < 0) return;
      let d;
      try { d = JSON.parse(raw); } catch { return; }
      if (!d || typeof d !== 'object') return;
      try {
        if (d.t === 'hello') {
          // The phone keeps a private random token. Its hash is the public player id.
          if (typeof d.token !== 'string' || d.token.length < 16 || d.token.length > 100) return;
          const id = 'p' + createHash('sha256').update(d.token).digest('hex').slice(0, 15), name = cleanName(d.name);
          if (!name) return ws.tell({ t: 'err', x: 'Pick a name first.' });
          if (me && ws.room) { ws.room.drop(me.id, ws); ws.room = null; }
          me = { id, name, avatar: cleanAvatar(d.avatar) };
          const room = d.code ? rooms.get(d.code) : null;
          if (d.code && !room) return ws.tell({ t: 'err', gone: true, x: `There\u2019s no table called ${String(d.code).toUpperCase().slice(0, 4)}. It may have closed.` });
          db.player(me);
          const r = room ?? rooms.create(me);
          ws.room = r;
          const why = r.join(me, ws);
          if (why) { ws.room = null; ws.tell({ t: 'err', gone: true, x: why }); }
        } else if (me && ws.room) ws.room.handle(me.id, d);
      } catch (e) { console.error('message', d?.t, e); }
    });
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);

  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, () => ok({
      port: server.address().port, db, rooms,
      stop() { clearInterval(beat); for (const c of wss.clients) c.room = null; rooms.close(); for (const c of wss.clients) c.terminate(); return new Promise((r) => server.close(() => { db.close(); r(); })); },
    }));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const adminKey = process.env.ADMIN_KEY || randomBytes(12).toString('hex');
  const app = await startServer({ port: Number(process.env.PORT ?? 3000), dbFile: process.env.DB_FILE || join(ROOT, 'data', 'bigtable.db'), adminKey });
  console.log(`\nBig Table is open.\n  On this computer:  http://localhost:${app.port}`);
  for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`  On your Wi-Fi:     http://${n.address}:${app.port}`);
  if (!process.env.ADMIN_KEY) console.log(`  Stats key (changes every start, set ADMIN_KEY to keep one):  ${adminKey}`);
  let stopping = false;
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { if (stopping) return; stopping = true; setTimeout(() => process.exit(0), 3000).unref(); app.stop().then(() => process.exit(0)); });
}
