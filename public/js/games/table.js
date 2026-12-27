import { h, act, set, raw, range, say, die, avatar, plural } from '../kit.js';
import { card } from './strategy.js';

const keys = (o) => Object.keys(o || {});
const down = (k) => h`<span class="pc down" data-k="${k}"></span>`;
const flipSel = (list, x, max = 99) => (list.includes(x) ? list.filter((y) => y !== x) : list.length < max ? [...list, x] : list);

// ---------- Hold'em ----------
const holdem = (c) => {
  const { v, ui, me } = c, mine = c.myTurn, chips = v.chips[me] ?? 0, room = chips - v.due, lo = Math.min(v.min, room), show = v.phase === 'show', won = keys(v.pots);
  const n = Math.min(room, Math.max(lo, ui.n ?? lo)), half = Math.max(lo, Math.round(v.pot / 20) * 10);
  return h`${say(show ? h`${won.map((id) => `${c.does(id, 'wins', 'win')} ${v.pots[id]}`).join(', ')}${v.shown[won[0]] ? ` with ${v.shown[won[0]].toLowerCase()}` : ''}` : v.phase === 'end' ? 'Cashing out!' : mine ? (v.due ? `${v.due} to stay in.` : 'Nobody has bet. Check or raise.') : v.phase === 'bet' ? `${c.does(v.turn, 'is', 'are')} thinking` : 'Next card', mine && 'you')}
  <div class="felt"><div class="pk-b">${range(5).map((i) => (v.board[i] ? card(v.board[i]) : h`<span class="pc slot" data-k="s${i}"></span>`))}</div><p>Pot <b>${v.pot}</b></p><small>Hand ${v.hands} of ${v.of}. Blinds ${v.blind} and ${v.blind * 2}</small></div>
  <div class="pk-p">${c.players.filter((p) => p.id !== me || !c.playing).map((p) => h`<div class="${v.turn === p.id && v.phase === 'bet' ? 'on' : ''} ${v.fold[p.id] || !v.inn.includes(p.id) ? 'gone' : ''}">${avatar(p.avatar)}<b>${p.name}${v.dealer === p.id ? h`<i>D</i>` : ''}</b>${v.cards?.[p.id] ? h`<span>${v.cards[p.id].map((x) => card(x, 'mini'))}</span><small>${v.shown[p.id]}</small>` : h`<small>${!v.inn.includes(p.id) ? 'out' : v.note[p.id] || (v.fold[p.id] ? 'folds' : '\u2026')}</small>${v.bet[p.id] ? h`<em>${v.bet[p.id]}</em>` : ''}`}</div>`)}</div>
  ${v.hand.length ? h`<div class="pk-me ${v.fold[me] ? 'gone' : ''}">${v.hand.map((x) => card(x, 'big'))}<div>${v.name && h`<b>${v.name}</b>`}<span>${chips} chips${v.dealer === me ? ', dealer' : ''}</span>${v.bet[me] ? h`<em>${v.bet[me]} in</em>` : ''}</div></div>` : ''}
  ${mine ? h`<div class="acts">${room > 0 ? h`<div class="row pk-r"><button class="chip" aria-label="Less" ${n > lo ? set({ n: Math.max(lo, n - 2 * v.blind) }) : ''}>\u2212</button><b class="num">${n}</b><button class="chip" aria-label="More" ${n < room ? set({ n: Math.min(room, n + 2 * v.blind) }) : ''}>+</button><button class="chip" ${set({ n: Math.min(room, half) })}>Half pot</button><button class="chip" ${set({ n: room })}>All in</button></div>` : ''}
    <div class="row">${v.due ? h`<button class="btn hot" ${act({ t: 'fold' })}>Fold</button>` : ''}<button class="btn" ${act({ t: 'call' })}>${v.due ? `Call ${v.due}` : 'Check'}</button>${room > 0 ? h`<button class="btn sun" ${act({ t: 'raise', n })}>Raise ${n}</button>` : ''}</div></div>` : ''}`;
};
const PK = (o = {}) => ({ phase: 'bet', turn: 'a', board: [], hand: ['Ah', 'Kh'], bet: { a: 0, b: 40, c: 0, d: 0 }, chips: { a: 980, b: 900, c: 1000, d: 960 }, pot: 90, dealer: 'd', note: { b: 'raises 20', c: 'folds' }, fold: { c: true }, inn: ['a', 'b', 'c', 'd'], due: 40, min: 20, blind: 10, hands: 3, of: 12, name: '', pots: null, shown: null, cards: null, ...o });

// ---------- Twenty-One ----------
const twentyone = (c) => {
  const { v, me } = c, H = v.hands[me], can = c.myTurn, res = (n) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : 'even');
  return h`${say(v.phase === 'bet' ? (can ? 'Place your bet.' : 'Waiting for bets') : v.phase === 'play' ? (can ? `You have ${H.n}. Hit or stay?` : H && H.n > 21 ? 'Bust! Over 21.' : 'Waiting for the others') : v.phase === 'house' ? 'The dealer draws to 17' : v.phase === 'pay' ? (v.hn > 21 ? 'The dealer went bust!' : `The dealer has ${v.hn}`) : 'Cashing out!', can && 'you')}
  <div class="felt"><small>Dealer</small><div class="pk-b">${v.house.length ? v.house.map((x, i) => (x ? card(x, '', '', `h${i}${x}`) : down('hd'))) : [0, 1].map((i) => h`<span class="pc slot" data-k="s${i}"></span>`)}</div><small>Round ${v.round} of ${v.rounds}</small></div>
  <div class="pk-p">${c.players.filter((p) => p.id !== me).map((p) => { const q = v.hands[p.id]; return h`<div class="${v.res && v.res[p.id] > 0 ? 'on' : ''}">${avatar(p.avatar)}<b>${p.name}</b>${q ? h`<span>${q.c.slice(-4).map((x, i) => card(x, 'mini', '', `${p.id}${i}${x}`))}</span><small>${v.res ? res(v.res[p.id]) : q.n > 21 ? 'bust' : q.n}</small>` : h`<small>${v.bet[p.id] ? `bets ${v.bet[p.id]}` : v.phase === 'bet' && v.chips[p.id] >= 10 ? '\u2026' : 'sits out'}</small>`}</div>`; })}</div>
  ${H ? h`<div class="pk-me">${H.c.map((x, i) => card(x, 'big', '', `m${i}${x}`))}<div><b>${v.res ? res(v.res[me]) : H.n}</b><span>Bet ${v.bet[me]}, ${v.chips[me]} left</span></div></div>` : c.playing ? h`<p class="note">You have ${v.chips[me]} chips.${v.bet[me] ? ` You bet ${v.bet[me]}.` : ''}</p>` : ''}
  ${can && v.phase === 'bet' ? h`<div class="row">${[10, 25, 50, 100].filter((n) => v.chips[me] >= n).map((n) => h`<button class="poker p${n}" ${act({ n })}>${n}</button>`)}</div>` : ''}
  ${can && v.phase === 'play' ? h`<div class="row acts"><button class="btn sun" ${act({ t: 'hit' })}>Hit</button><button class="btn" ${act({ t: 'stay' })}>Stay</button>${H.c.length === 2 && v.chips[me] >= v.bet[me] ? h`<button class="btn" ${act({ t: 'double' })}>Double</button>` : ''}</div>` : ''}`;
};
const BJ = (o = {}) => ({ phase: 'play', round: 2, rounds: 8, chips: { a: 175, b: 150, c: 200, d: 190 }, bet: { a: 25, b: 50, c: 10, d: 10 }, hands: { a: { c: ['7h', '6s'], n: 13 }, b: { c: ['Kd', '9c'], n: 19 }, c: { c: ['5s', '6d'], n: 11 }, d: { c: ['Qh', '4c'], n: 14 } }, house: ['9d', null], hn: null, done: false, res: null, ...o });

// ---------- Hearts ----------
const hearts = (c) => {
  const { v, ui, me } = c, sel = ui.sel || [], give = v.phase === 'give' && c.myTurn, can = c.myTurn && v.phase === 'play', add = v.add;
  return h`${say(v.phase === 'tally' ? (v.moon ? `${c.does(v.moon, 'took', 'took')} them all! 26 to everyone else.` : 'Points for this hand') : give ? `Pick three cards to pass to ${c.nm(v.to)}.` : v.phase === 'give' ? 'Passing cards' : v.phase === 'sweep' ? `${c.does(v.won, 'takes', 'take')} the pile` : can ? (v.trick.length ? 'Your turn. Follow the suit if you can.' : 'You lead. Play a card.') : `${c.does(v.turn, 'is', 'are')} up`, (give || can) && 'you')}
  ${add ? h`<div class="tallyh">${[...c.players].sort((a, b) => add[a.id] - add[b.id]).map((p) => h`<p>${avatar(p.avatar)}<b>${c.nm(p.id)}</b><span>+${add[p.id]}</span></p>`)}</div>` : h`<div class="trick">${c.players.map((p) => { const x = v.trick.find((y) => y.p === p.id); return h`<div class="${v.won === p.id ? 'won' : ''} ${v.phase === 'play' && v.turn === p.id ? 'on' : ''}">${x ? card(x.c, '', '', 't' + x.c) : h`<span class="pc slot" data-k="s${p.id}"></span>`}<span>${avatar(p.avatar)}<b>${c.nm(p.id)}</b></span><small>${v.pts[p.id] ? h`<i>\u2665</i> ${v.pts[p.id]}` : ''}</small></div>`; })}</div>`}
  ${v.phase === 'give' && !give && c.playing ? h`<p class="note">Your three cards are on their way.</p>` : ''}
  ${give ? h`<button class="btn sun" ${sel.length === 3 ? act({ t: 'give', c: sel }) : raw('disabled')}>Pass ${sel.length}/3</button>` : ''}
  <div class="xhand ${can ? 'pickc' : ''}">${v.hand.map((x) => card(x, `${sel.includes(x) ? 'sel' : ''} ${v.can.includes(x) ? 'can' : ''}`, give ? set({ sel: flipSel(sel, x, 3) }) : v.can.includes(x) ? act({ c: x }) : ''))}</div>
  <p class="note">Hand ${v.round} of ${v.rounds}. Each heart costs 1, the queen of spades 13. Lowest score wins.</p>`;
};
const HT = (o = {}) => ({ phase: 'play', round: 1, rounds: 3, turn: 'a', hand: ['4c', '9c', '7d', 'Qd', '8s', 'Qs', '3h', 'Jh'], can: ['4c', '9c'], gave: true, to: 'b', trick: [{ p: 'c', c: '10c' }, { p: 'd', c: '6c' }], won: null, pts: { a: 0, b: 3, c: 0, d: 1 }, add: null, moon: null, broken: true, ...o });

// ---------- Rummy ----------
const ORD = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const rummy = (c) => {
  const { v, ui, me } = c, sel = (ui.sel || []).filter((x) => v.hand.includes(x)), mine = c.myTurn, play = mine && v.phase === 'play', one = sel.length === 1 ? sel[0] : null;
  return h`${say(v.phase === 'end' ? (v.winner ? `${c.does(v.winner, 'is', 'are')} out of cards!` : 'The deck ran dry.') : mine ? (!play ? 'Your turn. Take a card.' : one ? 'Throw it away, or tap a set it fits.' : sel.length > 1 ? 'Lay them down if they match.' : 'Lay sets down, then throw one card.') : v.msg || `${c.does(v.turn, 'is', 'are')} up`, mine && 'you')}
  <div class="rm-top"><button class="pc down ${mine && !play ? 'go' : ''}" data-k="deck" aria-label="Take from the deck" ${mine && !play ? act({ t: 'deck' }) : ''}><em>${v.deck}</em></button>${v.top ? card(v.top, mine && !play ? 'go' : '', mine && !play ? act({ t: 'pile' }) : '', 'p' + v.top) : h`<span class="pc slot" data-k="ps"></span>`}</div>
  <div class="rm-m">${v.melds.length ? v.melds.map((m, i) => h`<button data-k="m${i}" class="${play && one ? 'go' : ''}" aria-label="Add to this set" ${play && one ? act({ t: 'add', i, c: one }) : ''}>${m.c.map((x) => h`<span class="pc mini ${'hd'.includes(x.at(-1)) ? 'red' : ''}"><b>${x.slice(0, -1)}</b><i>${{ s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' }[x.at(-1)]}</i></span>`)}</button>`) : h`<p class="note">Sets everyone lays down show up here.</p>`}</div>
  <div class="xhand">${[...v.hand].sort((a, b) => ORD.indexOf(a.slice(0, -1)) - ORD.indexOf(b.slice(0, -1)) || (a.at(-1) < b.at(-1) ? -1 : 1)).map((x) => card(x, `${sel.includes(x) ? 'sel' : ''} ${v.took === x && play ? 'new' : ''}`, play ? set({ sel: flipSel(sel, x) }) : ''))}</div>
  ${play ? h`<div class="row"><button class="btn sun" ${sel.length >= 3 ? act({ t: 'meld', c: sel }) : raw('disabled')}>Lay down</button><button class="btn" ${one ? act({ t: 'toss', c: one }) : raw('disabled')}>Throw away</button></div>` : ''}`;
};
const RM = (o = {}) => ({ phase: 'play', turn: 'a', hand: ['5c', '5h', '5s', '7d', '8d', 'Kc', '2h'], melds: [], top: '9d', deck: 28, took: null, msg: '', winner: null, ...o });

// ---------- Short Fuse ----------
const FX = { bomb: ['Firework', '', '#2a1533'], snuff: ['Snuffer', 'Saves you from a firework', '#1b9e4b'], skip: ['Skip', 'End your turn, no draw', '#1f6fd6'], double: ['Double', 'Next player takes two turns', '#c2571a'], peek: ['Peek', 'See the top three cards', '#a43ab8'], mix: ['Shuffle', 'Shuffle the deck', '#7a5a3a'], gift: ['Gift', 'Make someone give you a card', '#d43a6e'], taco: ['Taco Cat', 'Pair up to steal', '#b98412'], melon: ['Melon Pup', 'Pair up to steal', '#2f8a4b'], beard: ['Bearded Hen', 'Pair up to steal', '#8a4b2a'], disco: ['Disco Crab', 'Pair up to steal', '#5a4bd1'] };
const FI = {
  bomb: '<path d="M15 12h12v19H15z" fill="#e8412c"/><path d="M15 17h12v4H15z" fill="#ffbe2e"/><path d="M12 13l9-9 9 9z" fill="#ffbe2e"/><path d="M21 31q0 6 6 6" stroke="#fff" stroke-width="2.500" fill="none"/><path d="M30 33l1.500 3 3 1-3 1-1.500 3-1.500-3-3-1 3-1z" fill="#ffdf6b"/>',
  snuff: '<path d="M9 14h15l5 9-5 9H9z" fill="#4fc0ee"/><path d="M12 14V9h9v5" fill="none" stroke="#fff" stroke-width="2.500"/><path d="M30 19l6-3M31 23h6M30 27l6 3" stroke="#4fc0ee" stroke-width="2.500" stroke-linecap="round"/>',
  skip: '<circle cx="21" cy="21" r="12" fill="none" stroke="#1f6fd6" stroke-width="5"/><path d="M13 29l16-16" stroke="#1f6fd6" stroke-width="5"/>', double: '<path d="M8 15h13l-5-6h7l9 11-9 11h-7l5-6H8z" fill="#f0801f"/><path d="M27 9h4l8 11-8 11h-4l8-11z" fill="#c2571a"/>',
  peek: '<path d="M4 21q17-20 34 0-17 20-34 0z" fill="#fff" stroke="#a43ab8" stroke-width="3"/><circle cx="21" cy="21" r="6.500" fill="#a43ab8"/><circle cx="23" cy="19" r="2" fill="#fff"/>', mix: '<path d="M8 13h7l13 16h7M8 29h7l4-5M23 18l5-5h7M31 8l5 5-5 5M31 24l5 5-5 5" fill="none" stroke="#7a5a3a" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  gift: '<path d="M8 18h26v16H8z" fill="#ff7ba5"/><path d="M6 13h30v6H6z" fill="#d43a6e"/><path d="M18.500 13h5v21h-5z" fill="#ffd23f"/><path d="M21 13q-10-1-8-6 5-3 8 6 3-9 8-6 2 5-8 6z" fill="none" stroke="#ffd23f" stroke-width="3"/>',
  taco: '<path d="M4 30Q4 12 21 12t17 18z" fill="#ffc94d"/><path d="M8 13l2-7 6 5M34 13l-2-7-6 5" fill="#f58a2c"/><path d="M6 27q15-6 30 0v4H6z" fill="#58b14c"/>', melon: '<path d="M4 18h34q-2 18-17 18T4 18z" fill="#2f8a4b"/><path d="M8 18h26q-2 13-13 13T8 18z" fill="#ff5a5f"/><path d="M5 18q-4-10 4-11l5 7M37 18q4-10-4-11l-5 7" fill="#a8642c"/>',
  beard: '<circle cx="21" cy="17" r="11" fill="#fff" stroke="#d9d0c5" stroke-width="1.500"/><path d="M16 8q0-6 5-3 5-3 5 3z" fill="#e8412c"/><path d="M10 20q11 5 22 0 2 16-11 18-13-2-11-18z" fill="#8a4b2a"/><path d="M18 17h6l-3 5z" fill="#f58a2c"/>', disco: '<path d="M9 24q12-14 24 0-1 10-12 10T9 24z" fill="#ff6b57"/><path d="M9 24Q2 20 6 12l4 4 1-5q5 6 0 12M33 24q7-4 3-12l-4 4-1-5q-5 6 0 12" fill="#e8412c"/><path d="M12 22h18" stroke="#5a4bd1" stroke-width="5"/>' };
const eyes = '<circle cx="17" cy="22" r="1.800" fill="#2a1533"/><circle cx="25" cy="22" r="1.800" fill="#2a1533"/>';
const fcard = (k, cls, attrs, key, tag = 'button') => { const pet = ['taco', 'melon'].includes(k), body = raw(`<svg viewBox="0 0 42 42" aria-hidden="true">${FI[k]}${pet ? eyes : k === 'beard' ? '<circle cx="17" cy="14" r="1.800" fill="#2a1533"/><circle cx="25" cy="14" r="1.800" fill="#2a1533"/>' : k === 'disco' ? '<path d="M14 22h5M23 22h5" stroke="#fff" stroke-width="2"/>' : ''}</svg>`); return raw(`<${tag} class="fz ${cls}" data-k="${key}" style="--c:${FX[k][2]}" ${attrs || ''}>${body}<b>${FX[k][0]}</b></${tag}>`); };
const fuse = (c) => {
  const { v, ui, me } = c, mine = c.myTurn && v.turn === me && v.phase === 'play', giving = c.myTurn && v.phase === 'gift', hide = c.myTurn && v.phase === 'hide', sel = v.hand.find((x) => x.id === ui.c), k = sel?.k, pet = ['taco', 'melon', 'beard', 'disco'].includes(k), pair = pet && v.hand.filter((x) => x.k === k).length > 1, aim = (k === 'gift' || pair) && mine;
  const others = c.players.filter((p) => p.id !== me && !v.out.includes(p.id) && v.counts[p.id]);
  return h`${say(v.phase === 'boom' ? v.msg : v.phase === 'end' ? 'One survivor!' : hide ? 'Phew! Hide it back in the deck.' : giving ? `Give ${c.to(v.turn)} a card.` : mine ? (aim ? 'From who?' : sel ? FX[k][1] : v.owed > 1 ? `You have ${v.owed} turns to take!` : 'Play cards, then draw to end your turn.') : v.msg || `${c.does(v.turn, 'is', 'are')} up`, (mine || giving || hide) && 'you')}
  <div class="fz-t"><button data-k="deck" class="fz back ${mine && !sel ? 'go' : ''}" aria-label="Draw a card" ${mine ? act({ t: 'draw' }) : ''}><svg viewBox="0 0 42 42" aria-hidden="true">${raw(FI.bomb)}</svg><b>${v.deck} left</b></button>${v.top ? fcard(v.top.k, 'top', '', 't' + v.top.id, 'span') : h`<span class="fz slot" data-k="ts"></span>`}</div>
  <p class="news">${plural(v.bombs, 'firework')} in ${plural(v.deck, 'card')}</p>
  ${v.seen ? h`<div class="tray"><span>Next up</span>${v.seen.map((x, i) => fcard(x, 'sm', '', 'n' + i, 'span'))}</div>` : ''}
  ${hide ? h`<div class="row">${[['On top', 0], ['Second', 1], ['Middle', Math.floor(v.deck / 2)], ['Bottom', v.deck]].filter(([, i], n, a) => i <= v.deck && a.findIndex((x) => x[1] === i) === n).map(([l, i]) => h`<button class="btn" ${act({ t: 'hide', i })}>${l}</button>`)}</div>` : ''}
  ${aim ? h`<div class="folk">${others.map((p) => h`<button class="who can" ${act(pair ? { t: 'pair', k, p: p.id } : { t: 'play', c: sel.id, p: p.id })}>${avatar(p.avatar)}<b>${p.name}</b><small>${plural(v.counts[p.id], 'card')}</small></button>`)}</div>` : mine && sel && !['snuff', 'bomb'].includes(k) && !pet ? h`<button class="btn sun" ${act({ t: 'play', c: sel.id })}>Play ${FX[k][0]}</button>` : ''}
  <div class="fz-h ${aim ? 'away' : ''}">${[...v.hand].sort((a, b) => a.k.localeCompare(b.k)).map((x) => fcard(x.k, ui.c === x.id ? 'sel' : '', giving ? act({ c: x.id }) : mine ? set({ c: ui.c === x.id ? null : x.id }) : '', 'c' + x.id))}</div>
  ${v.out.includes(me) ? h`<p class="note">You\u2019re out. Enjoy the show!</p>` : ''}`;
};
const fzh = [{ id: 1, k: 'snuff' }, { id: 2, k: 'skip' }, { id: 3, k: 'peek' }, { id: 4, k: 'taco' }, { id: 5, k: 'taco' }, { id: 6, k: 'double' }];
const FZ = (o = {}) => ({ phase: 'play', turn: 'a', owed: 1, hand: fzh, deck: 22, bombs: 3, top: { id: 9, k: 'mix' }, seen: null, out: [], giver: null, msg: '', counts: { a: 6, b: 5, c: 6, d: 4 }, ...o });

// ---------- Dice Dash ----------
const BN = { 1: 'Ones', 2: 'Twos', 3: 'Threes', 4: 'Fours', 5: 'Fives', 6: 'Sixes', three: '3 the same', four: '4 the same', house: 'Full house', small: '4 in order', large: '5 in order', five: 'All 5 same', any: 'Anything' };
const dicey = (c) => {
  const { v, ui, me } = c, keep = ui.keep || [], can = c.myTurn, up = range(6).reduce((n, i) => n + (v.card[i + 1] || 0), 0);
  return h`${say(v.all ? 'Everyone\u2019s pick' : can ? (v.roll < 3 ? (keep.length ? 'Roll the rest again, or fill a box.' : 'Tap dice to keep them.') : 'Out of rolls. Fill a box.') : c.playing ? 'Waiting for the others' : 'Everyone is rolling', can && 'you')}
  ${v.all ? h`<div class="tallyh">${c.players.map((p) => (v.all[p.id] ? h`<p>${avatar(p.avatar)}<b>${c.nm(p.id)}</b><small>${BN[v.all[p.id].b]}</small><span>+${v.all[p.id].n}</span></p>` : ''))}</div>`
    : v.dice ? h`<div class="dd">${v.dice.map((d, i) => h`<button data-k="d${i}" class="${keep.includes(i) ? 'keep' : ''}" aria-label="Die showing ${d}" ${can && v.roll < 3 ? set({ keep: flipSel(keep, i) }) : ''}>${die(d, 'big', `r${v.round}-${v.roll}-${i}`)}<small>${keep.includes(i) ? 'keep' : '\u00a0'}</small></button>`)}</div>
    ${can ? h`<button class="btn sun" ${v.roll < 3 && keep.length < 5 ? act({ t: 'roll', keep }) : raw('disabled')}>${v.roll < 3 ? `Roll again (${3 - v.roll} left)` : 'No rolls left'}</button>` : ''}` : ''}
  ${c.playing ? h`<div class="dd-c">${v.boxes.map((b) => { const got = v.card[b] !== undefined, n = got ? v.card[b] : v.might[b]; return h`<button class="${got ? 'got' : can ? (n ? 'can' : 'zero') : ''} ${v.done?.b === b ? 'just' : ''}" ${can && !got ? act({ t: 'box', b }) : ''}><span>${BN[b]}</span><b>${got || can ? n : ''}</b></button>`; })}</div>${v.bonus ? h`<p class="note">Ones to sixes: ${up} of 63 for a 35 bonus.</p>` : ''}` : ''}
  <p class="count">Round ${v.round} of ${v.boxes.length}</p>`;
};
const DB = ['1', '2', '3', '4', '5', '6', 'three', 'four', 'house', 'small', 'large', 'five', 'any'];
const DD = (dice, might, o = {}) => ({ round: 3, boxes: DB, dice, roll: 1, done: null, card: { 2: 6, any: 21 }, might: { ...Object.fromEntries(DB.map((b) => [b, 0])), ...might }, bonus: true, all: null, ...o });

export default {
  holdem: { render: holdem, demo: [
    { say: 'You get two secret cards. Five more will land on the table for everyone to share.', v: PK({ due: 0, bet: { a: 0, b: 0, c: 0, d: 0 }, note: {}, fold: {}, turn: 'b' }), w: ['b'] },
    { say: 'On your turn: fold to quit the hand, call to match the bet, or raise to push it up.', v: PK(), w: ['a'], tap: '.row:last-child .btn:nth-child(2)', then: PK({ turn: 'd', due: 0, pot: 130, bet: { a: 40, b: 40, c: 0, d: 0 }, board: ['Qh', '7c', '2h'], name: 'High card' }), w2: ['d'] },
    { say: 'Your best five cards count, from your two and the table. Pairs, straights, flushes and up.', v: PK({ due: 0, board: ['Qh', '7c', '2h', '9h'], name: 'A flush', pot: 210, bet: { a: 0, b: 0, c: 0, d: 0 } }), w: ['a'], tap: '.row:last-child .btn.sun', then: PK({ turn: 'b', due: 0, board: ['Qh', '7c', '2h', '9h'], name: 'A flush', pot: 230, bet: { a: 20, b: 0, c: 0, d: 0 } }), w2: ['b'] },
    { say: 'Best hand takes the pot. Or scare everyone into folding! It\u2019s all play chips.', v: PK({ phase: 'show', board: ['Qh', '7c', '2h', '9h', '3s'], name: 'A flush', pot: 230, pots: { a: 230 }, shown: { a: 'A flush', b: 'A pair' }, cards: { a: ['Ah', 'Kh'], b: ['Qs', 'Jd'] } }), w: [] }] },
  twentyone: { render: twentyone, demo: [
    { say: 'Everyone plays against the dealer. First, bet some chips.', v: BJ({ phase: 'bet', hands: {}, bet: {}, house: [] }), w: ['a'], tap: '.poker:nth-child(2)', then: BJ({ phase: 'bet', hands: {}, bet: { a: 25 }, house: [] }), w2: ['b'] },
    { say: 'Get closer to 21 than the dealer. Hit for another card. Go over 21 and you\u2019re bust!', v: BJ(), w: ['a'], tap: '.btn.sun', then: BJ({ hands: { ...BJ().hands, a: { c: ['7h', '6s', '6c'], n: 19 } } }) },
    { say: 'Happy? Stay. Picture cards count 10, and an ace is 1 or 11.', v: BJ({ hands: { ...BJ().hands, a: { c: ['7h', '6s', '6c'], n: 19 } } }), w: ['a'], tap: '.row .btn:nth-child(2)', then: BJ({ hands: { ...BJ().hands, a: { c: ['7h', '6s', '6c'], n: 19 } }, phase: 'pay', house: ['9d', '9s'], hn: 18, res: { a: 25, b: 50, c: -10, d: -10 } }), w2: [] },
    { say: 'Beat the dealer to double your bet. Most chips at the end wins.', v: BJ({ phase: 'pay', house: ['9d', '7s', 'Kh'], hn: 26, res: { a: 25, b: 50, c: 10, d: 10 } }), w: [] }] },
  hearts: { render: hearts, demo: [
    { say: 'Points are bad here! Every heart you take costs 1, and the queen of spades costs 13.', v: HT(), w: ['a'] },
    { say: 'First, pass three cards you don\u2019t want to the next player.', v: HT({ phase: 'give', trick: [], can: [] }), w: ['a'], ui0: { sel: ['Qs', 'Jh', 'Qd'] }, tap: '.btn.sun', then: HT({ phase: 'give', trick: [], can: [], hand: ['4c', '9c', '7d', '8s', '3h'] }), w2: ['b'] },
    { say: 'Play the same suit as the first card if you have it. The highest card of that suit takes the pile.', v: HT(), w: ['a'], tap: '[aria-label="4 of clubs"]', then: HT({ turn: 'b', hand: ['9c', '7d', 'Qd', '8s', 'Qs', '3h', 'Jh'], can: [], trick: [...HT().trick, { p: 'a', c: '4c' }] }), w2: ['b'] },
    { say: 'No card of that suit? Dump a heart on someone! Take all 26 points and everyone else pays instead.', v: HT({ trick: [{ p: 'b', c: 'Kd' }, { p: 'c', c: '4d' }, { p: 'd', c: 'Qs' }, { p: 'a', c: '7d' }], phase: 'sweep', won: 'b', can: [], hand: ['4c', '9c', '8s', '3h'] }), w: [] }] },
  rummy: { render: rummy, demo: [
    { say: 'Start your turn by taking a card: a mystery from the deck, or the one everyone can see.', v: RM({ phase: 'draw' }), w: ['a'], tap: '.rm-top .pc:nth-child(2)', then: RM({ hand: [...RM().hand, '9d'], top: '4s', took: '9d' }) },
    { say: 'Lay down three or more of a kind, or a run in one suit like 7, 8, 9.', v: RM({ hand: [...RM().hand, '9d'], top: '4s' }), w: ['a'], ui0: { sel: ['7d', '8d', '9d'] }, tap: '.btn.sun', then: RM({ hand: ['5c', '5h', '5s', 'Kc', '2h'], top: '4s', melds: [{ k: 'run', c: ['7d', '8d', '9d'] }] }), ui: { sel: [] } },
    { say: 'You can add single cards to any set on the table, even someone else\u2019s.', v: RM({ hand: ['5d', 'Kc', '2h'], top: '4s', melds: [{ k: 'run', c: ['7d', '8d', '9d'] }, { k: 'set', c: ['5c', '5h', '5s'] }] }), w: ['a'], ui0: { sel: ['5d'] }, tap: '.rm-m button:nth-child(2)', then: RM({ hand: ['Kc', '2h'], top: '4s', melds: [{ k: 'run', c: ['7d', '8d', '9d'] }, { k: 'set', c: ['5c', '5h', '5s', '5d'] }] }), ui: { sel: [] } },
    { say: 'End your turn by throwing one card away. First to empty their hand wins!', v: RM({ hand: ['2h'], top: '4s', melds: [{ k: 'run', c: ['7d', '8d', '9d'] }] }), w: ['a'], ui0: { sel: ['2h'] }, tap: '.row .btn:nth-child(2)', then: RM({ phase: 'end', hand: [], top: '2h', winner: 'a', melds: [{ k: 'run', c: ['7d', '8d', '9d'] }] }), w2: [] }] },
  fuse: { render: fuse, demo: [
    { say: 'Somewhere in this deck are lit fireworks. Draw one and you\u2019re out!', v: FZ({ turn: 'b' }), w: ['b'] },
    { say: 'Every turn ends with drawing a card. Deep breath\u2026', v: FZ(), w: ['a'], tap: '.fz.back', then: FZ({ turn: 'b', deck: 21, hand: [...fzh, { id: 7, k: 'gift' }], msg: 'You drew safely' }), w2: ['b'] },
    { say: 'Play cards first to stay alive: peek at the deck, shuffle it, skip, or pass your turn on.', v: FZ(), w: ['a'], ui0: { c: 3 }, tap: '.btn.sun', then: FZ({ hand: fzh.filter((x) => x.id !== 3), seen: ['taco', 'bomb', 'skip'], top: { id: 3, k: 'peek' } }), ui: { c: null } },
    { say: 'A pair of matching animals lets you steal a card from anyone.', v: FZ(), w: ['a'], ui0: { c: 4 }, tap: '.who', then: FZ({ hand: [...fzh.filter((x) => x.k !== 'taco'), { id: 8, k: 'snuff' }], top: { id: 4, k: 'taco' }, msg: 'You swiped a card from Maya' }), ui: { c: null } },
    { say: 'Drew a firework? Your snuffer saves you, and you hide it back anywhere you like. Last one left wins.', v: FZ({ phase: 'hide', hand: fzh.slice(1) }), w: ['a'], tap: '.row .btn', then: FZ({ turn: 'b', hand: fzh.slice(1), msg: 'You hid the firework somewhere', deck: 22 }), w2: ['b'] }] },
  dicey: { render: dicey, demo: [
    { say: 'Everyone rolls five dice at the same time. Tap the ones you want to keep.', v: DD([5, 5, 2, 5, 1], { 1: 1, 2: 2, 5: 15, three: 18 }), w: ['a'], tap: '.dd button', ui: { keep: [0, 1, 3] } },
    { say: 'Roll the rest again. You get three rolls each round.', v: DD([5, 5, 2, 5, 1], { 1: 1, 2: 2, 5: 15, three: 18 }), w: ['a'], ui0: { keep: [0, 1, 3] }, tap: '.btn.sun', then: DD([5, 5, 6, 5, 6], { 5: 15, 6: 12, three: 27, house: 25 }, { roll: 2 }) },
    { say: 'Then fill one box. Each box can be used only once, so choose well!', v: DD([5, 5, 6, 5, 6], { 5: 15, 6: 12, three: 27, house: 25 }, { roll: 2 }), w: ['a'], tap: '.dd-c button:nth-child(9)', then: DD([5, 5, 6, 5, 6], {}, { roll: 2, card: { 2: 6, any: 21, house: 25 }, done: { b: 'house', n: 25 } }), w2: ['b'] },
    { say: 'Stuck with nothing? You have to put a zero somewhere. Highest total wins.', v: DD([1, 1, 2, 4, 6], { 1: 2, 4: 4, 6: 6 }, { roll: 3 }), w: ['a'] }] },
};
