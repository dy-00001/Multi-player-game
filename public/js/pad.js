// The drawing surface for Sketchy. Strokes use a 0-1000 grid so every phone sees the same picture.
let cv, g, ink = [], send = () => {}, tool = null, stroke = null, n = 1;
function line(k) {
  g.strokeStyle = g.fillStyle = k.c; g.lineWidth = k.w; g.lineCap = g.lineJoin = 'round';
  const p = k.p; g.beginPath(); g.moveTo(p[0], p[1]);
  if (p.length < 4) g.lineTo(p[0] + 0.1, p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}
function redraw() { if (!g) return; g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1000); ink.forEach(line); }
export const pad = {
  clear() { ink = []; redraw(); }, all(x) { ink = x; redraw(); }, add(k) { ink.push(k); if (g) line(k); },
  // Called after each render. `t` is { c, w } when this player may draw, else null.
  sync(t, sender) {
    tool = t; send = sender;
    const now = document.getElementById('ink');
    if (now === cv) return;
    cv = now; g = cv?.getContext('2d');
    if (!cv) return;
    redraw(); send({ t: 'sync' });
    const at = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 1000, ((e.clientY - b.top) / b.height) * 1000].map((v) => Math.round(Math.max(0, Math.min(1000, v)))); };
    const flush = () => { if (stroke && stroke.p.length > stroke.sent) { const from = Math.max(0, stroke.sent - 2); send({ t: 'ink', id: stroke.id, c: stroke.c, w: stroke.w, p: stroke.p.slice(from) }); stroke.sent = stroke.p.length; } };
    cv.onpointerdown = (e) => { if (!tool) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); stroke = { id: Date.now() % 1e9 + n++, ...tool, p: at(e), sent: 0 }; line(stroke); stroke.timer = setInterval(flush, 70); };
    cv.onpointermove = (e) => { if (!stroke) return; const p = at(e), l = stroke.p.length; if (Math.hypot(p[0] - stroke.p[l - 2], p[1] - stroke.p[l - 1]) < 5) return; stroke.p.push(...p); line({ ...stroke, p: stroke.p.slice(-4) }); if (stroke.p.length - stroke.sent > 150) flush(); };
    cv.onpointerup = cv.onpointercancel = () => { if (!stroke) return; clearInterval(stroke.timer); flush(); ink.push({ id: stroke.id, c: stroke.c, w: stroke.w, p: stroke.p }); stroke = null; };
  },
};
