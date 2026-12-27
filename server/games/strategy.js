import { rnd, pick, shuffle } from '../match.js';
import { HEX, VERT, EDGE, HARBORS } from '../../public/shared/island.js';
import { CLUES, DOORS, TOWN, CITIES, ROUTES, TRACK } from '../../public/shared/worlds.js';

const int = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- Island Builders ----------
const RES = ['w', 'b', 's', 'g', 'o']; // timber, clay, wool, wheat, stone
const COST = { road: { w: 1, b: 1 }, town: { w: 1, b: 1, s: 1, g: 1 }, city: { g: 2, o: 3 }, card: { s: 1, g: 1, o: 1 } };
const MAXROUNDS = 40;
export const island = {
  setup(g) {
    const s = (g.s = { towns: {}, roads: {}, hand: {}, cards: {}, fresh: [], knights: g.zero(), phase: 'place', step: 0, need: {}, round: 0, dice: [3, 4], rolls: 0, msg: '', longest: null, army: null, offer: null, free: 0, order: [...g.ids, ...[...g.ids].reverse()] });
    const land = shuffle([...'wwwwssssggggbbbooo', '-']);
    let nums;
    do { const n = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]); nums = land.map((r) => (r === '-' ? 0 : n.pop())); }
    while (EDGE.some((e) => e.hexes.length === 2 && e.hexes.every((h) => nums[h] === 6 || nums[h] === 8))); // no two hot numbers side by side
    s.land = land; s.nums = nums; s.robber = land.indexOf('-');
    s.ports = shuffle(['?', '?', '?', '?', ...RES]);
    s.deck = shuffle([...Array(14).fill('knight'), ...Array(5).fill('point'), 'roads', 'roads', 'plenty', 'plenty', 'mono', 'mono']);
    for (const id of g.ids) { s.hand[id] = { w: 0, b: 0, s: 0, g: 0, o: 0 }; s.cards[id] = []; }
    s.turn = s.order[0]; g.timer(60);
  },
  waiting: ({ s }) => (s.phase === 'drop' ? Object.keys(s.need).filter((id) => s.need[id] > 0) : s.phase === 'end' ? null : [s.turn]),
  can: ({ s }, id, what) => RES.every((r) => s.hand[id][r] >= (COST[what][r] || 0)),
  pay({ s }, id, what) { for (const r in COST[what]) s.hand[id][r] -= COST[what][r]; },
  mine: ({ s }, id, kind) => Object.keys(s.towns).filter((v) => s.towns[v].p === id && (!kind || s.towns[v].k === kind)).map(Number),
  townSpots(g, id, anywhere) { const s = g.s; return range(VERT.length).filter((v) => !s.towns[v] && !VERT[v].adj.some((a) => s.towns[a]) && (anywhere || VERT[v].edges.some((e) => s.roads[e] === id))); },
  roadSpots(g, id, from) {
    const s = g.s;
    if (from != null) return VERT[from].edges.filter((e) => !s.roads[e]);
    return range(EDGE.length).filter((e) => !s.roads[e] && [EDGE[e].a, EDGE[e].b].some((v) => (s.towns[v] ? s.towns[v].p === id : VERT[v].edges.some((x) => s.roads[x] === id))));
  },
  options(g) {
    const s = g.s, id = s.turn;
    if (s.phase === 'place') return s.last == null ? { town: this.townSpots(g, id, true) } : { road: this.roadSpots(g, id, s.last) };
    if (s.phase === 'rob') return { hex: range(HEX.length).filter((h) => h !== s.robber) };
    if (s.phase !== 'main') return {};
    const roads = Object.values(s.roads).filter((p) => p === id).length;
    return { road: roads < 15 && (s.free || this.can(g, id, 'road')) ? this.roadSpots(g, id) : [], town: this.mine(g, id, 1).length < 5 && this.can(g, id, 'town') ? this.townSpots(g, id) : [], city: this.mine(g, id, 2).length < 4 && this.can(g, id, 'city') ? this.mine(g, id, 1) : [] };
  },
  rate({ s }, id, r) { const have = HARBORS.map((e, i) => (s.towns[EDGE[e].a]?.p === id || s.towns[EDGE[e].b]?.p === id ? s.ports[i] : '')); return have.includes(r) ? 2 : have.includes('?') ? 3 : 4; },
  points(g, id, secret = true) { const s = g.s; return this.mine(g, id, 1).length + 2 * this.mine(g, id, 2).length + (s.longest === id ? 2 : 0) + (s.army === id ? 2 : 0) + (secret ? s.cards[id].filter((c) => c === 'point').length : 0); },
  roadLength({ s }, id) {
    const own = new Set(Object.keys(s.roads).filter((e) => s.roads[e] === id).map(Number));
    const walk = (v, used) => { if (used.size && s.towns[v] && s.towns[v].p !== id) return used.size; let best = used.size; for (const e of VERT[v].edges) if (own.has(e) && !used.has(e)) { used.add(e); best = Math.max(best, walk(EDGE[e].a === v ? EDGE[e].b : EDGE[e].a, used)); used.delete(e); } return best; };
    return Math.max(0, ...[...new Set([...own].flatMap((e) => [EDGE[e].a, EDGE[e].b]))].map((v) => walk(v, new Set())));
  },
  roadsChanged(g) {
    const s = g.s, len = Object.fromEntries(g.ids.map((id) => [id, this.roadLength(g, id)])), best = Math.max(...Object.values(len));
    if (s.longest && len[s.longest] === best && best >= 5) return;
    const top = g.ids.filter((id) => len[id] === best);
    s.longest = best >= 5 && top.length === 1 ? top[0] : null;
    if (s.longest) s.msg = `${g.name(s.longest)} has the longest road`;
  },
  steal(g, from) {
    const s = g.s, pool = RES.flatMap((r) => Array(s.hand[from][r]).fill(r));
    if (pool.length) { const r = pick(pool); s.hand[from][r]--; s.hand[s.turn][r]++; s.msg = `${g.name(s.turn)} stole a card from ${g.name(from)}`; }
    this.resume(g);
  },
  resume(g) { const s = g.s; s.phase = s.back || 'main'; s.back = null; g.timer(s.phase === 'main' ? 100 : 25); this.check(g); },
  check(g) { const s = g.s; if (this.points(g, s.turn) >= g.opt.goal) { s.phase = 'end'; s.winner = s.turn; g.fx('good'); g.timer(2.5, false); } },
  roll(g) {
    const s = g.s; s.dice = [1 + rnd(6), 1 + rnd(6)]; s.rolls++; s.msg = ''; g.fx('dice');
    const n = s.dice[0] + s.dice[1];
    if (n === 7) {
      s.need = Object.fromEntries(g.ids.map((id) => [id, sum(s.hand[id])]).filter(([, k]) => k > 7).map(([id, k]) => [id, Math.floor(k / 2)]));
      s.phase = Object.keys(s.need).length ? 'drop' : 'rob'; return g.timer(40);
    }
    s.gain = {};
    HEX.forEach((h, i) => { if (s.nums[i] === n && i !== s.robber) for (const v of h.v) { const t = s.towns[v]; if (t) { s.hand[t.p][s.land[i]] += t.k; const q = (s.gain[t.p] ??= {}); q[s.land[i]] = (q[s.land[i]] || 0) + t.k; } } });
    s.phase = 'main'; g.timer(100);
  },
  action(g, pid, a) {
    const s = g.s, me = pid === s.turn, hand = s.hand[pid];
    if (s.phase === 'drop' && a.t === 'drop' && s.need[pid] > 0 && RES.includes(a.r) && hand[a.r] > 0) { hand[a.r]--; if (--s.need[pid] === 0) g.fx('flip', {}, pid); return; }
    if (s.phase === 'main' && a.t === 'take' && !me && s.offer) {
      const { give, want } = s.offer;
      if (!RES.every((r) => hand[r] >= want[r] && s.hand[s.turn][r] >= give[r])) return;
      for (const r of RES) { hand[r] += give[r] - want[r]; s.hand[s.turn][r] += want[r] - give[r]; }
      s.offer = null; s.msg = `${g.name(pid)} traded with ${g.name(s.turn)}`; g.fx('good'); return g.bump();
    }
    if (!me) return;
    const opt = this.options(g), tried = a.t === 'road' || a.t === 'town' || a.t === 'city' || a.t === 'hex';
    if (tried && !(opt[a.t] || []).includes(a.i)) return;
    if (s.phase === 'place') {
      if (a.t === 'town') { s.towns[a.i] = { p: pid, k: 1 }; s.last = a.i; g.fx('drop'); g.timer(45); }
      else if (a.t === 'road') {
        s.roads[a.i] = pid; g.fx('drop');
        if (s.step >= g.ids.length) for (const h of VERT[s.last].hexes) if (s.land[h] !== '-') hand[s.land[h]]++;
        s.last = null; s.step++;
        if (s.step < s.order.length) { s.turn = s.order[s.step]; g.timer(60); } else { s.turn = g.ids[0]; s.phase = 'roll'; s.round = 1; g.timer(25); }
      }
      return;
    }
    if (s.phase === 'rob') {
      if (a.t !== 'hex') return;
      s.robber = a.i; g.fx('hit');
      s.prey = [...new Set(HEX[a.i].v.map((v) => s.towns[v]?.p).filter((p) => p && p !== pid && sum(s.hand[p]) > 0))];
      if (s.prey.length > 1) { s.phase = 'steal'; return g.timer(20); }
      return s.prey.length ? this.steal(g, s.prey[0]) : this.resume(g);
    }
    if (s.phase === 'steal') { if (s.prey.includes(a.p)) this.steal(g, a.p); return; }
    if (s.phase !== 'roll' && s.phase !== 'main') return;
    if (a.t === 'play' && !s.played) {
      const old = s.cards[pid].indexOf(a.c);
      if (old < 0 || a.c === 'point' || s.cards[pid].filter((c) => c === a.c).length <= s.fresh.filter((c) => c === a.c).length) return;
      if (a.c !== 'knight' && s.phase !== 'main') return;
      if (a.c === 'plenty' && !(RES.includes(a.r) && RES.includes(a.r2))) return;
      if (a.c === 'mono' && !RES.includes(a.r)) return;
      s.cards[pid].splice(old, 1); s.played = true; g.fx('call');
      if (a.c === 'knight') {
        s.knights[pid]++; s.msg = `${g.name(pid)} sent a guard`;
        const most = s.army ? s.knights[s.army] : 2;
        if (s.knights[pid] > most) s.army = pid;
        s.back = s.phase; s.phase = 'rob'; return g.timer(30);
      }
      if (a.c === 'roads') { s.free = 2; s.msg = `${g.name(pid)} builds two free roads`; }
      if (a.c === 'plenty') { hand[a.r]++; hand[a.r2]++; s.msg = `${g.name(pid)} had a good harvest`; }
      if (a.c === 'mono') { let n = 0; for (const o of g.ids) if (o !== pid) { n += s.hand[o][a.r]; hand[a.r] += s.hand[o][a.r]; s.hand[o][a.r] = 0; } s.msg = `${g.name(pid)} cornered the market: ${n} cards`; }
      return g.bump();
    }
    if (s.phase === 'roll') { if (a.t === 'roll') this.roll(g); return; }
    if (a.t === 'road') { if (s.free) s.free--; else this.pay(g, pid, 'road'); s.roads[a.i] = pid; this.roadsChanged(g); g.fx('drop'); g.bump(); }
    else if (a.t === 'town') { this.pay(g, pid, 'town'); s.towns[a.i] = { p: pid, k: 1 }; this.roadsChanged(g); g.fx('good'); g.bump(); }
    else if (a.t === 'city') { this.pay(g, pid, 'city'); s.towns[a.i].k = 2; g.fx('good'); g.bump(); }
    else if (a.t === 'buy') { if (!s.deck.length || !this.can(g, pid, 'card')) return; this.pay(g, pid, 'card'); const c = s.deck.pop(); s.cards[pid].push(c); s.fresh.push(c); g.fx('flip'); g.bump(); }
    else if (a.t === 'bank') { if (!RES.includes(a.r) || !RES.includes(a.r2) || a.r === a.r2) return; const n = this.rate(g, pid, a.r); if (hand[a.r] < n) return; hand[a.r] -= n; hand[a.r2]++; g.fx('flip'); }
    else if (a.t === 'offer') {
      const ok = (o) => o && typeof o === 'object' && RES.every((r) => o[r] === undefined || int(o[r], 20));
      if (!ok(a.give) || !ok(a.want)) return;
      const give = Object.fromEntries(RES.map((r) => [r, a.give[r] || 0])), want = Object.fromEntries(RES.map((r) => [r, a.want[r] || 0]));
      if (!sum(give) || !sum(want) || !RES.every((r) => hand[r] >= give[r])) return;
      s.offer = { give, want }; g.fx('call'); g.bump();
    } else if (a.t === 'cancel') { s.offer = null; g.bump(); }
    else if (a.t === 'end') return this.endTurn(g);
    else return;
    this.check(g);
  },
  endTurn(g) {
    const s = g.s; s.fresh = []; s.played = false; s.offer = null; s.free = 0; s.msg = ''; s.gain = null;
    s.turn = g.next(s.turn);
    if (s.turn === g.ids[0] && ++s.round > MAXROUNDS) { s.phase = 'end'; return g.timer(1.5, false); }
    s.phase = 'roll'; g.timer(25);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(Object.fromEntries(g.ids.map((id) => [id, this.points(g, id)])), { winners: s.winner ? [s.winner] : undefined, note: s.winner ? '' : 'The season ended.' });
    if (s.phase === 'drop') { for (const id in s.need) while (s.need[id] > 0) { s.hand[id][pick(RES.filter((r) => s.hand[id][r] > 0))]--; s.need[id]--; } s.phase = 'rob'; return g.timer(30); }
    if (s.phase === 'place' || s.phase === 'rob') { const o = this.options(g), t = Object.keys(o)[0]; let spots = o[t]; if (t === 'town') { const pips = (v) => VERT[v].hexes.reduce((n, h) => n + (s.nums[h] ? 6 - Math.abs(7 - s.nums[h]) : 0), 0); spots = [...spots].sort((x, y) => pips(y) - pips(x)).slice(0, 5); } return this.action(g, s.turn, { t, i: pick(spots) }); }
    if (s.phase === 'steal') return this.steal(g, pick(s.prey));
    if (s.phase === 'roll') return this.roll(g);
    this.endTurn(g);
  },
  view(g, pid) {
    const s = g.s, me = pid === s.turn;
    return { land: s.land, nums: s.nums, ports: s.ports, robber: s.robber, towns: s.towns, roads: s.roads, phase: s.phase, turn: s.turn, dice: s.dice, rolls: s.rolls, msg: s.msg, longest: s.longest, army: s.army, knights: s.knights, goal: g.opt.goal, offer: s.offer, free: s.free, prey: me && s.phase === 'steal' ? s.prey : null,
      hand: pid ? s.hand[pid] : null, cards: pid ? s.cards[pid] : [], fresh: me ? s.fresh : [], played: !!s.played, need: s.need[pid] || 0, gain: s.gain, last: s.last ?? null, deck: s.deck.length, round: s.round,
      counts: Object.fromEntries(g.ids.map((id) => [id, sum(s.hand[id])])), can: me ? this.options(g) : {}, afford: me && s.phase === 'main' ? { card: s.deck.length > 0 && this.can(g, pid, 'card') } : {}, rates: pid ? Object.fromEntries(RES.map((r) => [r, this.rate(g, pid, r)])) : {},
      badges: Object.fromEntries(g.ids.map((id) => [id, this.points(g, id, id === pid || s.phase === 'end')])) };
  },
};

// ---------- The Missing Ruby ----------
const kind = (c) => (c < 6 ? 0 : c < 12 ? 1 : 2);
export const ruby = {
  setup(g) {
    const truth = [rnd(6), 6 + rnd(6), 12 + rnd(9)], s = (g.s = { truth, hand: {}, at: {}, seen: {}, mark: {}, out: [], turn: g.ids[0], phase: 'move', log: [], round: 1 });
    const deck = shuffle(range(21).filter((c) => !truth.includes(c)));
    g.ids.forEach((id, i) => { s.hand[id] = deck.filter((_, k) => k % g.ids.length === i).sort((a, b) => a - b); s.at[id] = rnd(9); s.seen[id] = {}; s.mark[id] = []; });
    g.timer(45);
  },
  waiting: ({ s }) => (s.phase === 'end' || s.phase === 'told' ? null : s.phase === 'show' ? [s.shower] : [s.turn]),
  action(g, pid, a) {
    const s = g.s;
    if (a.t === 'mark') { if (int(a.c, 21)) s.mark[pid] = s.mark[pid].includes(a.c) ? s.mark[pid].filter((x) => x !== a.c) : [...s.mark[pid], a.c]; return; }
    if (s.phase === 'show') { if (pid === s.shower && s.fits.includes(a.c)) this.reveal(g, a.c); return; }
    if (pid !== s.turn) return;
    if (a.t === 'accuse' && ['move', 'ask', 'after'].includes(s.phase)) {
      if (!int(a.w, 6) || !int(a.h, 12) || a.h < 6 || !int(a.r, 21) || a.r < 12) return;
      const right = [a.w, a.h, a.r].every((c, i) => c === s.truth[i]);
      s.log.unshift({ p: pid, q: [a.w, a.h, a.r], accuse: true, right });
      if (right) { s.winner = pid; s.phase = 'end'; g.fx('good'); return g.timer(5, false); }
      s.out.push(pid); g.fx('bad');
      const left = g.ids.filter((id) => !s.out.includes(id));
      if (left.length === 1) { s.winner = left[0]; s.phase = 'end'; return g.timer(5, false); }
      return this.nextTurn(g);
    }
    if (s.phase === 'move' && a.t === 'go' && DOORS[s.at[pid]].includes(a.r)) { s.at[pid] = a.r; s.phase = 'ask'; g.fx('step'); g.timer(60); }
    else if (s.phase === 'ask' && a.t === 'ask' && int(a.w, 6) && int(a.h, 12) && a.h >= 6) {
      s.q = [a.w, a.h, 12 + s.at[pid]]; s.passed = []; g.fx('call');
      let p = pid;
      for (let i = 1; i < g.ids.length; i++) {
        p = g.next(p); s.fits = s.hand[p].filter((c) => s.q.includes(c));
        if (s.fits.length) { s.shower = p; if (s.fits.length === 1) return this.reveal(g, s.fits[0]); s.phase = 'show'; return g.timer(25); }
        s.passed.push(p);
      }
      s.shower = null; s.log.unshift({ p: pid, q: s.q, by: null }); s.told = null; s.phase = 'after'; g.timer(40);
    } else if (s.phase === 'after' && a.t === 'end') this.nextTurn(g);
  },
  reveal(g, c) {
    const s = g.s; s.seen[s.turn][c] = s.shower; s.told = c; s.log.unshift({ p: s.turn, q: s.q, by: s.shower }); g.fx('flip'); s.phase = 'after'; g.timer(40);
  },
  nextTurn(g) {
    const s = g.s, was = s.turn; s.told = null; s.q = null; s.turn = g.next(s.turn, (id) => !s.out.includes(id));
    if (g.ids.indexOf(s.turn) <= g.ids.indexOf(was) && ++s.round > 30) { s.phase = 'end'; return g.timer(4, false); }
    s.phase = 'move'; g.timer(45);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(Object.fromEntries(g.ids.map((id) => [id, id === s.winner ? 1 : 0])), { winners: s.winner ? [s.winner] : [], unit: 'win', note: `It was ${CLUES[s.truth[0]]}, using the ${CLUES[s.truth[1]].toLowerCase()}. The ruby was in the ${CLUES[s.truth[2]].toLowerCase()}.` });
    if (s.phase === 'show') return this.reveal(g, pick(s.fits));
    if (s.phase === 'move') return this.action(g, s.turn, { t: 'go', r: pick(DOORS[s.at[s.turn]]) });
    if (s.phase === 'ask') return this.action(g, s.turn, { t: 'ask', w: rnd(6), h: 6 + rnd(6) });
    this.nextTurn(g);
  },
  view(g, pid) {
    const s = g.s;
    return { phase: s.phase, turn: s.turn, at: s.at, hand: pid ? s.hand[pid] : [], seen: pid ? s.seen[pid] : {}, mark: pid ? s.mark[pid] : [], out: s.out, q: s.q ?? null, shower: s.shower ?? null, fits: s.phase === 'show' && pid === s.shower ? s.fits : null, told: pid === s.turn && s.phase === 'after' ? s.told : null, unanswered: s.phase === 'after' && s.shower === null, log: s.log.slice(0, 6), truth: s.phase === 'end' ? s.truth : null, winner: s.winner ?? null, badges: Object.fromEntries(s.out.map((id) => [id, 'out'])) };
  },
};

// ---------- Boom Town ----------
const LUCK = [['Your cat video went viral', 100], ['Found cash in an old coat', 50], ['Tax refund', 120], ['Won a pie contest', 80], ['Street fair profits', 150], ['Phone screen cracked', -60], ['Parking fines', -40], ['Dentist bill', -90], ['Fixed a burst pipe', -120], ['Birthday! Everyone gives you 30', 30, 'all'], ['You buy everyone lunch, 25 each', -25, 'all'], ['Shortcut to Payday', 0, 'go'], ['Caught riding without a ticket', 0, 'jail']];
export const town = {
  setup(g) { g.s = { cash: g.zero(1200), pos: g.zero(), own: {}, up: {}, jail: {}, out: [], turn: g.ids[0], phase: 'roll', dice: [2, 5], rolls: 0, msg: '', round: 1, doubles: 0 }; g.timer(25); },
  waiting: ({ s }) => (['roll', 'buy', 'take', 'build'].includes(s.phase) ? [s.turn] : null),
  set: (i) => TOWN.map((_, j) => j).filter((j) => TOWN[j].set === TOWN[i].set && TOWN[j].k === TOWN[i].k),
  full(g, i) { const o = g.s.own[i]; return !!o && this.set(i).every((j) => g.s.own[j] === o); },
  rent(g, i) { const s = g.s, q = TOWN[i]; if (q.k === 'tram') return 25 * 2 ** (this.set(i).filter((j) => s.own[j] === s.own[i]).length - 1); const u = s.up[i] || 0; return q.rent[u] * (u === 0 && this.full(g, i) ? 2 : 1); },
  worth: ({ s }, id) => s.cash[id] + Object.keys(s.own).filter((i) => s.own[i] === id).reduce((n, i) => n + TOWN[i].price + (s.up[i] || 0) * (TOWN[i].build || 0), 0),
  buildable(g, id) { const s = g.s; return Object.keys(s.own).map(Number).filter((i) => s.own[i] === id && TOWN[i].k === 'lot' && this.full(g, i) && (s.up[i] || 0) < 5 && s.cash[id] >= TOWN[i].build && this.set(i).every((j) => (s.up[j] || 0) >= (s.up[i] || 0))); },
  pay(g, id, n, to) {
    const s = g.s;
    // Short of cash: the bank buys back buildings, then lots, at half price.
    while (s.cash[id] < n) {
      const mine = Object.keys(s.own).filter((i) => s.own[i] === id), built = mine.filter((i) => s.up[i]).sort((a, b) => TOWN[a].build - TOWN[b].build);
      if (built.length) { s.up[built[0]]--; s.cash[id] += TOWN[built[0]].build / 2; }
      else if (mine.length) { const i = mine.sort((a, b) => TOWN[a].price - TOWN[b].price)[0]; delete s.own[i]; s.cash[id] += TOWN[i].price / 2; s.msg += ` ${g.name(id)} had to sell ${TOWN[i].name}.`; }
      else break;
    }
    const paid = Math.min(n, s.cash[id]); s.cash[id] -= paid; if (to) s.cash[to] += paid;
    if (paid < n) { s.out.push(id); s.msg = `${g.name(id)} is broke and out!`; g.fx('bad'); return false; }
    return true;
  },
  action(g, pid, a) {
    const s = g.s, q = TOWN[s.pos[pid]];
    if (pid !== s.turn) return;
    if (s.phase === 'roll' && (a.t === 'roll' || a.t === 'bail')) {
      if (a.t === 'bail') { if (!s.jail[pid] || s.cash[pid] < 50) return; s.cash[pid] -= 50; s.jail[pid] = 0; }
      s.dice = [1 + rnd(6), 1 + rnd(6)]; s.rolls++; s.msg = ''; g.fx('dice');
      const dbl = s.dice[0] === s.dice[1]; s.doubles = dbl ? s.doubles + 1 : 0;
      if (s.jail[pid]) { if (dbl) { s.jail[pid] = 0; s.doubles = 0; } else { s.jail[pid]--; s.msg = s.jail[pid] ? `${g.name(pid)} stays in detention` : `${g.name(pid)} is free next turn`; s.phase = 'pause'; return g.timer(1.8, false); } }
      if (s.doubles === 3) { this.toJail(g, pid); s.phase = 'pause'; return g.timer(2, false); }
      s.left = s.dice[0] + s.dice[1]; s.phase = 'walk'; return g.timer(0.9, false);
    }
    const i = s.pos[pid];
    if (s.phase === 'buy' && a.t === 'buy' && s.cash[pid] >= q.price) { s.cash[pid] -= q.price; s.own[i] = pid; s.msg = `${g.name(pid)} bought ${q.name}`; g.fx('good'); return this.toBuild(g); }
    if (s.phase === 'take' && a.t === 'buy' && s.cash[pid] >= q.price * 2) { s.cash[pid] -= q.price * 2; s.cash[s.own[i]] += q.price * 2; s.msg = `${g.name(pid)} took over ${q.name} from ${g.name(s.own[i])}`; s.own[i] = pid; g.fx('hit'); return this.toBuild(g); }
    if ((s.phase === 'buy' || s.phase === 'take') && a.t === 'no') return this.toBuild(g);
    if (s.phase === 'build' && a.t === 'up' && this.buildable(g, pid).includes(a.i)) { s.cash[pid] -= TOWN[a.i].build; s.up[a.i] = (s.up[a.i] || 0) + 1; g.fx('drop'); g.bump(); if (!this.buildable(g, pid).length) this.nextTurn(g); return; }
    if (s.phase === 'build' && a.t === 'end') this.nextTurn(g);
  },
  toJail(g, id) { const s = g.s; s.pos[id] = 7; s.jail[id] = 2; s.doubles = 0; s.msg = `${g.name(id)} goes to detention`; g.fx('bad'); },
  toBuild(g) { const s = g.s; if (this.buildable(g, s.turn).length) { s.phase = 'build'; return g.timer(35); } s.phase = 'pause'; g.timer(1.6, false); },
  land(g) {
    const s = g.s, id = s.turn, i = s.pos[id], q = TOWN[i];
    if (q.k === 'bust') this.toJail(g, id);
    else if (q.k === 'luck') {
      const [text, n, how] = pick(LUCK); s.msg = `${g.name(id)}: ${text}${how || !n ? '' : ` (${n > 0 ? '+' : '\u2212'}$${Math.abs(n)})`}`; g.fx(n >= 0 && how !== 'jail' ? 'good' : 'bad');
      if (how === 'jail') this.toJail(g, id);
      else if (how === 'go') { s.pos[id] = 0; s.cash[id] += 200; }
      else if (how === 'all') { for (const o of g.ids) if (o !== id && !s.out.includes(o) && !s.out.includes(id)) { if (n > 0) this.pay(g, o, n, id); else this.pay(g, id, -n, o); } }
      else if (n > 0) s.cash[id] += n; else this.pay(g, id, -n);
    } else if (q.price && !s.own[i]) { if (s.cash[id] >= q.price) { s.phase = 'buy'; return g.timer(25); } s.msg = `${q.name} costs too much for ${g.name(id)}`; }
    else if (q.price && s.own[i] !== id) {
      const n = this.rent(g, i), o = s.own[i]; s.msg = `${g.name(id)} pays ${g.name(o)} $${n} rent`; g.fx('hit');
      if (this.pay(g, id, n, o) && s.own[i] && s.own[i] !== id && !s.up[i] && s.cash[id] >= q.price * 2) { s.phase = 'take'; return g.timer(20); }
    }
    if (s.out.includes(id)) { for (const k of Object.keys(s.own)) if (s.own[k] === id) { delete s.own[k]; delete s.up[k]; } s.phase = 'pause'; return g.timer(2.2, false); }
    this.toBuild(g);
  },
  nextTurn(g) {
    const s = g.s, was = s.turn, alive = g.ids.filter((id) => !s.out.includes(id));
    if (alive.length < 2) { s.phase = 'end'; return g.timer(1.5, false); }
    if (!(s.doubles && !s.jail[was] && alive.includes(was))) { s.doubles = 0; s.turn = g.next(was, (id) => !s.out.includes(id)); if (g.ids.indexOf(s.turn) <= g.ids.indexOf(was)) s.round++; }
    if (s.round > g.opt.rounds) { s.phase = 'end'; return g.timer(1.5, false); }
    s.phase = 'roll'; g.timer(25);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(Object.fromEntries(g.ids.map((id) => [id, s.out.includes(id) ? 0 : this.worth(g, id)])), { unit: 'net worth' });
    if (s.phase === 'roll') return this.action(g, s.turn, { t: 'roll' });
    if (s.phase === 'walk') {
      if (s.left > 0) { s.left--; s.pos[s.turn] = (s.pos[s.turn] + 1) % TOWN.length; if (!s.pos[s.turn]) { s.cash[s.turn] += 200; g.fx('good'); } else g.fx('step'); return g.timer(0.18, false); }
      return this.land(g);
    }
    if (s.phase === 'buy' || s.phase === 'take') return this.toBuild(g);
    this.nextTurn(g);
  },
  view(g, pid) {
    const s = g.s, i = s.pos[s.turn];
    return { phase: s.phase, turn: s.turn, pos: s.pos, own: s.own, up: s.up, cash: s.cash, jail: s.jail, out: s.out, dice: s.dice, rolls: s.rolls, msg: s.msg, round: Math.min(s.round, g.opt.rounds), rounds: g.opt.rounds, here: i, build: pid === s.turn && s.phase === 'build' ? this.buildable(g, pid) : [], rents: Object.fromEntries(Object.keys(s.own).map((k) => [k, this.rent(g, +k)])), badges: Object.fromEntries(g.ids.map((id) => [id, s.out.includes(id) ? 'out' : `$${s.cash[id]}`])) };
  },
};

// ---------- Rail Rush ----------
const PAINT = [...'rygbop'];
const DIST = CITIES.map((_, i) => CITIES.map((__, j) => (i === j ? 0 : 99)));
for (const { a, b, n } of ROUTES) DIST[a][b] = DIST[b][a] = n;
for (let k = 0; k < CITIES.length; k++) for (let i = 0; i < CITIES.length; i++) for (let j = 0; j < CITIES.length; j++) DIST[i][j] = Math.min(DIST[i][j], DIST[i][k] + DIST[k][j]);
const TRIPS = CITIES.flatMap((_, a) => CITIES.map((__, b) => ({ a, b, n: DIST[a][b] })).filter((t) => t.b > a && t.n >= 5 && t.n <= 13));
export const rail = {
  setup(g) {
    const s = (g.s = { own: {}, hand: {}, trips: {}, cars: g.zero(g.ids.length > 3 ? 18 : 25), score: g.zero(), phase: 'trips', ok: [], turn: g.ids[0], drew: 0, round: 1, msg: '' });
    s.deck = shuffle([...PAINT.flatMap((c) => Array(12).fill(c)), ...Array(14).fill('*')]); s.pile = []; s.tix = shuffle(TRIPS);
    s.row = s.deck.splice(0, 5);
    for (const id of g.ids) { s.hand[id] = Object.fromEntries([...PAINT, '*'].map((c) => [c, 0])); for (const c of s.deck.splice(0, 4)) s.hand[id][c]++; s.trips[id] = s.tix.splice(0, 3); }
    g.timer(45);
  },
  waiting: ({ s }) => (s.phase === 'end' ? null : s.phase === 'trips' ? Object.keys(s.trips).filter((id) => !s.ok.includes(id)) : [s.turn]),
  top({ s }) { if (!s.deck.length) { s.deck = shuffle(s.pile); s.pile = []; } return s.deck.pop(); },
  // Which colors could pay for this route.
  ways({ s }, id, i) { const q = ROUTES[i], h = s.hand[id]; if (s.own[i] || s.cars[id] < q.n) return []; return (q.c === 'x' ? PAINT : [q.c]).filter((c) => h[c] + h['*'] >= q.n && (h[c] > 0 || h['*'] >= q.n)); },
  linked({ s }, id, a, b) { const seen = new Set([a]), todo = [a]; while (todo.length) { const c = todo.pop(); ROUTES.forEach((q, i) => { if (s.own[i] === id) for (const [x, y] of [[q.a, q.b], [q.b, q.a]]) if (x === c && !seen.has(y)) { seen.add(y); todo.push(y); } }); } return seen.has(b); },
  action(g, pid, a) {
    const s = g.s;
    if (s.phase === 'trips') {
      if (s.ok.includes(pid)) return;
      if (a.t === 'toss' && int(a.i, s.trips[pid].length) && s.trips[pid].length > 2) s.trips[pid].splice(a.i, 1);
      if (a.t === 'ok') s.ok.push(pid);
      return;
    }
    if (pid !== s.turn || s.phase === 'end') return;
    if (s.phase === 'keep') { if (a.t === 'keep' && int(a.i, 3)) { const two = s.trips[pid].splice(-2); s.trips[pid].push(...(a.i === 2 ? two : [two[a.i]])); this.nextTurn(g); } return; }
    if (a.t === 'draw' || (a.t === 'row' && int(a.i, 5) && s.row[a.i])) {
      let c;
      if (a.t === 'draw') { c = this.top(g); if (!c) return; } else {
        c = s.row[a.i]; if (c === '*' && s.drew) return;
        s.row[a.i] = this.top(g) ?? null;
        if (s.row.filter((x) => x === '*').length >= 3 && s.deck.length > 5) { s.pile.push(...s.row.filter(Boolean)); s.row = range(5).map(() => this.top(g) ?? null); }
      }
      s.hand[pid][c]++; g.fx('flip'); s.drew += a.t === 'row' && c === '*' ? 2 : 1; s.msg = '';
      if (s.drew >= 2) this.nextTurn(g); else g.timer(30);
    } else if (a.t === 'lay' && !s.drew && int(a.i, ROUTES.length) && this.ways(g, pid, a.i).includes(a.c)) {
      const q = ROUTES[a.i], h = s.hand[pid], own = Math.min(h[a.c], q.n);
      h[a.c] -= own; h['*'] -= q.n - own; s.pile.push(...Array(own).fill(a.c), ...Array(q.n - own).fill('*'));
      s.own[a.i] = pid; s.cars[pid] -= q.n; s.score[pid] += TRACK[q.n]; s.msg = `${g.name(pid)} joined ${CITIES[q.a][0]} and ${CITIES[q.b][0]}`; g.fx('good'); this.nextTurn(g);
    } else if (a.t === 'more' && !s.drew && s.tix.length >= 2) { s.trips[pid].push(...s.tix.splice(0, 2)); s.phase = 'keep'; g.fx('flip'); g.timer(30); }
  },
  nextTurn(g) {
    const s = g.s; s.drew = 0; s.phase = 'play';
    if (s.lastTurns != null && --s.lastTurns < 0) { s.phase = 'end'; return g.timer(2, false); }
    if (s.lastTurns == null && (s.cars[s.turn] <= 2 || Object.keys(s.own).length === ROUTES.length)) { s.lastTurns = g.ids.length - 1; s.msg = 'Last turn for everyone!'; g.fx('call'); }
    s.turn = g.next(s.turn); if (s.turn === g.ids[0] && ++s.round > 45) { s.phase = 'end'; return g.timer(2, false); }
    g.timer(60);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'trips') { s.phase = 'play'; return g.timer(60); }
    if (s.phase === 'keep') return this.action(g, s.turn, { t: 'keep', i: 0 });
    if (s.phase === 'end') {
      const done = {};
      for (const id of g.ids) { done[id] = 0; for (const t of s.trips[id]) { const ok = this.linked(g, id, t.a, t.b); s.score[id] += ok ? t.n : -t.n; done[id] += ok; } }
      const best = g.ids.reduce((a, b) => (done[b] > done[a] ? b : a));
      const top = Math.max(...Object.values(s.score));
      return g.finish(s.score, { winners: g.ids.filter((id) => s.score[id] === top), note: done[best] ? `${g.name(best)} finished ${done[best]} trips` : '' });
    }
    const before = s.turn; this.action(g, before, { t: 'draw' });
    if (s.turn === before && s.phase === 'play') { if (s.drew < 2) this.nextTurn(g); }
  },
  view(g, pid) {
    const s = g.s, me = pid === s.turn && s.phase === 'play' && !s.drew;
    return { phase: s.phase, turn: s.turn, own: s.own, row: s.row, deck: s.deck.length + s.pile.length, drew: s.drew, cars: s.cars, msg: s.msg, last: s.lastTurns ?? null, ok: pid ? s.ok.includes(pid) : true, tix: s.tix.length, hand: pid ? s.hand[pid] : null, trips: pid ? s.trips[pid].map((t) => ({ ...t, done: this.linked(g, pid, t.a, t.b) })) : [], can: me ? Object.fromEntries(ROUTES.map((_, i) => [i, this.ways(g, pid, i)]).filter(([, w]) => w.length)) : {}, badges: s.score };
  },
};

// ---------- Gem Market ----------
const GEM = [...'wbgrk']; // pearl, sapphire, emerald, ruby, onyx
const SHAPES = [
  [[0, [0, 1, 1, 1, 1]], [0, [0, 1, 2, 1, 1]], [0, [0, 2, 2, 0, 1]], [0, [1, 3, 1, 0, 0]], [0, [0, 0, 2, 1, 0]], [0, [0, 2, 0, 0, 2]], [0, [0, 0, 0, 3, 0]], [1, [0, 0, 4, 0, 0]]],
  [[1, [3, 2, 2, 0, 0]], [1, [2, 0, 3, 3, 0]], [2, [0, 1, 4, 2, 0]], [2, [0, 0, 5, 3, 0]], [2, [0, 5, 0, 0, 0]], [3, [6, 0, 0, 0, 0]]],
  [[3, [0, 3, 3, 5, 3]], [4, [0, 7, 0, 0, 0]], [4, [3, 6, 3, 0, 0]], [5, [3, 7, 0, 0, 0]]]];
const cardsOf = (tier) => SHAPES[tier].flatMap(([p, cost], k) => GEM.map((c, i) => ({ id: `${tier}${k}${c}`, tier, c, p, cost: Object.fromEntries(cost.map((n, j) => [GEM[(i + j) % 5], n]).filter(([, n]) => n)) })));
export const gems = {
  setup(g) {
    const n = g.ids.length, s = (g.s = { deck: [0, 1, 2].map((t) => shuffle(cardsOf(t))), bank: { ...Object.fromEntries(GEM.map((c) => [c, n === 2 ? 4 : n === 3 ? 5 : 7])), '*': 5 }, has: {}, own: {}, held: {}, guests: {}, turn: g.ids[0], phase: 'play', round: 1, msg: '' });
    s.row = s.deck.map((d) => d.splice(0, 4));
    s.nobles = shuffle(range(10)).slice(0, n + 1).map((k) => ({ id: k, need: Object.fromEntries((k < 5 ? [0, 1, 2] : [0, 1]).map((j) => [GEM[(k + j) % 5], k < 5 ? 3 : 4])) }));
    for (const id of g.ids) { s.has[id] = Object.fromEntries([...GEM, '*'].map((c) => [c, 0])); s.own[id] = []; s.held[id] = []; s.guests[id] = 0; }
    g.timer(60);
  },
  waiting: ({ s }) => (s.phase === 'end' ? null : [s.turn]),
  bonus: ({ s }, id) => Object.fromEntries(GEM.map((c) => [c, s.own[id].filter((x) => x.c === c).length])),
  points: ({ s }, id) => s.own[id].reduce((n, x) => n + x.p, 0) + 3 * s.guests[id],
  short(g, id, card) { const b = this.bonus(g, id); return GEM.reduce((n, c) => n + Math.max(0, (card.cost[c] || 0) - b[c] - g.s.has[id][c]), 0); },
  find: ({ s }, id, cid) => s.row.flat().find((x) => x?.id === cid) || s.held[id].find((x) => x.id === cid),
  refill({ s }, cid) { s.row.forEach((r, t) => { const i = r.findIndex((x) => x?.id === cid); if (i >= 0) r[i] = s.deck[t].pop() ?? null; }); },
  action(g, pid, a) {
    const s = g.s, has = s.has[pid];
    if (pid !== s.turn || s.phase === 'end') return;
    if (s.phase === 'toss') { if (a.t === 'toss' && typeof a.c === 'string' && Object.hasOwn(has, a.c) && has[a.c] > 0) { has[a.c]--; s.bank[a.c]++; if (sum(has) <= 10) this.endTurn(g); } return; }
    if (a.t === 'take') {
      if (!Array.isArray(a.c) || !a.c.length || a.c.length > 3 || !a.c.every((c) => GEM.includes(c) && s.bank[c] > 0)) return;
      const kinds = new Set(a.c).size, free = GEM.filter((c) => s.bank[c] > 0).length, two = a.c.length === 2 && kinds === 1;
      if (two ? s.bank[a.c[0]] < 4 : kinds !== a.c.length || a.c.length < Math.min(3, free)) return;
      for (const c of a.c) { s.bank[c]--; has[c]++; }
      g.fx('flip');
    } else if (a.t === 'hold') {
      const card = s.row.flat().find((x) => x?.id === a.c);
      if (!card || s.held[pid].length >= 3) return;
      s.held[pid].push(card); this.refill(g, card.id); if (s.bank['*']) { s.bank['*']--; has['*']++; } g.fx('drop');
    } else if (a.t === 'buy') {
      const card = this.find(g, pid, a.c);
      if (!card || this.short(g, pid, card) > has['*']) return;
      const b = this.bonus(g, pid);
      for (const c of GEM) { const due = Math.max(0, (card.cost[c] || 0) - b[c]), own = Math.min(due, has[c]); has[c] -= own; s.bank[c] += own; has['*'] -= due - own; s.bank['*'] += due - own; }
      s.own[pid].push(card); s.held[pid] = s.held[pid].filter((x) => x !== card); this.refill(g, card.id); g.fx('good');
      const now = this.bonus(g, pid), i = s.nobles.findIndex((n) => Object.entries(n.need).every(([c, k]) => now[c] >= k));
      if (i >= 0) { s.nobles.splice(i, 1); s.guests[pid]++; s.msg = `A patron visits ${g.name(pid)}: +3`; }
    } else return;
    if (sum(has) > 10) { s.phase = 'toss'; return g.timer(25); }
    this.endTurn(g);
  },
  endTurn(g) {
    const s = g.s;
    if (this.points(g, s.turn) >= g.opt.goal) s.last = true;
    s.turn = g.next(s.turn); s.phase = 'play';
    if (s.turn === g.ids[0] && (s.last || ++s.round > 40)) { s.phase = 'end'; return g.timer(1.5, false); }
    g.timer(60);
  },
  timeout(g) {
    const s = g.s;
    if (s.phase === 'end') return g.finish(Object.fromEntries(g.ids.map((id) => [id, this.points(g, id)])));
    if (s.phase === 'toss') { const h = s.has[s.turn]; while (sum(h) > 10) { const c = pick(Object.keys(h).filter((k) => h[k])); h[c]--; s.bank[c]++; } }
    this.endTurn(g);
  },
  view(g, pid) {
    const s = g.s;
    return { phase: s.phase, turn: s.turn, row: s.row, left: s.deck.map((d) => d.length), bank: s.bank, nobles: s.nobles, has: pid ? s.has[pid] : null, bonus: pid ? this.bonus(g, pid) : null, held: pid ? s.held[pid] : [], can: pid === s.turn && s.phase === 'play' ? [...s.row.flat().filter(Boolean), ...s.held[pid]].filter((x) => this.short(g, pid, x) <= s.has[pid]['*']).map((x) => x.id) : [], others: Object.fromEntries(g.ids.map((id) => [id, { b: this.bonus(g, id), n: sum(s.has[id]), h: s.held[id].length }])), goal: g.opt.goal, last: !!s.last, msg: s.msg, badges: Object.fromEntries(g.ids.map((id) => [id, this.points(g, id)])) };
  },
};
