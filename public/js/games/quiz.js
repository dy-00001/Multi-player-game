import { h, act, set, raw, range, say, avatar, plural } from '../kit.js';

const TOPIC = { science: 'Science', world: 'World', screen: 'Film & TV', music: 'Music', food: 'Food', sport: 'Sport', nature: 'Nature', history: 'History', odd: 'Odd facts' };
const SHAPES = ['M10 2l8 15H2z', 'M10 1l9 9-9 9-9-9z', 'M10 1.500a8.500 8.500 0 1 0 .01 0z', 'M3 3h14v14H3z'];
export const count = (i, n, what) => h`<p class="count">${what} ${i + 1} of ${n}</p>`;
export const faces = (c, ids) => h`<span class="faces-in">${ids.slice(0, 9).map((id) => c.av(id))}${ids.length > 9 && h`<b>+${ids.length - 9}</b>`}</span>`;
export const form = (t, label, hint, btn = 'Send', extra = '') => h`<form class="ask" data-f="${t}" data-k="f-${t}-${extra}"><label class="sr" for="in-${t}">${label}</label><input id="in-${t}" name="text" maxlength="50" placeholder="${hint}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"><button class="btn sun">${btn}</button></form>`;
const Uwait = (c) => (c.waiting?.length ? `Waiting for ${c.waiting.length === 1 ? c.nm(c.waiting[0]) : `${c.waiting.length} more`}` : '');

const trivia = (c) => {
  const { v } = c, show = v.phase === 'reveal';
  return h`${count(v.i, v.n, `${TOPIC[v.c]}, question`)}
  <h2 class="q" data-k="q${v.i}">${v.q}</h2>
  <div class="opts" data-k="o${v.i}">${v.opts.map((o, i) => h`<button class="opt o${i} ${v.mine === i ? 'mine' : ''} ${show ? (i === v.right ? 'right' : 'wrong') : v.mine !== null ? 'locked' : ''}" ${!show && v.mine === null && c.playing && act({ i })}>${raw(`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${SHAPES[i]}"/></svg>`)}<span>${o}</span>${show && faces(c, Object.keys(v.picks).filter((id) => v.picks[id] === i))}</button>`)}</div>
  ${say(show ? (v.gain[c.me] ? `+${v.gain[c.me]} for you${v.streak > 1 ? `, ${v.streak} in a row!` : '!'}` : v.mine === null ? 'Time\u2019s up!' : 'Not this time.') : v.mine !== null ? Uwait(c) || 'Locked in.' : 'Tap your answer. Faster scores more.', show && v.gain[c.me] ? 'you' : '')}`;
};
const T = (o = {}) => ({ i: 0, n: 10, c: 'nature', q: 'How many hearts does an octopus have?', opts: ['One', 'Three', 'Two', 'Eight'], phase: 'ask', mine: null, streak: 0, right: null, gain: null, picks: null, ...o });

const emoji = (c) => {
  const { v } = c, show = v.phase === 'reveal', got = v.done.includes(c.me);
  return h`${count(v.i, v.n, 'Riddle')}<div class="emo" data-k="e${v.i}"><small>${v.k}</small><div>${v.e}</div></div>
  <p class="mask ${v.answer ? 'full' : ''}" aria-label="${v.answer || 'Answer hidden'}">${(v.answer || v.mask).split(' ').map((w) => h`<span>${[...w].map((ch) => h`<i class="${ch === '_' ? 'gap' : ''}">${ch === '_' ? '' : ch}</i>`)}</span>`)}</p>
  ${!show && !got && c.playing ? form('guess', 'Your answer', 'Type your answer', 'Guess', v.i) : ''}
  ${say(show ? (got ? `+${v.gain[c.me]} for you!` : 'That was a tricky one.') : got ? 'You got it! Look innocent.' : v.tried ? `Not \u201c${v.tried}\u201d. Try again.` : 'Hints show up as time runs out.', got ? 'you' : '')}
  ${!!v.done.length && h`<p class="solved">Solved by ${faces(c, v.done)}</p>`}`;
};
const E = (o = {}) => ({ i: 0, n: 8, e: '🦁👑', k: 'Movie', phase: 'ask', answer: null, mask: '___ ____ ____', done: [], gain: {}, tried: '', ...o });

export const INKS = ['#221a33', '#e8412c', '#f58a2c', '#ffc928', '#1b9e4b', '#1f6fd6', '#8a4fc4', '#ff8fb8', '#8a5230', '#ffffff'];
const DEMO_ART = raw('<svg class="pad-demo" viewBox="0 0 100 100" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="dr" pathLength="1" d="M22 58q-2-26 26-28t30 26q0 24-28 24T22 58z" stroke="#1f6fd6"/><path class="dr d2" pathLength="1" d="M78 52l14-14v32L78 58" stroke="#1f6fd6"/><path class="dr d3" pathLength="1" d="M38 48h.1M30 62q6 6 12 2" stroke="#221a33" stroke-width="5"/><path class="dr d4" pathLength="1" d="M14 34h.1M10 24h.1M16 14h.1" stroke="#1f6fd6" stroke-width="6"/></svg>');
const sketch = (c) => {
  const { v, ui, me } = c, mine = v.who === me, ink = ui.ink || INKS[0], w = ui.w || 8;
  const letters = (t) => h`<b class="word">${[...t].map((ch) => h`<i class="${ch === '_' ? 'gap' : ''}">${ch === '_' ? '' : ch}</i>`)}</b>`;
  if (v.phase === 'choose') return h`${count(v.turn, v.n, 'Drawing')}${mine && v.words ? h`${say('Pick something to draw', 'you')}<div class="picks">${v.words.map((x, i) => h`<button class="big-pick" ${act({ t: 'word', i })}>${x}</button>`)}</div>` : h`<div class="hold">${c.av(v.who, 'xl hop')}<p>${c.nm(v.who)} is choosing what to draw</p></div>`}`;
  return h`<div class="sk-top">${mine ? h`<span>Draw</span>${letters(v.word)}` : v.word ? h`<span>${v.phase === 'reveal' ? 'It was' : 'You got it'}</span>${letters(v.word)}` : letters(v.mask)}</div>
  ${c.demo ? h`<div class="pad">${DEMO_ART}</div>` : h`<div class="pad" data-k="pad" data-keep><canvas id="ink" width="1000" height="1000" aria-label="Drawing"></canvas></div>`}
  ${mine && v.phase === 'draw' ? h`<div class="inks">${INKS.map((x) => h`<button class="${x === ink ? 'sel' : ''}" style="--i:${x}" aria-label="Color ${x}" ${set({ ink: x })}></button>`)}</div>
    <div class="tools">${[[8, 's'], [20, 'm'], [46, 'l']].map(([n, z]) => h`<button class="chip ${w === n ? 'sel' : ''}" aria-label="Brush size ${n}" ${set({ w: n })}><i class="nib ${z}"></i></button>`)}<button class="btn" ${act({ t: 'undo' })}>Undo</button><button class="btn" ${act({ t: 'wipe' })}>Clear</button></div>` : ''}
  ${!mine && v.phase === 'draw' && !v.word && c.playing ? form('guess', 'Your guess', `What is ${c.nm(v.who)} drawing?`, 'Guess', v.turn) : ''}
  <div class="chat">${v.phase === 'reveal' && say(v.gain[me] ? `+${v.gain[me]} for you!` : v.got.length ? 'Next drawing coming up.' : 'Nobody got that one.', v.gain[me] ? 'you' : '')}${[...v.chat].reverse().slice(0, 4).map((m) => h`<p class="${m.ok ? 'ok' : ''}">${c.av(m.p)}<b>${c.nm(m.p)}</b> ${m.ok ? 'got it!' : m.x}</p>`)}</div>`;
};
const K = (o = {}) => ({ turn: 0, n: 4, who: 'b', phase: 'draw', words: null, word: null, mask: '____', got: [], gain: null, chat: [], ...o });

export default {
  trivia: { render: trivia, demo: [
    { say: 'Everyone sees the same question at the same time. Tap your answer before the bar runs out.', v: T(), w: ['a', 'b', 'c', 'd'], tap: '.o1', then: T({ mine: 1 }), w2: ['c', 'd'] },
    { say: 'Right answers score 50 to 100. The faster you are, the more you get.', v: T({ mine: 1, phase: 'reveal', right: 1, streak: 1, gain: { a: 95, c: 70 }, picks: { a: 1, b: 2, c: 1, d: 3 } }), w: [] },
    { say: 'Keep a streak going for bonus points. Highest score at the end wins.', v: T({ i: 1, c: 'odd', q: 'What shape is wombat poop?', opts: ['Spirals', 'Triangles', 'Cubes', 'Spheres'], mine: 2, phase: 'reveal', right: 2, streak: 2, gain: { a: 100, b: 60 }, picks: { a: 2, b: 2, c: 0, d: 2 } }), w: [] }] },
  emoji: { render: emoji, demo: [
    { say: 'Work out what the emoji mean: a movie, a food, a saying or a story.', v: E(), w: ['a', 'b', 'c', 'd'], tap: '.ask input' },
    { say: 'Stuck? Letters appear as time runs out. Small typos are fine.', v: E({ mask: '__e L___ __n_', tried: 'cat king' }), w: ['a', 'b', 'd'], tap: '.ask .btn', then: E({ answer: 'The Lion King', done: ['c', 'a'], gain: { a: 70, c: 100 } }) },
    { say: 'First to solve it scores the most. Then keep a straight face while the rest struggle.', v: E({ i: 1, e: '🧀🍔', k: 'Food', answer: 'Cheeseburger', done: ['a', 'd'], gain: { a: 100, d: 85 }, phase: 'reveal' }), w: [] }] },
  sketch: { render: sketch, demo: [
    { say: 'When it\u2019s your turn, pick one of three secret words.', v: K({ who: 'a', phase: 'choose', words: ['whale', 'pizza', 'rocket'] }), w: ['a'], tap: '.big-pick' },
    { say: 'Draw it with your finger. No letters or numbers!', v: K({ who: 'a', word: 'fish' }), w: ['b', 'c', 'd'] },
    { say: 'Everyone else types guesses as fast as they can. Early guesses score more.', v: K({ mask: '_i__', chat: [{ p: 'c', x: 'whale' }, { p: 'd', x: 'balloon' }] }), w: ['a', 'c', 'd'], tap: '.ask .btn', then: K({ word: 'fish', got: ['a'], chat: [{ p: 'c', x: 'whale' }, { p: 'd', x: 'balloon' }, { p: 'a', ok: true }] }) },
    { say: 'The artist scores for every person who gets it, so draw clearly.', v: K({ who: 'a', word: 'fish', phase: 'reveal', got: ['c', 'b'], gain: { a: 60, b: 85, c: 100 }, chat: [{ p: 'c', ok: true }, { p: 'b', ok: true }] }), w: [] }] },
};
