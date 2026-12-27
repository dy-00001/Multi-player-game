import { h, raw, morph, avatar, randomAvatar, plural, TEAMS } from './kit.js';
import { GAMES, CATS, byId } from '/shared/catalog.js';
import { findGames, LENGTHS, SIZES } from '/shared/find.js';
import { UI, ctx } from './games/index.js';
import { INKS } from './games/quiz.js';
import { cover, hero } from './covers.js';
import { mountDemo } from './demo.js';
import { play, soundOn, toggleSound } from './sound.js';
import { pad } from './pad.js';
import qrcode from '/vendor/qrcode.mjs';

const $ = (s) => document.querySelector(s), app = $('#app'), sheetEl = $('#sheet');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let token = store.get('bt-token');
if (!token) { token = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join(''); store.set('bt-token', token); }
const me = { name: store.get('bt-name') || '', avatar: store.get('bt-avatar') || randomAvatar() };

let R = null;            // latest room snapshot from the server
let ws = null, tries = 0, wanted = null, live = false, retry = null;
let ui = {}, uiKey = '', sheet = null, want = { q: '', n: '', len: '', cat: '' }, joinErr = '', wasMine = false, overKey = null, until = 0, span = 1;
const invited = () => location.pathname.slice(1).match(/^[A-Za-z]{4}$/)?.[0].toUpperCase() ?? null;

// ---------- Connection ----------
function connect(code) {
  wanted = code || '';
  clearTimeout(retry);
  if (ws) { ws.onclose = null; ws.close(); }
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { live = true; tries = 0; ws.send(JSON.stringify({ t: 'hello', token, name: me.name, avatar: me.avatar, code: wanted || undefined })); render(); };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
  ws.onclose = () => { live = false; if (wanted === null) return; retry = setTimeout(() => connect(wanted), Math.min(5000, 400 * 2 ** tries++)); render(); };
}
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const move = (a) => send({ t: 'act', a });
function hangUp(msg = '') { wanted = null; clearTimeout(retry); if (ws) { ws.onclose = null; ws.close(); ws = null; } live = false; R = null; sheet = null; joinErr = msg; history.replaceState(null, '', '/'); render(); }

function receive(m) {
  if (m.t === 'room') {
    R = m; joinErr = ''; wanted = m.code;
    if (invited() !== m.code) history.replaceState(null, '', '/' + m.code);
    const g = m.match, key = g ? `${g.key}:${g.tn}` : '';
    if (key !== uiKey) { const keepInk = g?.game === 'sketch' ? { ink: ui.ink, w: ui.w } : {}; ui = keepInk; uiKey = key; span = Math.max(1, g?.left || 1); }
    until = g?.left ? performance.now() + g.left : 0;
    span = Math.max(span, g?.left || 0);
    const mine = !!g && !g.over && g.playing && !!g.waiting?.includes(m.me);
    if (mine && !wasMine) { play('turn'); if (g.waiting.length === 1) navigator.vibrate?.(60); }
    wasMine = mine;
    if (g?.over && overKey !== g.key) { overKey = g.key; if (g.over.rows.find((r) => r.id === m.me)?.won) { play('win'); confetti(); } else play('reveal'); if (sheet?.k === 'menu') sheet = null; }
    awake(!!g && !g.over);
    render();
  } else if (m.t === 'fx') fx(m);
  else if (m.t === 'err') { if (m.gone) hangUp(m.x); else toast(m.x); }
  else if (m.t === 'bye') hangUp(m.why);
}
function fx(m) {
  if (m.n === 'toast') return toast(m.x);
  if (m.n === 'react') return react(m);
  if (m.n === 'ink') { if (m.by !== R?.me) pad.add(m.k); return; }
  if (m.n === 'inkall') return pad.all(m.ink);
  if (m.n === 'inkclear') return pad.clear();
  play(m.n);
}
let lock = null;
async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { lock.release(); lock = null; } } catch { lock = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wanted && ws?.readyState > 1) connect(wanted); });

// ---------- Little effects ----------
let toastT;
function toast(x) { const t = $('#toast'); t.textContent = x; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function react({ e, by }) {
  const p = R?.members.find((x) => x.id === by), d = document.createElement('div');
  d.className = 'react'; d.style.left = `${12 + Math.random() * 70}%`;
  morph(d, h`<b>${e}</b><small>${p?.name ?? ''}</small>`);
  $('#fx').append(d); setTimeout(() => d.remove(), 2600);
}
function confetti() {
  if (calm.matches) return;
  const f = $('#fx'), c = ['#e8412c', '#ffbe2e', '#1f6fd6', '#1b9e4b', '#ff8fb8', '#fff'];
  for (let i = 0; i < 70; i++) { const b = document.createElement('i'); b.className = 'conf'; b.style.cssText = `left:${Math.random() * 100}%;background:${c[i % 6]};animation-delay:${Math.random() * 0.7}s;animation-duration:${2 + Math.random() * 1.6}s;--x:${Math.random() * 160 - 80}px;border-radius:${i % 3 ? 2 : 50}${i % 3 ? 'px' : '%'}`; f.append(b); setTimeout(() => b.remove(), 4500); }
}

// ---------- Screens ----------
const doo = (x) => h` data-do="${JSON.stringify(x)}"`;
const seatsText = (g) => (g.min === g.max ? `${g.min}` : `${g.min}\u2013${g.max}`);
const box = (g, attrs, extra = '', cls = '') => h`<div class="box ${cls}" data-k="${g.id}" style="--f:${g.color}"><button class="box-b" ${attrs}>${cover(g.id)}<b>${g.name}</b><small>${seatsText(g)} players \u00b7 ${g.mins} min</small></button>${extra}</div>`;
const pickList = (id, label, any, list) => h`<label class="wantf ${want[id] ? 'set' : ''}"><span>${label}</span><select data-want="${id}" id="w-${id}"><option value="">${any}</option>${list.map(([k, l]) => h`<option value="${k}" ${String(want[id]) === String(k) && raw('selected')}>${l}</option>`)}</select></label>`;
// `on` is how many people are at the table, or 0 on the front page.
const sift = (on) => findGames({ ...want, n: want.n === 'us' ? on : Number(want.n) });
const finder = (on, found) => h`<div class="finder" role="search">
    <div class="seek"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><label class="sr" for="w-q">Search games</label><input id="w-q" data-want="q" type="text" inputmode="search" enterkeyhint="search" maxlength="40" placeholder="Search games" value="${want.q}" autocomplete="off" autocapitalize="off" spellcheck="false">${want.q && h`<button class="ic" aria-label="Clear search" ${doo('unseek')}><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`}</div>
    <div class="sel2">${pickList('n', 'Players', 'Any number', [...(on ? [['us', `Us (${on})`]] : []), ...SIZES.map((x) => [x, x])])}${pickList('len', 'Length', 'Any length', Object.entries(LENGTHS).map(([k, v]) => [k, v[0]]))}</div>
    <div class="chips scroll">${[['', 'All games'], ...Object.entries(CATS)].map(([k, l]) => h`<button class="chip ${want.cat === k ? 'sel' : ''}" aria-pressed="${want.cat === k ? 'true' : 'false'}" ${doo({ cat: k })}>${l}</button>`)}</div>
    <p class="found" role="status">${Object.values(want).some(Boolean) && (found ? h`${plural(found, 'game')} <button class="link" ${doo('reset')}>Show all</button>` : h`No games match that. <button class="link" ${doo('reset')}>Show all</button>`)}</p></div>`;
const face = (code, name) => h`<div class="maker"><button type="button" class="face" aria-label="Change your character" ${doo('face')}>${avatar(code)}<span>Shuffle</span></button><div><label for="name">Your name</label><input id="name" name="name" maxlength="16" autocomplete="nickname" placeholder="Nickname" value="${name}"></div></div>`;

function landing() {
  const code = invited();
  return h`<main class="land"><section class="hero">
    <div class="hero-t"><h1>Big Table</h1><p>${code ? h`You\u2019re invited to table <b>${code}</b>` : 'Share a link. Everyone plays from their own phone.'}</p></div>${hero()}</section>
    <section class="door"><form class="enter" data-form="enter">${joinErr && h`<p class="oops" role="alert">${joinErr}</p>`}${face(me.avatar, me.name)}
      ${code ? h`<button class="btn main">Join the table</button><button type="button" class="link" ${doo('fresh')}>Start my own table instead</button>`
        : h`<button class="btn main">Start a table</button><div class="codeline"><label for="code">Have a code?</label><input id="code" name="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD"><button class="btn" name="go" value="join">Join</button></div>`}
    </form></section>
    <section class="shelf"><h2>${GAMES.length} games in the box</h2><p class="lead">Tap one to watch how it\u2019s played.</p>${finder(0, sift(0).length)}<div class="grid">${sift(0).map((g) => box(g, doo({ how: g.id })))}</div>
    <p class="fine">Names, scores and play time are saved to this table\u2019s game log.</p></section></main>`;
}

const topbar = (title) => h`<header class="bar"><b class="logo">${title}</b><button class="ic" aria-label="${soundOn() ? 'Mute' : 'Unmute'}" ${doo('sound')}><svg viewBox="0 0 24 24"><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/>${soundOn() ? raw('<path d="M17 8q4 4 0 8M19.500 5q7 7 0 14"/>') : raw('<path d="M17 9l5 6M22 9l-5 6"/>')}</svg></button><button class="ic" aria-label="Menu" ${doo({ sheet: 'menu' })}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header>`;

function tableScene() {
  const ms = R.members, n = ms.length, many = n > 10;
  return h`<section class="scene ${many ? 'many' : ''}"><div class="oval-t"><button class="mid" ${doo({ sheet: 'invite' })}><small>Table</small><b>${R.code}</b><span>Invite friends</span></button></div>
    ${ms.slice(0, 24).map((m, i) => { const a = Math.PI / 2 + (i / Math.min(24, Math.max(n, 3))) * Math.PI * 2; return h`<div data-k="s${m.id}" class="seat ${m.on ? '' : 'off'}" style="left:${50 + Math.cos(a) * 41}%;top:${50 + Math.sin(a) * 37}%">${avatar(m.avatar)}<b>${m.id === R.me ? 'You' : m.name}</b>${m.id === R.host && h`<i title="Host" class="crown"></i>`}${!!m.pts && h`<small>${m.pts}</small>`}</div>`; })}${n > 24 && h`<p class="more">and ${n - 24} more</p>`}</section>`;
}
function lobby() {
  const host = R.host === R.me, on = R.members.filter((m) => m.on).length, hostName = R.members.find((m) => m.id === R.host)?.name;
  const games = sift(on); if (!want.q) games.sort((a, b) => (R.likes[b.id] || 0) - (R.likes[a.id] || 0));
  return h`${topbar('Big Table')}<main class="lobby">${tableScene()}
    <section class="shelf"><h2>${on < 2 ? 'Get someone else to the table' : host ? 'What are we playing?' : `${hostName} is choosing`}</h2><p class="lead">${on < 2 ? 'Tap the table to share your link. Browse while you wait.' : host ? 'Tap a game to open it. Hearts show what your friends want.' : 'Tap the hearts to say what you\u2019re up for.'}</p>
    ${host && on > 1 && h`<button class="btn" ${doo('surprise')}>Surprise us</button>`}${finder(on, games.length)}
    <div class="grid">${games.map((g) => { const l = R.likes[g.id]; return box(g, host ? doo({ pick: g.id }) : doo({ how: g.id }), h`<button class="heart ${R.mine.includes(g.id) ? 'on' : ''}" aria-label="Vote for ${g.name}" aria-pressed="${R.mine.includes(g.id) ? 'true' : 'false'}" ${doo({ like: g.id })}><svg viewBox="0 0 24 24"><path d="M12 21C4 14 2 11 2 7.500 2 3 8.500 1.500 12 6.500 15.500 1.500 22 3 22 7.500c0 3.500-2 6.500-10 13.500z"/></svg>${l}</button>`, on < g.min || on > g.max ? 'far' : ''); })}</div></section></main>`;
}
function brief() {
  const g = byId[R.picked], host = R.host === R.me, on = R.members.filter((m) => m.on), mine = R.members.find((m) => m.id === R.me), short = g.min - on.length;
  return h`${topbar(g.name)}<main class="brief"><section class="how"><p class="blurb">${g.blurb}</p><div class="demo" data-keep data-k="d-${g.id}" data-demo="${g.id}"></div></section>
    <section class="prep">${(g.opts || []).map((o) => h`<fieldset ${!host && raw('disabled')}><legend>${o.label}</legend><div class="chips">${o.choices.map(([v, l]) => h`<button class="chip ${R.opt[o.id] === v ? 'sel' : ''}" ${doo({ opt: [o.id, v] })}>${l}</button>`)}</div></fieldset>`)}
    <div class="crowd">${on.map((m) => h`<span data-k="${m.id}" class="${m.ready || m.id === R.host ? 'rdy' : ''}">${avatar(m.avatar)}<b>${m.id === R.me ? 'You' : m.name}</b></span>`)}</div>
    ${on.length > g.max && h`<p class="lead">${g.name} seats ${g.max}. ${plural(on.length - g.max, 'person', 'people')} will watch and get first pick next time.</p>`}</section></main>
    <footer class="dock">${host ? h`<button class="btn" ${doo('back')}>Other games</button><button class="btn main" ${short > 0 ? raw('disabled') : doo('start')}>${short > 0 ? `Need ${short} more` : 'Start'}</button>` : h`<button class="btn main ${mine.ready ? 'done' : ''}" ${doo('ready')}>${mine.ready ? 'You\u2019re ready' : 'I get it. Ready!'}</button>`}</footer>`;
}
const REACT = ['😂', '👏', '🔥', '😱', '❤️', '🙈'];
function match() {
  const m = R.match, g = byId[m.game], c = ctx({ me: R.me, ...m, ui }, avatar), badges = m.v.badges || {}, on = new Set(R.members.filter((x) => x.on).map((x) => x.id));
  const solo = m.waiting?.length === 1;
  return h`<header class="bar"><b class="logo">${g.name}</b><button class="ic" aria-label="How to play" ${doo({ how: g.id })}>?</button><button class="ic" aria-label="Menu" ${doo({ sheet: 'menu' })}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header>
    <div class="clock ${m.left ? '' : 'nil'}" data-k="clock"><i data-keep id="tick"></i></div>
    <div class="strip scroll st-${g.id}" data-k="strip">${m.players.map((p) => h`<div data-k="${p.id}" class="pl ${m.waiting?.includes(p.id) ? (solo ? 'turn' : 'busy') : ''} ${on.has(p.id) ? '' : 'off'} ${m.team[p.id] !== undefined ? 'tm' + m.team[p.id] : ''}">${avatar(p.avatar)}<b>${p.id === R.me ? 'You' : p.name}</b>${badges[p.id] !== undefined && h`<small>${badges[p.id]}</small>`}</div>`)}</div>
    <main class="stage g-${g.id}" data-k="stage-${m.key}">${!m.playing && h`<p class="watch">You\u2019re watching. You\u2019ll be in the next game.</p>`}${UI[g.id].render(c)}</main>
    ${m.over ? results(m, g) : h`<div class="reacts" data-k="reacts">${REACT.map((e) => h`<button aria-label="React ${e}" ${doo({ react: e })}>${e}</button>`)}</div>`}`;
}
function results(m, g) {
  const { rows, unit, note } = m.over, who = (id) => m.players.find((p) => p.id === id), nm = (id) => (id === R.me ? 'You' : who(id).name), won = rows.filter((r) => r.won), team = won[0] && won[0].team !== null ? won[0].team : null, solo = !['win', 'rank'].includes(unit);
  const title = !won.length ? 'It\u2019s a draw' : team !== null ? m.players.length > 2 ? `${(g.sides || TEAMS)[team]} team wins!` : `${nm(won[0].id)} win${won[0].id === R.me ? '' : 's'}!` : won.length > 3 ? `${won.length} winners!` : `${won.map((r) => nm(r.id)).join(' & ')} win${won.length > 1 || won[0].id === R.me ? '' : 's'}!`;
  const night = R.members.filter((x) => x.games).sort((a, b) => b.pts - a.pts).slice(0, 8);
  return h`<section class="over" data-k="over" role="dialog" aria-label="Results"><div class="over-in"><div class="champ">${(won.length ? won : rows).slice(0, 5).map((r) => avatar(who(r.id).avatar))}</div><h2>${title}</h2>${note && h`<p class="lead">${note}</p>`}
    <ol class="ranks">${rows.slice(0, 12).map((r) => h`<li class="${r.id === R.me ? 'me' : ''} ${r.won ? 'won' : ''}"><i>${r.place}</i>${avatar(who(r.id).avatar)}<b>${nm(r.id)}</b>${solo && h`<span>${r.score} ${unit}</span>`}${!solo && r.won && h`<span>winner</span>`}</li>`)}</ol>
    ${R.played > 1 && night.length > 1 && h`<h3>Tonight so far</h3><div class="night">${night.map((x) => h`<span>${avatar(x.avatar)}<b>${x.pts}</b><small>${x.id === R.me ? 'You' : x.name}</small></span>`)}</div>`}
    <div class="end">${R.host === R.me ? h`<button class="btn" ${doo('end')}>Pick another</button><button class="btn main" ${doo('again')}>Play again</button>` : h`<p class="lead">${R.members.find((x) => x.id === R.host)?.name} picks what\u2019s next.</p>`}</div>
    <div class="reacts in">${REACT.map((e) => h`<button aria-label="React ${e}" ${doo({ react: e })}>${e}</button>`)}</div></div></section>`;
}

function sheets() {
  if (!sheet) return '';
  const wrap = (title, body) => h`<div class="veil" ${doo('close')}></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="ic" aria-label="Close" ${doo('close')}><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>${body}</section>`;
  if (sheet.k === 'how') { const g = byId[sheet.g]; return wrap(g.name, h`<p class="blurb">${g.blurb}</p><div class="demo" data-keep data-k="s-${g.id}" data-demo="${g.id}" style="--f:${g.color}"></div>${!R && h`<button class="btn main wide" ${doo('close')}>Got it</button>`}`); }
  if (!R) return '';
  if (sheet.k === 'invite') {
    const url = `${location.origin}/${R.code}`, q = qrcode(0, 'M'); q.addData(url); q.make();
    const N = q.getModuleCount(); let d = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return wrap('Pull up more chairs', h`<div class="inv"><svg class="qr" viewBox="-2 -2 ${N + 4} ${N + 4}" role="img" aria-label="QR code for this table"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/><path d="${d}" fill="#2a1533"/></svg><p>In the room? Point a camera at this.<br>Far away? Send the link.</p><output class="url">${url.replace(/^https?:\/\//, '')}</output><button class="btn main wide" ${doo('share')}>Send the link</button></div>`);
  }
  if (sheet.k === 'me') return wrap('Your character', h`<form data-form="me">${face(me.avatar, me.name)}<button class="btn main wide">Save</button></form>`);
  const host = R.host === R.me, busy = R.match && !R.match.over;
  return wrap('Menu', h`<div class="menu"><button ${doo({ sheet: 'invite' })}>Invite friends</button><button ${doo({ sheet: 'me' })}>Change my name or character</button><button ${doo('sound')}>${soundOn() ? 'Turn sound off' : 'Turn sound on'}</button>${host && busy ? h`<button class="red" ${doo('end')}>End this game for everyone</button>` : ''}<button class="red" ${doo('leave')}>Leave the table</button></div>
    ${host && R.members.length > 1 ? h`<h3>People</h3><ul class="ppl">${R.members.filter((m) => m.id !== R.me).map((m) => h`<li>${avatar(m.avatar)}<b>${m.name}</b>${m.on && h`<button class="chip" ${doo({ host: m.id })}>Make host</button>`}<button class="chip" ${doo({ kick: m.id })}>Remove</button></li>`)}</ul>` : ''}`);
}

function render() {
  const g = R?.match?.game || R?.picked;
  document.body.style.setProperty('--f', g ? byId[g].color : '#ffbe2e');
  document.body.className = `${g ? 'in-game' : ''} ${R ? 'seated' : ''} ${R && !live ? 'lost' : ''}`;
  $('meta[name=theme-color]').content = g ? byId[g].color : '#ffbe2e';
  const name = !R ? (wanted !== null && !joinErr ? 'boot' : 'land') : R.match ? 'match' : R.picked ? 'brief' : 'lobby';
  if (app.dataset.s !== name) { app.innerHTML = ''; app.dataset.s = name; scrollTo(0, 0); }
  morph(app, { boot: () => h`<p class="boot">Finding your seat\u2026</p>`, land: landing, match, brief, lobby }[name]());
  morph(sheetEl, sheets());
  document.querySelectorAll('[data-demo]').forEach(mountDemo);
  const m = R?.match;
  pad.sync(m?.game === 'sketch' && !m.over && m.v.who === R.me && m.v.phase === 'draw' ? { c: ui.ink || INKS[0], w: ui.w || 8 } : null, move);
  app.querySelector('.strip .turn')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
}

// ---------- Input ----------
const cmd = {
  face() { const n = document.querySelector('#sheet #name, #app #name')?.value; if (n !== undefined) me.name = n; me.avatar = randomAvatar(); play('flip'); render(); },
  fresh() { joinErr = ''; history.replaceState(null, '', '/'); render(); },
  sound() { toggleSound(); play('good'); render(); },
  close() { sheet = null; render(); },
  unseek() { want.q = ''; syncWant(); render(); $('#w-q').focus(); },
  reset() { want = { q: '', n: '', len: '', cat: '' }; render(); syncWant(); },
  surprise() { const n = R.members.filter((m) => m.on).length, ok = GAMES.filter((g) => n >= g.min && n <= g.max), top = Math.max(0, ...ok.map((g) => R.likes[g.id] || 0)), pool = ok.filter((g) => (R.likes[g.id] || 0) === top); if (pool.length) send({ t: 'pick', g: pool[Math.floor(Math.random() * pool.length)].id }); },
  back: () => send({ t: 'pick', g: null }), start: () => send({ t: 'start' }), ready: () => send({ t: 'ready' }), again: () => send({ t: 'again' }), end() { sheet = null; send({ t: 'end' }); render(); },
  leave() { send({ t: 'leave' }); setTimeout(() => hangUp(), 60); },
  async share() {
    const url = `${location.origin}/${R.code}`;
    if (navigator.share) { try { return await navigator.share({ title: 'Big Table', text: `Come play! Table ${R.code}`, url }); } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast('Link copied. Paste it anywhere.');
  },
};
const cmdObj = { cat(k) { want.cat = k; render(); }, how(g) { sheet = { k: 'how', g }; render(); }, sheet(k) { sheet = { k }; render(); }, pick: (g) => { scrollTo(0, 0); send({ t: 'pick', g }); }, like: (g) => send({ t: 'like', g }), react: (e) => send({ t: 'react', e }), opt: ([k, v]) => send({ t: 'opt', k, v }), host(p) { sheet = null; send({ t: 'host', p }); render(); }, kick: (p) => send({ t: 'kick', p }) };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a],[data-u],[data-do]');
  if (!b || b.disabled || b.closest('.d-stage')) return;
  if (b.dataset.a) { play('tap'); return move(JSON.parse(b.dataset.a)); }
  if (b.dataset.u) { Object.assign(ui, JSON.parse(b.dataset.u)); play('tap'); return render(); }
  const x = JSON.parse(b.dataset.do);
  if (typeof x === 'string') cmd[x]?.(); else for (const k in x) cmdObj[k]?.(x[k]);
});
// The browser keeps its own idea of what is typed or picked, so set it by hand after clearing.
function syncWant() { for (const el of document.querySelectorAll('[data-want]')) el.value = want[el.dataset.want]; }
for (const ev of ['input', 'change']) document.addEventListener(ev, (e) => { const k = e.target.dataset?.want; if (!k || want[k] === e.target.value) return; want[k] = e.target.value; render(); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, data = new FormData(f, e.submitter);
  if (f.dataset.f) { const text = String(data.get('text') || '').trim(); if (text) { move({ t: f.dataset.f, text }); f.querySelector('input').value = ''; } return; }
  const name = String(data.get('name') || '').trim();
  if (!name) { toast('Pick a name first'); return f.querySelector('#name').focus(); }
  me.name = name; store.set('bt-name', name); store.set('bt-avatar', me.avatar);
  if (f.dataset.form === 'me') { send({ t: 'profile', ...me }); sheet = null; return render(); }
  const typed = String(data.get('code') || '').trim().toUpperCase();
  if (data.get('go') === 'join' && !/^[A-Z]{4}$/.test(typed)) { joinErr = 'Codes are four letters.'; return render(); }
  joinErr = ''; connect(invited() || (/^[A-Z]{4}$/.test(typed) ? typed : null)); render();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet) cmd.close(); if (e.key === 'Enter' && e.target.id === 'w-q') e.target.blur(); });
// Tug of war: count every finger, send in small batches.
let taps = 0;
document.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-tap]'); if (!b || b.disabled || b.closest('.d-stage')) return; taps++; play('step'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
document.addEventListener('keyup', (e) => { if (e.key === ' ' && e.target.closest?.('[data-tap]')) taps++; });
setInterval(() => { if (taps) { move({ t: 'tap', n: Math.min(taps, 12) }); taps = 0; } }, 120);
setInterval(() => { const t = $('#tick'); if (!t || !until) return; const left = Math.max(0, until - performance.now()); t.style.transform = `scaleX(${left / span})`; t.className = left < 5000 ? 'low' : ''; }, 100);

// Someone who has played before and opens a link goes straight in.
if (invited() && me.name) connect(invited());
render();
