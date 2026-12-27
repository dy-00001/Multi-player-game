import { h, act, raw, range, say, avatar, plural, TEAMS } from '../kit.js';
import { count, faces, form } from './quiz.js';

const votersOf = (votes, x) => Object.keys(votes || {}).filter((id) => votes[id] === x);
const left = (c) => (c.waiting?.length ? `Waiting for ${c.waiting.length === 1 ? c.nm(c.waiting[0]) : `${c.waiting.length} more`}` : '');

const wyr = (c) => {
  const { v, me } = c, show = v.phase === 'reveal', step = v.pick === null ? 'pick' : 'guess', total = show ? Object.keys(v.picks).length : 0;
  return h`${count(v.i, v.n, 'Round')}<h2 class="q small">${show ? 'Here\u2019s how it split' : step === 'pick' || !c.playing ? 'Would you rather\u2026' : 'What did most of the others pick?'}</h2>
  <div class="sides ${show ? 'show' : ''}" data-k="r${v.i}">${[0, 1].map((i) => { const who = show ? votersOf(v.picks, i) : []; const pct = total ? Math.round((who.length / total) * 100) : 0;
    return h`<button class="side s${i} ${v.pick === i ? 'mine' : ''} ${v.guess === i ? 'guess' : ''}" ${!show && c.playing && v.guess === null && act({ t: step, i })}>${show && h`<i class="fill" style="height:${pct}%"></i>`}<span>${v.q[i]}</span>${show ? h`<b>${pct}%</b>${faces(c, who)}` : ''}${v.pick === i && h`<small>Your pick</small>`}${v.guess === i && h`<small>Your guess</small>`}</button>`; })}<em>or</em></div>
  ${say(show ? (v.gain[me] ? 'You read the room. +1!' : v.guess === null ? '' : 'You misread them this time.') : v.guess !== null ? left(c) : step === 'pick' ? 'Be honest. No one judges. Much.' : 'Guess right to score.', show && v.gain[me] ? 'you' : '')}`;
};
const W = (o = {}) => ({ i: 0, n: 8, q: ['Have a pet dragon', 'Have a pet unicorn'], phase: 'ask', pick: null, guess: null, picks: null, gain: null, ...o });

const likely = (c) => {
  const { v, me } = c, show = v.phase === 'reveal';
  return h`${count(v.i, v.n, 'Round')}<h2 class="q" data-k="q${v.i}"><small>Who is most likely to</small> ${v.q}?</h2>
  <div class="mug">${c.players.map((p) => { const who = votersOf(v.votes, p.id); return h`<button class="who ${v.mine === p.id ? 'sel' : ''} ${!show && !v.mine && c.playing ? 'can' : ''} ${show && v.top.includes(p.id) && who.length ? 'top' : ''} ${show && !who.length ? 'dim' : ''}" ${!show && !v.mine && c.playing && act({ p: p.id })}>${avatar(p.avatar)}<b>${p.id === me ? 'Me' : p.name}</b>${show && !!who.length && h`<small>${plural(who.length, 'vote')}</small>`}</button>`; })}</div>
  ${say(show ? (v.gain[me] ? 'You matched the crowd. +1!' : v.mine ? 'The crowd saw it differently.' : '') : v.mine ? left(c) : 'Vote for whoever the group will pick.', show && v.gain[me] ? 'you' : '')}`;
};
const Y = (o = {}) => ({ i: 0, n: 8, q: 'survive a zombie apocalypse', phase: 'ask', mine: null, votes: null, top: null, gain: null, ...o });

const bluff = (c) => {
  const { v, me } = c, show = v.phase === 'reveal', [a, b = ''] = v.q.split('___');
  return h`${count(v.i, v.n, 'Round')}<h2 class="q fact" data-k="q${v.i}">${a}<u>${show ? v.opts.find((o) => o.real).x : ''}</u>${b}</h2>
  ${v.phase === 'write' && (v.lie ? h`<div class="slip">${v.lie}</div>` : c.playing ? form('lie', 'Your fake answer', 'Invent a believable lie', 'Done', v.i) : '')}
  ${!!v.opts && h`<div class="lies">${v.opts.map((o, i) => { const who = votersOf(v.votes, i); return h`<button class="lie ${o.own ? 'own' : ''} ${v.mine === i ? 'mine' : ''} ${show ? (o.real ? 'right' : 'wrong') : ''}" ${!show && v.mine === null && !o.own && c.playing && act({ i })}><span>${o.x}</span>${o.own && h`<small>your lie</small>`}${show && h`<small>${o.real ? 'The truth' : o.house ? 'Made up by us' : `Lie by ${o.by.map(c.nm).join(' & ')}`}</small>${faces(c, who)}`}</button>`; })}</div>`}
  ${say(show ? (v.gain[me] ? `+${v.gain[me]} for you!` : 'No points this round.') : v.phase === 'write' ? (v.lie ? left(c) : 'Fill the blank with something that sounds true.') : v.mine !== null ? left(c) : 'Which one is the real answer?', show && v.gain[me] ? 'you' : '')}`;
};
const BQ = 'Scotland\u2019s national animal is the ___.';
const BO = [{ x: 'highland cow', by: ['b'] }, { x: 'unicorn', by: [], real: true }, { x: 'grumpy otter', by: ['a'] }, { x: 'golden eagle', by: ['c'] }];
const B = (o = {}) => ({ i: 0, n: 5, q: BQ, phase: 'write', lie: '', mine: null, gain: null, votes: null, opts: null, ...o });

const undercover = (c) => {
  const { v, me } = c, alive = v.alive.includes(me), names = v.phase === 'clue' ? v.order : v.alive.concat(v.phase === 'reveal' && v.gone ? [v.gone] : []);
  return h`${v.word ? h`<div class="secret"><small>Your secret word</small><b>${v.word}</b></div>` : h`<div class="secret"><small>You\u2019re watching</small><b>Shh</b></div>`}
  ${v.phase === 'clue' ? h`${say(!alive ? 'You\u2019re out. Watch them squirm.' : v.mine ? left(c) : 'Give one short clue. Not too obvious!', alive && !v.mine ? 'you' : '')}
    ${alive && !v.mine ? form('clue', 'Your clue', 'One or two words', 'Give clue', v.round) : v.mine && h`<div class="slip">${v.mine}</div>`}<p class="note">${v.spyCount === 1 ? 'One person has a slightly different word.' : `${v.spyCount} people have a slightly different word.`} It might be you.</p>` : ''}
  ${v.phase === 'reveal' ? h`<div class="verdict">${v.gone ? h`${c.av(v.gone, 'xl')}<h2>${c.does(v.gone, 'is', 'are')} out</h2><p>${v.goneSpy ? 'And had the odd word. Nice catch!' : 'But had the same word as most of you. Oops.'}</p>` : h`<h2>It\u2019s a tie</h2><p>Nobody goes. Another round of clues!</p>`}</div>` : ''}
  ${v.phase !== 'clue' ? h`${v.phase === 'vote' && say(alive && !v.vote ? 'Talk it over, then vote. Who has the odd word?' : left(c), alive && !v.vote ? 'you' : '')}
    <div class="clues">${names.map((id) => { const who = votersOf(v.votes, id); return h`<button class="clue ${v.vote === id ? 'sel' : ''}" ${v.phase === 'vote' && alive && !v.vote && id !== me && act({ p: id })}>${c.av(id)}<b>${id === me ? 'You' : c.nm(id)}</b><span>${v.clues?.[id] ? h`\u201c${v.clues[id]}\u201d` : 'no clue given'}</span>${!!who.length && faces(c, who)}</button>`; })}</div>` : ''}`;
};
const N = (o = {}) => ({ phase: 'clue', round: 1, word: 'Coffee', spyCount: 1, alive: ['a', 'b', 'c', 'd'], order: ['c', 'a', 'd', 'b'], mine: '', clues: null, vote: null, votes: null, gone: undefined, goneSpy: null, ...o });
const NC = { a: 'mornings', b: 'beans', c: 'warm mug', d: 'biscuits' };

const ROLE = {
  wolf: ['Werewolf', 'Each night, agree on someone to bite. By day, blend in.', '<path d="M12 6l14 14h28L68 6l4 34q2 30-32 38Q6 70 8 40z" fill="#8d95b8"/><path d="M8 40q0 30 32 38 34-8 32-38-8 22-32 24Q16 62 8 40z" fill="#c9cee6"/><path d="M20 40l14 6-12 5zM60 40l-14 6 12 5z" fill="#ffd23f"/><path d="M33 60h14l-7 8z" fill="#2a1533"/><path d="M28 70l3 8 4-7M52 70l-3 8-4-7" fill="#fff"/>'],
  seer: ['Seer', 'Each night, learn if one person is a wolf.', '<circle cx="40" cy="38" r="28" fill="#7fd6f2"/><path d="M40 10a28 28 0 0 1 0 56q16-28 0-56z" fill="#4fb2d6"/><circle cx="30" cy="28" r="7" fill="#fff"/><path d="M14 66h52l6 12H8z" fill="#ffbe2e"/>'],
  doctor: ['Doctor', 'Each night, protect one person. Not the same one twice in a row.', '<rect x="8" y="22" width="64" height="50" rx="8" fill="#fff"/><path d="M28 22v-8h24v8" fill="none" stroke="#fff" stroke-width="6"/><path d="M34 32h12v10h10v12H46v10H34V54H24V42h10z" fill="#e8412c"/>'],
  villager: ['Villager', 'No special power but your judgment. Find the wolves.', '<path d="M40 8L74 36H66v38H14V36H6z" fill="#ffbe2e"/><path d="M40 8L74 36H6z" fill="#e8412c"/><rect x="33" y="50" width="14" height="24" fill="#7a3d1c"/><rect x="20" y="44" width="10" height="10" fill="#fff3cf"/><rect x="50" y="44" width="10" height="10" fill="#fff3cf"/>'],
};
const badge = (r, cls = '') => raw(`<svg class="role ${cls}" viewBox="0 0 80 80" aria-hidden="true">${ROLE[r][2]}</svg>`);
const werewolf = (c) => {
  const { v, me } = c, alive = v.alive.includes(me), night = v.phase === 'night' || v.phase === 'roles', r = v.role;
  const people = (can, extra = () => '') => h`<div class="mug">${c.players.filter((p) => v.alive.includes(p.id)).map((p) => { const ok = can && can(p.id), mine = (v.phase === 'night' ? v.act : v.vote) === p.id; return h`<button class="who ${ok ? 'can' : ''} ${mine ? 'sel' : ''}" ${ok && act({ p: p.id })}>${avatar(p.avatar)}<b>${p.id === me ? 'You' : p.name}</b>${v.known[p.id] === 'wolf' ? h`<small class="bad">wolf</small>` : v.known[p.id] === 'safe' ? h`<small class="ok">not a wolf</small>` : ''}${extra(p.id)}</button>`; })}</div>`;
  const sky = h`<div class="sky ${night ? 'night' : ''}"><i class="orb"></i>${raw('<svg viewBox="0 0 400 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 70V44l20-14 20 14v8h14V36l24-18 24 18v16h20V40l16-24 16 24v12h30V38l26-20 26 20v14h14V42l18-26 18 26v10h26V36l22-16 22 16v16h16V46l14-10 14 10v24z"/></svg>')}<b>${v.phase === 'roles' ? 'Shh\u2026' : night ? `Night ${v.day}` : v.phase === 'dawn' ? 'Morning' : `Day ${v.day}`}</b></div>`;
  let body = '';
  if (v.phase === 'roles') body = r ? h`<div class="rolecard">${badge(r)}<h2>${ROLE[r][0]}</h2><p>${ROLE[r][1]}</p></div>${v.ready ? say(left(c)) : h`<button class="btn sun wide" ${act({ t: 'ok' })}>Got it. Hide my screen!</button>`}` : say('Roles are being dealt');
  else if (v.phase === 'night') {
    const ask = { wolf: 'Who do you bite tonight?', seer: 'Whose secret will you see?', doctor: 'Who do you protect tonight?', villager: 'Who do you suspect? (Just a hunch, no effect.)' }[r];
    body = !alive ? h`${say(r ? 'You\u2019re out. Everyone else is busy in the dark.' : 'The village sleeps.')}` : h`${say(v.act ? (r === 'seer' ? `${c.nm(v.act)} is ${v.known[v.act] === 'wolf' ? 'a werewolf!' : 'not a wolf.'}` : left(c) || 'Done. Eyes closed.') : ask, v.act ? '' : 'you')}
      ${people(v.act ? null : (id) => (r === 'wolf' ? v.known[id] !== 'wolf' : r === 'doctor' ? id !== v.lastSave : id !== me), (id) => { const w = votersOf(v.packVotes, id); return w.length ? h`<small class="bad">${w.map(c.nm).join(', ')}</small>` : ''; })}`;
  } else if (v.phase === 'day') body = h`${say(!alive ? 'You\u2019re out. No hints!' : v.vote ? left(c) : 'Talk it out loud. Then vote someone out.', alive && !v.vote ? 'you' : '')}${people(alive && !v.vote ? (id) => id !== me : null, (id) => { const w = votersOf(v.votes, id); return w.length ? faces(c, w) : ''; })}${alive && !v.vote ? h`<button class="btn wide" ${act({ p: 'skip' })}>Vote for nobody</button>` : ''}`;
  else body = h`<div class="verdict">${v.gone ? h`${c.av(v.gone, 'xl')}<h2>${c.does(v.gone, 'was', 'were')} ${v.phase === 'dawn' ? 'bitten' : 'voted out'}</h2>${badge(v.known[v.gone])}<p>${v.gone === me ? 'You were' : 'They were'} ${{ wolf: 'a werewolf', villager: 'a villager', seer: 'the seer', doctor: 'the doctor' }[v.known[v.gone]]}.</p>` : h`<h2>${v.phase === 'dawn' ? 'Everyone woke up!' : 'Nobody was voted out'}</h2><p>${v.phase === 'dawn' ? 'The doctor saved a life last night.' : 'The village couldn\u2019t agree.'}</p>`}</div>`;
  return h`${sky}${r && v.phase !== 'roles' && h`<details class="peek" data-k="peek"><summary>${alive ? 'My role' : 'You\u2019re out'}</summary><p>${badge(r, 'sm')} ${ROLE[r][0]}. ${ROLE[r][1]}</p></details>`}${body}`;
};
const V = (o = {}) => ({ phase: 'night', day: 1, role: 'seer', alive: ['a', 'b', 'c', 'd'], known: {}, ready: false, act: null, saved: false, lastSave: null, packVotes: null, gone: undefined, vote: null, votes: null, ...o });

// ---------- Whole room ----------
const HEAD = [...'BINGO'];
const letter = (n) => HEAD[Math.floor((n - 1) / 15)];
const bingo = (c) => {
  const { v } = c, now = v.called.at(-1);
  return h`<div class="caller">${v.called.slice(-5).reverse().map((n, i) => h`<b data-k="n${n}" class="ball b${Math.floor((n - 1) / 15)} ${i ? '' : 'now'}"><small>${letter(n)}</small>${n}</b>`)}${!v.called.length && h`<p>First number coming up</p>`}</div>
  ${say(v.winner ? `${c.does(v.winner, 'has', 'have')} BINGO!` : v.msg || (now ? `${letter(now)} ${now}! ${v.called.length} called` : 'Get your finger ready'), v.winner ? 'you' : '')}
  ${v.card ? h`<div class="card5"><div class="hd">${HEAD.map((x, i) => h`<b class="b${i}">${x}</b>`)}</div><div class="cells">${v.card.map((n, i) => h`<button class="${v.mark.includes(i) ? 'on' : ''}" ${n && !v.winner && act({ t: 'mark', i })}>${n || raw('<svg viewBox="0 0 20 20" aria-label="Free"><path d="M10 1l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L10 15l-5.600 3.200 1.300-6.300L1 7.600l6.300-.7z"/></svg>')}</button>`)}</div></div>
  <button class="btn wide ${v.can ? 'sun go' : ''}" ${!v.locked && !v.winner ? act({ t: 'bingo' }) : raw('disabled')}>${v.locked ? `Locked for ${plural(v.locked, 'call')}` : 'BINGO!'}</button>
  <p class="note">${{ line: 'First full line wins: across, down or diagonal.', two: 'First to two full lines wins.', full: 'First full card wins.' }[v.goal]}</p>` : ''}`;
};
const BC = [3, 17, 38, 52, 66, 9, 22, 41, 47, 70, 12, 28, 0, 58, 61, 1, 19, 33, 50, 74, 15, 25, 44, 55, 68];
const I = (o = {}) => ({ card: BC, mark: [12, 0, 5], called: [3, 9, 71, 28], goal: 'line', can: false, locked: 0, winner: null, msg: '', ...o });

const tug = (c) => {
  const { v } = c, t = c.team[c.me], crew = (k) => c.players.filter((p) => c.team[p.id] === k);
  return h`<div class="score2"><b class="t0">${v.wins[0]}</b><span>${v.phase === 'ready' ? `Round ${v.round}. Get ready\u2026` : v.phase === 'won' ? (v.won === null ? 'Dead even!' : `${TEAMS[v.won]} takes it!`) : 'PULL!'}</span><b class="t1">${v.wins[1]}</b></div>
  <div class="arena"><i class="mark l"></i><i class="mark r"></i><i class="mark m"></i><div class="rope ${v.phase === 'pull' ? 'live' : ''}" style="transform:translateX(${v.pos * 0.26}%)"><div class="crew c0">${crew(0).slice(0, 5).map((p) => avatar(p.avatar))}</div><i class="flag"></i><div class="crew c1">${crew(1).slice(0, 5).map((p) => avatar(p.avatar))}</div></div></div>
  ${c.playing ? h`<button class="pull t${t} ${v.phase === 'pull' ? 'go' : ''}" data-k="pull" data-tap ${v.phase !== 'pull' && raw('disabled')}><b>${v.phase === 'pull' ? 'TAP!' : v.phase === 'ready' ? 'Wait' : 'Breathe'}</b><small>You pull for ${TEAMS[t]}</small></button>` : ''}`;
};
const U = (o = {}) => ({ phase: 'pull', round: 1, pos: 0, wins: [0, 0], won: null, ...o });

const charades = (c) => {
  const { v, me } = c, actor = v.who === me, mine = c.team[me] === v.team;
  return h`<div class="score2"><b class="t0">${v.pts[0]}</b><span>Turn ${v.turn + 1} of ${v.n}</span><b class="t1">${v.pts[1]}</b></div>
  ${v.phase === 'ready' ? h`<div class="hold">${c.av(v.who, 'xl hop')}<h2>${actor ? 'You\u2019re acting!' : `${c.nm(v.who)} is acting for ${TEAMS[v.team]}`}</h2><p>${actor ? 'Stand where your team can see you. No talking, no sounds.' : mine ? 'That\u2019s your team. Get ready to shout.' : 'You\u2019ll see the word too. Watch for cheating!'}</p></div>${actor ? h`<button class="btn sun wide go" ${act({ t: 'go' })}>Start the clock</button>` : ''}` : ''}
  ${v.phase === 'act' ? h`${v.word ? h`<div class="actcard" data-k="w${v.done.length}"><small>${actor ? 'Act this out' : `${c.nm(v.who)} is acting out`}</small><b>${v.word}</b></div>` : h`<div class="hold">${c.av(v.who, 'xl hop')}<h2>Shout your guesses!</h2></div>`}
    ${actor ? h`<div class="two"><button class="btn" ${act({ t: 'skip' })}>Skip</button><button class="btn sun" ${act({ t: 'got' })}>They got it!</button></div>` : ''}<p class="tally">${v.done.filter((d) => d.ok).length} so far</p>` : ''}
  ${v.phase === 'recap' ? h`<h2 class="q small">${TEAMS[v.team]} got ${plural(v.done.filter((d) => d.ok).length, 'word')}</h2><ul class="recap">${v.done.map((d) => h`<li class="${d.ok ? 'ok' : ''}">${d.w}</li>`)}</ul>` : ''}`;
};
const A = (o = {}) => ({ phase: 'act', team: 0, who: 'a', pts: [2, 3], turn: 2, n: 4, word: 'riding a horse', done: [], ...o });

export default {
  wyr: { render: wyr, demo: [
    { say: 'Two choices. Tap the one you would really take.', v: W(), w: ['a', 'b', 'c', 'd'], tap: '.s0', then: W({ pick: 0 }) },
    { say: 'Now guess what most of the other players chose.', v: W({ pick: 0 }), w: ['a', 'c'], tap: '.s1', then: W({ pick: 0, guess: 1 }), w2: ['c'] },
    { say: 'Guess right and you score. Best mind reader wins, and everyone has something to argue about.', v: W({ pick: 0, guess: 1, phase: 'reveal', picks: { a: 0, b: 1, c: 1, d: 1 }, gain: { a: 1, b: 1 } }), w: [] }] },
  likely: { render: likely, demo: [
    { say: 'Read the question and tap the friend it fits best. You can pick yourself.', v: Y(), w: ['a', 'b', 'c', 'd'], tap: '.who:nth-child(3)', then: Y({ mine: 'c' }), w2: ['b'] },
    { say: 'Votes are revealed all at once. You score if you picked the same person as the crowd.', v: Y({ phase: 'reveal', mine: 'c', votes: { a: 'c', b: 'c', c: 'd', d: 'c' }, top: ['c'], gain: { a: 1, b: 1, d: 1 } }), w: [] }] },
  bluff: { render: bluff, demo: [
    { say: 'You get a strange but true fact with a missing piece. Invent a fake answer that sounds real.', v: B(), w: ['a', 'b', 'c', 'd'], tap: '.ask .btn', then: B({ lie: 'grumpy otter' }) },
    { say: 'All the lies are mixed with the truth. Find the real one.', v: B({ phase: 'vote', opts: BO.map((o) => ({ x: o.x, own: o.by[0] === 'a' })) }), w: ['a', 'c'], tap: '.lie:nth-child(2)', then: B({ phase: 'vote', mine: 1, opts: BO.map((o) => ({ x: o.x, own: o.by[0] === 'a' })) }) },
    { say: '2 points for finding the truth, and 1 for every friend who falls for your lie.', v: B({ phase: 'reveal', opts: BO, mine: 1, votes: { a: 1, b: 2, c: 0, d: 2 }, gain: { a: 4, b: 1 } }), w: [] }] },
  undercover: { render: undercover, demo: [
    { say: 'Everyone gets a secret word. Most people share the same one, but someone\u2019s is slightly different. Nobody knows who.', v: N(), w: ['a', 'b', 'c', 'd'] },
    { say: 'Give a short clue. Vague enough to be safe, clear enough to be trusted.', v: N(), w: ['a', 'c'], tap: '.ask .btn', then: N({ mine: 'mornings' }) },
    { say: 'Compare clues, argue out loud, and vote for the odd one out.', v: N({ phase: 'vote', clues: NC }), w: ['a', 'd'], tap: '.clue:nth-child(4)', then: N({ phase: 'vote', clues: NC, vote: 'd' }) },
    { say: 'Catch them to win. If the odd one out survives until the end, they win.', v: N({ phase: 'reveal', clues: NC, alive: ['a', 'b', 'c'], votes: { a: 'd', b: 'd', c: 'd', d: 'b' }, gone: 'd', goneSpy: true }), w: [] }] },
  werewolf: { render: werewolf, demo: [
    { say: 'Everyone gets a secret role. Keep your screen to yourself!', v: V({ phase: 'roles' }), w: ['a', 'b', 'c', 'd'], tap: '.btn.sun' },
    { say: 'At night everyone taps in silence. Wolves choose a victim, the seer checks someone, the doctor protects someone.', v: V(), w: ['a', 'b', 'c'], tap: '.who:nth-child(3)', then: V({ act: 'c', known: { c: 'wolf' } }) },
    { say: 'In the morning you learn who was bitten.', v: V({ phase: 'dawn', alive: ['a', 'c', 'd'], known: { b: 'villager', c: 'wolf' }, gone: 'b' }), w: [] },
    { say: 'Then talk, accuse, defend, and vote someone out. Villagers win when every wolf is gone. Wolves win when they match the village in number.', v: V({ phase: 'day', alive: ['a', 'c', 'd'], known: { b: 'villager', c: 'wolf' }, votes: { d: 'a' } }), w: ['a', 'c'], tap: '.who:nth-child(2)', then: V({ phase: 'day', alive: ['a', 'c', 'd'], known: { b: 'villager', c: 'wolf' }, vote: 'c', votes: { d: 'a', a: 'c' } }) }] },
  bingo: { render: bingo, demo: [
    { say: 'Numbers are called by themselves. If it\u2019s on your card, tap it.', v: I(), w: [], tap: '.cells button:nth-child(12)', then: I({ mark: [12, 0, 5, 11] }) },
    { say: 'Fill a line across, down or diagonally. The star is free.', v: I({ mark: [12, 0, 5, 10, 11, 13], called: [28, 12, 58, 40, 61] }), w: [], tap: '.cells button:nth-child(15)', then: I({ mark: [12, 0, 5, 10, 11, 13, 14], called: [28, 12, 58, 40, 61], can: true }) },
    { say: 'Then hit BINGO before anyone else. A false alarm locks you out for three calls.', v: I({ mark: [12, 0, 5, 10, 11, 13, 14], called: [28, 12, 58, 40, 61], can: true }), w: [], tap: '.btn.wide', then: I({ mark: [12, 0, 5, 10, 11, 13, 14], called: [28, 12, 58, 40, 61], can: true, winner: 'a' }) }] },
  tug: { render: tug, demo: [
    { say: 'You\u2019re split into two teams. Wait for the start\u2026', v: U({ phase: 'ready' }), w: [] },
    { say: 'Then tap the big button as fast as you can. Every tap pulls the rope your way.', v: U({ pos: -10 }), w: [], tap: '.pull', then: U({ pos: -60 }) },
    { say: 'Drag the flag over your line to take the round. First team to two rounds wins. Uneven teams are balanced for you.', v: U({ pos: -100, phase: 'won', won: 0, wins: [1, 0] }), w: [] }] },
  charades: { render: charades, demo: [
    { say: 'Two teams, all in one room. When it\u2019s your turn, stand up and start the clock.', v: A({ phase: 'ready', word: null }), w: ['a'], tap: '.btn.sun' },
    { say: 'Act out the words on your phone without a sound. Your team shouts guesses.', v: A(), w: [], tap: '.btn.sun', then: A({ word: 'a T. rex', done: [{ w: 'riding a horse', ok: true }] }) },
    { say: 'Too hard? Skip it. Most words when everyone\u2019s turns are done wins.', v: A({ phase: 'recap', done: [{ w: 'riding a horse', ok: true }, { w: 'a T. rex', ok: true }, { w: 'untangling headphones', ok: false }, { w: 'brain freeze', ok: true }] }), w: [] }] },
};
