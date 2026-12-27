// Every sound is synthesized, so there is nothing to download.
let ac, on = true;
try { on = localStorage.getItem('bt-mute') !== '1'; } catch { /* private mode */ }
export const soundOn = () => on;
export const toggleSound = () => { on = !on; try { localStorage.setItem('bt-mute', on ? '0' : '1'); } catch { /* fine */ } return on; };
addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { /* no audio */ } });
function tone(f, at, len, type = 'triangle', vol = 0.14, to = f) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const S = {
  tap: () => tone(520, 0, 0.05), drop: () => tone(300, 0, 0.12, 'triangle', 0.2, 140), step: () => tone(620, 0, 0.05, 'triangle', 0.08), flip: () => tone(700, 0, 0.07, 'triangle', 0.1, 1000),
  dice: () => [0, 0.06, 0.13, 0.22].forEach((t, i) => tone(240 + i * 40, t, 0.05, 'square', 0.05)),
  good: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.18)), bad: () => tone(260, 0, 0.35, 'sawtooth', 0.07, 110), hit: () => tone(180, 0, 0.2, 'square', 0.09, 60),
  splash: () => tone(900, 0, 0.3, 'sine', 0.12, 200), call: () => { tone(660, 0, 0.12); tone(880, 0.1, 0.18); }, turn: () => { tone(587, 0, 0.12); tone(880, 0.11, 0.2); }, reveal: () => [392, 494, 587].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.1)),
  go: () => { tone(440, 0, 0.1); tone(880, 0.12, 0.35); }, night: () => tone(330, 0, 1.2, 'sine', 0.12, 150), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.28, 'triangle', 0.16)),
};
export function play(n) { if (on && ac && S[n]) try { S[n](); } catch { /* ignore */ } }
