import { Match, rnd } from './match.js';
import { DEFS } from './games/index.js';
import { defaults } from '../public/shared/catalog.js';

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const MAX_MEMBERS = 60;
const REACTS = new Set(['😂', '👏', '🔥', '😱', '❤️', '🙈']);
const SKIP_LOG = new Set(['ink', 'sync', 'undo', 'wipe']); // drawing strokes would swamp the log
export const cleanName = (n) => String(n ?? '').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
export const cleanAvatar = (a) => (/^\d{5}$/.test(a) ? a : '00000');

export class Rooms {
  constructor(db, opt = {}) {
    this.db = db; this.rooms = new Map();
    this.opt = { hostGrace: 15000, idle: 30 * 60000, lobbyGrace: 90000, ...opt };
    this.sweeper = setInterval(() => this.sweep(), 5000);
    this.sweeper.unref?.();
  }
  code() { for (;;) { const c = Array.from({ length: 4 }, () => LETTERS[rnd(LETTERS.length)]).join(''); if (!this.rooms.has(c)) return c; } }
  create(p) {
    const code = this.code();
    const r = new Room(this, code, this.db.openRoom(code, p.id));
    this.rooms.set(code, r);
    return r;
  }
  get(code) { return this.rooms.get(String(code ?? '').toUpperCase()); }
  sweep() {
    const now = Date.now();
    for (const r of this.rooms.values()) {
      const on = [...r.members.values()].filter((m) => m.sock);
      if (on.length) r.lastSeen = now;
      else if (now - r.lastSeen > this.opt.idle) { r.close(); this.rooms.delete(r.code); continue; }
      else if (now - r.lastSeen > 120000 && r.match && !r.match.over) r.stopMatch();
      const host = r.members.get(r.host);
      if (on.length && (!host || (!host.sock && now - host.offAt > this.opt.hostGrace))) { r.host = on[0].id; r.toast(`${on[0].name} is hosting now`); r.push(); }
      if (!r.match || r.match.over) for (const m of [...r.members.values()]) if (!m.sock && on.length && now - m.offAt > this.opt.lobbyGrace) r.remove(m.id);
    }
  }
  close() { clearInterval(this.sweeper); for (const r of this.rooms.values()) r.close(); this.rooms.clear(); }
}

export class Room {
  constructor(hub, code, id) {
    Object.assign(this, { hub, db: hub.db, code, id, host: null, picked: null, opt: {}, match: null, history: 0, used: {}, lastSeen: Date.now() });
    this.members = new Map(); // id -> { id, name, avatar, sock, offAt, visit, ready, likes, pts, wins, games }
    this.banned = new Set();
  }
  join(p, sock) {
    if (this.banned.has(p.id)) return 'The host removed you from this table.';
    let m = this.members.get(p.id);
    if (!m) {
      if (this.members.size >= MAX_MEMBERS) return 'This table is full.';
      m = { ...p, ready: false, likes: new Set(), pts: 0, wins: 0, games: 0 };
      this.members.set(p.id, m);
      this.toast(`${p.name} sat down`);
    } else if (m.sock && m.sock !== sock) { const old = m.sock; m.sock = null; old.room = null; old.tell({ t: 'bye', why: 'You opened this table in another tab.' }); }
    Object.assign(m, { name: p.name, avatar: p.avatar, sock });
    if (!m.visit) m.visit = this.db.enter(this.id, p.id);
    this.host ??= p.id;
    this.clock(m, true);
    if (this.match && !this.match.over) { this.match.addPlayer({ id: p.id, name: p.name, avatar: p.avatar }); this.clock(m, true); this.match.settle(); }
    this.push();
    return null;
  }
  // Track how long each player was really connected during the current match.
  clock(m, on) {
    const c = this.play;
    if (!c || !this.match?.has(m.id)) return;
    const e = (c[m.id] ??= { ms: 0, since: null });
    if (e.since) { e.ms += Date.now() - e.since; e.since = null; }
    if (on) e.since = Date.now();
  }
  drop(pid, sock) {
    const m = this.members.get(pid);
    if (!m || m.sock !== sock) return;
    this.clock(m, false);
    m.sock = null; m.offAt = Date.now();
    this.db.exit(m.visit); m.visit = null;
    if (this.match && !this.match.over) this.match.settle();
    this.push();
  }
  remove(pid) {
    const m = this.members.get(pid);
    if (!m) return;
    if (m.sock) { const s = m.sock; this.drop(pid, s); s.room = null; }
    this.members.delete(pid);
    if (this.host === pid) this.host = ([...this.members.values()].find((x) => x.sock) ?? [...this.members.values()][0])?.id ?? null;
    this.push();
  }
  online(pid) { return !!this.members.get(pid)?.sock; }
  toast(x) { this.emit({ t: 'fx', n: 'toast', x }); }
  emit(msg, to = null) { for (const m of this.members.values()) if (m.sock && (!to || m.id === to)) m.sock.tell(msg); }

  handle(pid, d) {
    const me = this.members.get(pid), isHost = pid === this.host, busy = this.match && !this.match.over;
    if (!me) return;
    switch (d.t) {
      case 'act': {
        if (!this.match || this.match.over || !d.a || typeof d.a !== 'object') return;
        const kind = String(d.a.t ?? 'move').slice(0, 20);
        if (!SKIP_LOG.has(kind) && this.match.def.id !== 'tug' && this.match.has(pid)) this.db.event(this.matchId, pid, kind, JSON.stringify(d.a).length < 400 ? d.a : undefined);
        return this.match.act(pid, d.a);
      }
      case 'react': if (REACTS.has(d.e)) this.emit({ t: 'fx', n: 'react', e: d.e, by: pid }); return;
      case 'ready': me.ready = !me.ready; return this.push();
      case 'like': if (DEFS[d.g]) { me.likes.has(d.g) ? me.likes.delete(d.g) : me.likes.add(d.g); this.push(); } return;
      case 'profile': me.name = cleanName(d.name) || me.name; me.avatar = cleanAvatar(d.avatar); this.db.player(me); return this.push();
      case 'leave': return this.remove(pid);
    }
    if (!isHost) return;
    switch (d.t) {
      case 'pick': if (busy || (d.g && !DEFS[d.g])) return; this.setPick(d.g || null); break;
      case 'opt': {
        const o = DEFS[this.picked]?.opts?.find((x) => x.id === d.k), c = o?.choices.find(([v]) => v === d.v);
        if (busy || !c) return;
        this.opt[o.id] = c[0]; break;
      }
      case 'start': return this.startMatch();
      case 'end': if (busy) this.stopMatch(); this.match = null; this.setPick(null); break;
      case 'again': if (busy || !this.match) return; { const g = this.match.def.id, opt = this.match.opt; this.match = null; this.setPick(g); this.opt = opt; return this.startMatch(); }
      case 'host': if (this.online(d.p)) this.host = d.p; break;
      case 'kick': { const m = this.members.get(d.p); if (!m || d.p === pid) return; this.banned.add(d.p); m.sock?.tell({ t: 'bye', why: 'The host removed you from this table.' }); this.remove(d.p); break; }
      default: return;
    }
    this.push();
  }
  setPick(g) { this.match = null; this.picked = g; this.opt = g ? defaults(DEFS[g]) : {}; for (const m of this.members.values()) m.ready = false; }

  startMatch() {
    const def = DEFS[this.picked];
    if (!def || (this.match && !this.match.over)) return;
    const on = [...this.members.values()].filter((m) => m.sock);
    if (on.length < def.min) return this.emit({ t: 'fx', n: 'toast', x: `${def.name} needs at least ${def.min} players` }, this.host);
    // More people than seats: whoever has played least gets a seat first.
    const seats = on.sort((a, b) => a.games - b.games).slice(0, def.max).sort(() => Math.random() - 0.5);
    this.play = {};
    this.matchId = this.db.startMatch(this.id, def, this.opt, seats.length);
    const id = this.matchId;
    this.match = new Match(def, seats.map((m) => ({ id: m.id, name: m.name, avatar: m.avatar })), { ...this.opt }, {
      online: (p) => this.online(p), change: () => this.push(), emit: (m, to) => this.emit(m, to), used: this.used,
      end: (over) => {
        this.record(id, 'finished', over);
        for (const r of over.rows) { const m = this.members.get(r.id); if (m) { m.games++; m.wins += r.won ? 1 : 0; m.pts += r.won ? 3 : r.place <= 2 && over.rows.length > 3 ? 2 : 1; } }
        this.history++;
      },
    });
    seats.forEach((m) => this.clock(m, true));
    this.match.start();
    this.push();
  }
  record(id, status, over) {
    const rows = this.match.players.map((p) => {
      const c = this.play[p.id], r = over?.rows.find((x) => x.id === p.id);
      return { id: p.id, name: p.name, team: this.match.team[p.id], score: r?.score, place: r?.place, won: r?.won, playMs: c ? c.ms + (c.since ? Date.now() - c.since : 0) : 0 };
    });
    this.play = null;
    this.db.endMatch(id, status, rows, over ?? {});
  }
  stopMatch() {
    if (!this.match || this.match.over) return;
    this.match.stop(); this.record(this.matchId, 'abandoned'); this.match = null;
  }
  close() { this.stopMatch(); for (const m of this.members.values()) if (m.visit) this.db.exit(m.visit); this.db.closeRoom(this.id); }

  // Changes within a few milliseconds are sent as one update.
  push() {
    if (this.queued) return;
    this.queued = setTimeout(() => {
      this.queued = null;
      try { for (const m of this.members.values()) if (m.sock) m.sock.tell({ t: 'room', ...this.viewFor(m.id) }); } catch (e) { console.error('push', e); }
    }, this.match && !this.match.over && this.match.def.id === 'tug' ? 110 : 15);
  }
  viewFor(pid) {
    const likes = {};
    for (const m of this.members.values()) if (m.sock) for (const g of m.likes) likes[g] = (likes[g] || 0) + 1;
    return {
      code: this.code, me: pid, host: this.host, picked: this.picked, opt: this.opt, likes, mine: [...(this.members.get(pid)?.likes ?? [])], played: this.history,
      members: [...this.members.values()].map((m) => ({ id: m.id, name: m.name, avatar: m.avatar, on: !!m.sock, ready: m.ready, pts: m.pts, wins: m.wins, games: m.games })),
      match: this.match ? { ...this.match.viewFor(pid), key: this.matchId } : null,
    };
  }
}
