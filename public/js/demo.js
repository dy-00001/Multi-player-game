// The animated "how to play": runs the real game screen with scripted moves and a pointing finger.
import { h, raw, morph, avatar } from './kit.js';
import { UI, ctx } from './games/index.js';
const CAST = [['a', 'You', '43012'], ['b', 'Maya', '20011'], ['c', 'Leo', '14043'], ['d', 'Zoe', '32214']].map(([id, name, avatar]) => ({ id, name, avatar }));
const FINGER = raw('<svg class="finger" viewBox="0 0 40 52" aria-hidden="true"><path d="M13 5q5-5 9 0v17l11 3q5 2 4 8l-2 10q-1 7-8 7H17q-5 0-8-5L2 34q-1-5 5-5l6 4z" fill="#fff" stroke="#2a1533" stroke-width="2.500" stroke-linejoin="round"/></svg>');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function mountDemo(el) {
  const id = el.dataset.demo;
  if (el.demoFor === id) return;
  el.demoStop?.();
  el.demoFor = id;
  const steps = UI[id].demo;
  let i = 0, timers = [], auto = !calm.matches;
  morph(el, h`<div class="d-stage" aria-hidden="true"><div class="d-in"></div>${FINGER}</div><p class="d-say" aria-live="polite"></p>
    <div class="d-nav"><button class="chip" data-d="-1" aria-label="Previous step"><svg viewBox="0 0 20 20"><path d="M13 3L6 10l7 7"/></svg></button><span class="d-dots">${steps.map(() => h`<i></i>`)}</span><button class="chip" data-d="1" aria-label="Next step"><svg viewBox="0 0 20 20"><path d="M7 3l7 7-7 7"/></svg></button></div>`);
  const stage = el.querySelector('.d-stage'), box = el.querySelector('.d-in'), finger = el.querySelector('.finger'), text = el.querySelector('.d-say');
  const draw = (v, w, ui) => { morph(box, UI[id].render(ctx({ me: 'a', players: CAST, team: { a: 0, b: 1, c: 0, d: 1 }, waiting: w || [], v, ui: ui || {}, demo: true }, avatar))); fit(); };
  const fit = () => { box.style.transform = ''; const k = Math.min(1, (stage.clientHeight - 16) / box.offsetHeight); box.style.transform = `scale(${k})`; };
  const later = (ms, f) => timers.push(setTimeout(() => el.isConnected && f(), ms));
  function show(n) {
    timers.forEach(clearTimeout); timers = [];
    i = (n + steps.length) % steps.length;
    const s = steps[i];
    text.textContent = s.say;
    [...el.querySelectorAll('.d-dots i')].forEach((d, k) => d.classList.toggle('on', k === i));
    finger.classList.remove('in', 'press');
    morph(box, ''); draw(s.v, s.w, s.ui0);
    const done = () => { if (s.then || s.ui) draw(s.then || s.v, s.w2 ?? (s.then ? [] : s.w), { ...s.ui0, ...s.ui }); };
    if (s.tap) {
      later(700, () => {
        const t = box.querySelector(s.tap);
        if (!t) return done();
        const a = t.getBoundingClientRect(), b = stage.getBoundingClientRect();
        finger.style.left = `${a.left - b.left + a.width / 2}px`; finger.style.top = `${a.top - b.top + a.height / 2}px`;
        finger.classList.add('in');
      });
      later(1500, () => finger.classList.add('press'));
      later(1750, done);
      later(2300, () => finger.classList.remove('in', 'press'));
    } else if (s.then) later(s.wait || 1000, done);
    if (auto) later(3200 + s.say.length * 38, () => show(i + 1));
  }
  const click = (e) => { const b = e.target.closest('[data-d]'); if (b) { e.stopPropagation(); auto = false; show(i + Number(b.dataset.d)); } };
  el.addEventListener('click', click);
  const ro = new ResizeObserver(fit); ro.observe(stage);
  el.demoStop = () => { timers.forEach(clearTimeout); ro.disconnect(); el.removeEventListener('click', click); el.demoFor = null; };
  show(0);
}
