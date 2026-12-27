// The hex island, worked out once and shared by the rules and the drawing.
// HEX[i] = { x, y, v: six corners }, VERT[i] = { x, y, adj, edges, hexes }, EDGE[i] = { a, b, hexes }
export const HEX = [], VERT = [], EDGE = [];
const at = new Map(), side = new Map(), W = Math.sqrt(3);
for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) {
  if (Math.abs(q + r) > 2) continue;
  const x = W * (q + r / 2), y = 1.5 * r, h = HEX.length, v = [];
  for (let k = 0; k < 6; k++) {
    const a = ((60 * k - 90) * Math.PI) / 180, vx = x + Math.cos(a), vy = y + Math.sin(a), key = `${Math.round(vx * 50)},${Math.round(vy * 50)}`;
    if (!at.has(key)) { at.set(key, VERT.length); VERT.push({ x: vx, y: vy, adj: [], edges: [], hexes: [] }); }
    const i = at.get(key); v.push(i); VERT[i].hexes.push(h);
  }
  HEX.push({ x, y, v });
  for (let k = 0; k < 6; k++) {
    const [a, b] = [v[k], v[(k + 1) % 6]].sort((m, n) => m - n), key = `${a}-${b}`;
    if (!side.has(key)) { const e = EDGE.length; side.set(key, e); EDGE.push({ a, b, hexes: [] }); VERT[a].adj.push(b); VERT[b].adj.push(a); VERT[a].edges.push(e); VERT[b].edges.push(e); }
    EDGE[side.get(key)].hexes.push(h);
  }
}
const ang = (e) => Math.atan2(VERT[EDGE[e].a].y + VERT[EDGE[e].b].y, VERT[EDGE[e].a].x + VERT[EDGE[e].b].x);
const coast = EDGE.map((_, i) => i).filter((e) => EDGE[e].hexes.length === 1).sort((a, b) => ang(a) - ang(b));
export const HARBORS = [0, 3, 7, 10, 13, 17, 20, 23, 27].map((i) => coast[i]);
