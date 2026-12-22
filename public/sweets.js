// The sweets: eleven round ones, from the drop to the cake, drawn with canvas paths inside the unit circle (the
// physics knows only the disc). Each is two pictures: the sweet itself, which turns, and the light on it, which does not.
import { CREAM, P, circ, oval, fill, stroke, wash, rng, turn, wavy, spiral, sprinkles, dust } from './gouache.js';

export const NAMES = ['drop', 'mint', 'chocolate', 'lime jelly', 'macaron', 'cookie', 'donut', 'cupcake', 'roll', 'pie', 'cake'];
// the colour a sweet is known by: the ring and the sparks of a merge
export const COLORS = ['#ffbe1a', '#e8243f', '#8a4a34', '#74c62e', '#1fb0b8', '#ff9a24', '#ea2f78', '#7b3fd0', '#d9647c', '#3d55d6', '#ff6f9f'];
const EDGE = '#4a1a2a77';

const STRIPE = 'M0 0Q.45 -.42 1.1 -.2L1.05 .5Q.5 .12 0 0Z';
const CHIPS = [[-0.45, -0.35, 0.17], [0.3, -0.55, 0.14], [0.05, 0.02, 0.18], [0.6, 0.05, 0.13], [-0.55, 0.3, 0.13], [0.3, 0.55, 0.17], [-0.15, 0.66, 0.12], [-0.1, -0.72, 0.1]];

function strawberry(g, x, y, k, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
  fill(g, P('M0 1C-.5 .75 -.95 .05 -.8 -.4C-.6 -.8 .6 -.8 .8 -.4C.95 .05 .5 .75 0 1Z'), '#ea2440');
  for (const [u, v] of [[-0.35, -0.1], [0.3, -0.15], [0, 0.25], [-0.2, 0.6], [0.32, 0.4]]) fill(g, oval(u, v, 0.06, 0.1), '#ffe680');
  for (const s of [-0.9, 0, 0.9]) { g.save(); g.translate(0, -0.55); g.rotate(s); fill(g, oval(0, -0.18, 0.17, 0.34), '#5dba3f'); g.restore(); }
  g.restore();
}

// [the ground, the marks on it]
const SWEETS = [
  ['#ffbe1a', (g) => fill(g, circ(0, 0, 0.64), '#ffd850')],
  [CREAM, (g) => turn(g, 5, () => fill(g, P(STRIPE), '#e8243f'))],
  ['#5b2a1e', (g) => stroke(g, P('M-1 -.35L-.5 .35L-.25 -.55L.1 .55L.35 -.55L.6 .4L1 -.3'), '#ffbe45', 0.15)],
  ['#74c62e', (g) => {
    fill(g, circ(0, 0, 0.82), '#eafbb0');
    turn(g, 8, () => fill(g, P('M.13 0L.7 -.2Q.78 0 .7 .2Z'), '#74c62e'));
    const r = rng(5);
    for (let i = 0; i < 22; i++) { const t = r() * 7, q = Math.sqrt(r()) * 0.95; fill(g, circ(q * Math.cos(t), q * Math.sin(t), 0.035), '#ffffffdd'); }
  }],
  ['#1fb0b8', (g) => {
    fill(g, P('M-1.1 -.2H1.1V.2H-1.1Z'), CREAM);
    for (const s of [-1, 1]) for (let i = -6; i < 7; i++) fill(g, circ(i * 0.165, s * 0.25, 0.1), '#148c96');
  }],
  ['#ff9a24', (g) => {
    fill(g, wavy(0.84, 0.04, 8), '#ffb84a');
    CHIPS.forEach(([x, y, r], i) => {
      fill(g, oval(x, y, r, r * 0.85, x * 3), ['#e8243f', '#fff3c9', '#7a3a24'][i % 3]);
      fill(g, oval(x - r * 0.25, y - r * 0.3, r * 0.35, r * 0.2, -0.5), '#ffffff66');
    });
  }],
  ['#f3b855', (g) => {
    fill(g, wavy(0.87, 0.035, 9), '#ea2f78');
    sprinkles(g, 3, 28, 0.42, 0.76, [CREAM, '#ffd02e', '#7fe0e0']);
    fill(g, circ(0, 0, 0.32), '#f3b855'); fill(g, circ(0, 0, 0.23), '#fdf1de');
  }],
  ['#7b3fd0', (g) => {
    turn(g, 10, () => fill(g, circ(0.7, 0, 0.25), '#b182f0'));
    turn(g, 8, () => fill(g, circ(0.46, 0, 0.22), '#d9c0fb'));
    stroke(g, circ(0, 0, 0.48), '#b182f0', 0.03);
    fill(g, circ(0, 0, 0.34), '#fffaf4'); fill(g, circ(0, 0, 0.24), '#ffc21a'); fill(g, oval(-0.08, -0.08, 0.07, 0.045, -0.6), '#ffffffaa');
  }],
  ['#6e3324', (g) => stroke(g, spiral(3.2, 0.95), '#ffb0c0', 0.15)],
  ['#eea032', (g) => {
    fill(g, circ(0, 0, 0.8), '#3d55d6');
    for (const k of [0, 1]) {
      g.save(); g.rotate((k * Math.PI) / 2 + 0.4);
      for (const x of [-0.52, -0.17, 0.18, 0.53]) { const h = Math.sqrt(0.68 - x * x), bar = P(`M${x} ${-h}V${h}`); stroke(g, bar, '#eea032', 0.17); stroke(g, bar, '#ffd070', 0.13); }
      g.restore();
    }
    stroke(g, circ(0, 0, 0.89), '#ffd070', 0.17);
  }],
  ['#ff6f9f', (g) => {
    const cream = ['#e8243f', '#ffc21a', '#22b5bc'];
    fill(g, wavy(0.86, 0.04, 11), CREAM);
    turn(g, 10, (i) => { fill(g, circ(0.68, 0, 0.13), cream[i % 3]); fill(g, circ(0.655, -0.025, 0.06), '#ffffff88'); });
    fill(g, circ(0, 0, 0.5), '#ffd3e2');
    sprinkles(g, 9, 18, 0.36, 0.47, cream, 0.08, 0.035);
    for (const [x, y, a] of [[-0.17, 0.11, 0.5], [0.19, 0.09, -0.4], [0, -0.19, 3]]) strawberry(g, x, y, 0.23, a);
  }],
];

// the sweet at the origin, R device pixels big; edge: the width of its outline in the same pixels
export function paint(g, level, R, edge = 2) {
  const [ground, marks] = SWEETS[level - 1], disc = circ(0, 0, 1);
  g.save(); g.scale(R, R);
  fill(g, disc, ground);
  g.save(); g.clip(disc); marks(g); g.restore();
  dust(g, disc, 0.4);
  stroke(g, circ(0, 0, 1 - edge / 2 / R), EDGE, edge / R);
  g.restore();
}
// the light over any of them
export function paintLight(g, R) {
  g.save(); g.scale(R, R);
  fill(g, circ(0, 0, 1), wash(g, -1, 1, '#ffffff38', '#ffffff00', '#5a1a3022'));
  fill(g, oval(-0.42, -0.6, 0.24, 0.1, -0.6), '#ffffff88');
  g.restore();
}
// one not met yet
export function paintUnknown(g, R) {
  fill(g, circ(0, 0, R), '#c08d6a99');
  g.fillStyle = CREAM; g.font = `800 ${R * 1.15}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, R * 0.08);
}
