// The paint: flat shapes with a soft grain, as gouache on paper. Shared by the sweets, the shop and the title.
export const CREAM = '#fffaf0';
export const P = (d) => new Path2D(d);
export const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 6.2832); return p; };
export const oval = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, 6.2832); return p; };
export function fill(g, p, c) { g.fillStyle = c; g.fill(p); }
export function stroke(g, p, c, w) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }
// a gradient from y0 down to y1
export function wash(g, y0, y1, ...cs) {
  const t = g.createLinearGradient(0, y0, 0, y1);
  cs.forEach((c, i) => t.addColorStop(i / (cs.length - 1), c));
  return t;
}
export const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// draws f n times around the middle
export function turn(g, n, f) { for (let i = 0; i < n; i++) { g.save(); g.rotate((i * 2 * Math.PI) / n); f(i); g.restore(); } }
// an uneven round, for icing and dough
export function wavy(r, k, n) {
  const p = new Path2D();
  for (let i = 0; i < 120; i++) { const t = (i * Math.PI) / 60, q = r + k * Math.sin(n * t) + k * 0.5 * Math.sin((n - 3) * t + 1); p.lineTo(q * Math.cos(t), q * Math.sin(t)); }
  p.closePath();
  return p;
}
export function spiral(turns, r) {
  const p = new Path2D(), n = Math.round(turns * 40);
  for (let i = 0; i <= n; i++) { const t = (i * Math.PI) / 20, q = (r * i) / n; p.lineTo(q * Math.cos(t), q * Math.sin(t)); }
  return p;
}
// n sprinkles in the ring between r0 and r1
export function sprinkles(g, seed, n, r0, r1, colors, len = 0.13, w = 0.055) {
  const r = rng(seed), dash = P(`M${-len / 2} 0H${len / 2}`);
  for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.6) * 2.39996, q = Math.sqrt(r0 * r0 + ((r1 * r1 - r0 * r0) * (i + 0.5)) / n), a = r() * 3.14;
    g.save(); g.translate(q * Math.cos(t), q * Math.sin(t)); g.rotate(a); stroke(g, dash, colors[i % colors.length], w); g.restore();
  }
}
// the grain over a path, in device pixels
let grain = null;
export function dust(g, path, amount = 1) {
  if (!grain) {
    const cv = document.createElement('canvas'), b = cv.getContext('2d'), r = rng(43);
    cv.width = cv.height = 256;
    for (let i = 0; i < 36000; i++) { b.fillStyle = r() < 0.5 ? '#74321a19' : '#fffdec38'; b.fillRect(r() * 256, r() * 256, r() * 3, 0.5 + r() * 1.8); }
    grain = cv;
  }
  g.save(); g.clip(path); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha *= amount * 0.32; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}
