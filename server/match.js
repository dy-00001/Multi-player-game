// One running game. Knows nothing about sockets, so tests can drive it directly.
//
// A game definition provides:
//   setup(g)            build g.s (state) and call g.timer()
//   action(g, pid, a)   apply a player's move; ignore anything illegal
//   timeout(g)          the current phase ran out of time (or everyone has acted)
//   waiting(g)          ids of players who still have to act, or null during pauses
//   view(g, pid)        what this player may see (pid is null for spectators)
//   join(g, pid)        optional: someone dropped in mid-game
export const rnd = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rnd(a.length)];
export function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const OFFLINE_GRACE = 4000;

export class Match {
  constructor(def, players, opt = {}, env = {}) {
    this.def = def;
    this.players = players.map((p) => ({ ...p }));
    this.opt = opt;
    this.env = { online: () => true, change() {}, end() {}, emit() {}, used: {}, manual: false, ...env };
    this.s = {};
    this.tn = 0;
    this.over = null;
    this.team = {};
    if (def.teams) shuffle(this.ids).forEach((id, i) => { this.team[id] = i % 2; });
  }
  get ids() { return this.players.map((p) => p.id); }
  start() { this.def.setup(this); this.settle(); }
  has(pid) { return typeof pid === 'string' && this.players.some((p) => p.id === pid); }
  online(pid) { return this.env.online(pid); }
  name(pid) { return this.players.find((p) => p.id === pid)?.name ?? '?'; }
  zero(v = 0) { return Object.fromEntries(this.ids.map((id) => [id, v])); }
  next(pid, ok = () => true, step = 1) {
    const ids = this.ids, n = ids.length;
    let i = ids.indexOf(pid);
    for (let k = 0; k < n; k++) { i = (i + step + n) % n; if (ok(ids[i])) return ids[i]; }
    return pid;
  }
  // For two-team games: who on this team is up. Counts up once per team turn.
  member(team, count) { const m = this.ids.filter((id) => this.team[id] === team); return m[count % m.length]; }

  // Start a new phase lasting `sec`. `shown`: seconds on the visible countdown, false for none.
  timer(sec, shown = sec) {
    this.tn++;
    this.deadline = Date.now() + sec * 1000;
    if (shown !== null) this.until = shown === false ? 0 : Date.now() + shown * 1000;
  }
  fx(n, d = {}, to = null) { this.env.emit({ t: 'fx', n, ...d }, to); }
  // Take n items from a content bank, avoiding ones this room has already seen.
  draw(bank, n, key) {
    const used = (this.env.used[key] ??= new Set());
    let fresh = bank.filter((q) => !used.has(q));
    if (fresh.length < n) { bank.forEach((q) => used.delete(q)); fresh = bank; }
    const out = shuffle(fresh).slice(0, n);
    out.forEach((q) => used.add(q));
    return out;
  }
  // Refresh the screens (clears half-made choices) without giving anyone more time.
  bump() { this.tn++; }
  // `low`: the smallest score is the best one, as in Hearts.
  finish(scores, { winners, unit = 'points', note = '', low = false } = {}) {
    if (this.over) return;
    const vals = this.ids.map((id) => scores[id] ?? 0), top = low ? Math.min(...vals) : Math.max(...vals);
    winners ??= this.ids.filter((id, i) => vals[i] === top && (low || top > 0));
    const rows = this.ids.map((id, i) => ({ id, score: vals[i], won: winners.includes(id), team: this.team[id] ?? null }));
    rows.sort((a, b) => b.won - a.won || (low ? a.score - b.score : b.score - a.score));
    rows.forEach((r, i) => { const p = rows[i - 1]; r.place = p && p.won === r.won && p.score === r.score ? p.place : i + 1; });
    this.over = { rows, unit, note };
    this.stop();
    this.env.end(this.over);
  }
  stop() { clearTimeout(this.handle); }

  act(pid, a) {
    if (this.over || !this.has(pid) || !a || typeof a !== 'object') return;
    // Moves come from the network: indexes must be whole numbers and text must be text.
    if (('i' in a && !(Number.isInteger(a.i) && a.i >= 0)) || ('text' in a && typeof a.text !== 'string')) return;
    this.def.action(this, pid, a);
    this.settle();
  }
  addPlayer(p) {
    if (this.over || !this.def.dropIn || this.has(p.id) || this.players.length >= this.def.max) return false;
    this.players.push({ ...p });
    this.def.join?.(this, p.id);
    this.settle();
    return true;
  }
  fire() { if (!this.over) { this.def.timeout(this); this.settle(); } }

  // After any change: skip ahead when nobody is left to wait for, then re-arm the clock.
  settle() {
    for (let i = 0; i < 8 && !this.over; i++) {
      const w = this.def.waiting(this);
      if (!w) break;
      if (w.length === 0) { this.def.timeout(this); continue; }
      if (!w.some((id) => this.online(id))) this.deadline = Math.min(this.deadline, Date.now() + OFFLINE_GRACE);
      break;
    }
    this.stop();
    if (!this.over && !this.env.manual) {
      this.handle = setTimeout(() => {
        try { this.fire(); } catch (e) { console.error(`[${this.def.id}] timer`, e); }
      }, Math.max(0, this.deadline - Date.now()));
    }
    this.env.change();
  }
  viewFor(pid) {
    const seat = this.has(pid) ? pid : null;
    return {
      game: this.def.id, tn: this.tn, players: this.players, team: this.team, playing: !!seat, over: this.over,
      left: this.until && !this.over ? Math.max(0, this.until - Date.now()) : null,
      waiting: this.over ? [] : this.def.waiting(this), v: this.def.view(this, seat),
    };
  }
}
