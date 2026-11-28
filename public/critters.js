// The critters: eleven round faces, from the chick to the whale, drawn with canvas paths. Each is painted inside the
// unit circle (the physics knows only the disc, so nothing sticks out of it) and scaled to its radius.
// paint(ctx, level, R) draws one centred at the origin; the page keeps them as sprites.
export const NAMES = ['chick', 'mouse', 'frog', 'bunny', 'cat', 'fox', 'pig', 'panda', 'lion', 'bear', 'whale'];
export const COLORS = ['#ffd84a', '#b9c0d0', '#77d353', '#fbf1e4', '#ffa646', '#f2733a', '#ffb1c8', '#f6f6f6', '#ffcd6b', '#a8734a', '#4fa9f7'];
const INK = '#2b2440', PINK = '#ff8fb0';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (c, to, k) => { const a = hex(c), b = hex(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };

const disc = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
const oval = (ctx, x, y, rx, ry, fill, rot = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 6.2832); ctx.fill(); };
const tri = (ctx, pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]); ctx.lineTo(pts[4], pts[5]); ctx.closePath(); ctx.fill(); };
const line = (ctx, w, col = INK) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

function eyes(ctx, dx, y, r) {
  for (const s of [-1, 1]) {
    disc(ctx, s * dx, y, r, INK);
    disc(ctx, s * dx - r * 0.3, y - r * 0.35, r * 0.36, '#fff');
  }
}
const cheeks = (ctx, dx, y, r = 0.13) => { ctx.globalAlpha = 0.55; disc(ctx, -dx, y, r, PINK); disc(ctx, dx, y, r, PINK); ctx.globalAlpha = 1; };
// a smile: an arc under (x, y)
const smile = (ctx, x, y, w, lw = 0.05) => { ctx.beginPath(); ctx.arc(x, y - w * 0.4, w, 0.25 * Math.PI, 0.75 * Math.PI); line(ctx, lw); };
// a cat's mouth: two little arcs under the nose
function mouthW(ctx, y, w, lw = 0.045) {
  ctx.beginPath(); ctx.arc(-w / 2, y, w / 2, 0.1 * Math.PI, 0.9 * Math.PI); line(ctx, lw);
  ctx.beginPath(); ctx.arc(w / 2, y, w / 2, 0.1 * Math.PI, 0.9 * Math.PI); line(ctx, lw);
}
function whiskers(ctx, y, col = INK) {
  ctx.globalAlpha = 0.5;
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 0.42, y + k * 0.04); ctx.lineTo(s * 0.78, y + k * 0.14); line(ctx, 0.028, col);
  }
  ctx.globalAlpha = 1;
}

const FACES = [
  function chick(ctx) {
    for (const k of [-1, 0, 1]) oval(ctx, k * 0.13, -0.84, 0.07, 0.17, '#f0b21c', k * 0.5);
    eyes(ctx, 0.36, -0.12, 0.115);
    cheeks(ctx, 0.56, 0.14, 0.14);
    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath(); ctx.moveTo(-0.17, 0.08); ctx.lineTo(0.17, 0.08); ctx.lineTo(0, 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e46b00';
    ctx.beginPath(); ctx.moveTo(-0.12, 0.155); ctx.lineTo(0.12, 0.155); ctx.lineTo(0, 0.34); ctx.closePath(); ctx.fill();
  },
  function mouse(ctx) {
    for (const s of [-1, 1]) { disc(ctx, s * 0.66, -0.66, 0.42, '#959db2'); disc(ctx, s * 0.66, -0.66, 0.26, '#f7a9c0'); }
    eyes(ctx, 0.33, -0.1, 0.11);
    cheeks(ctx, 0.55, 0.2);
    whiskers(ctx, 0.2);
    disc(ctx, 0, 0.16, 0.095, PINK);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-0.085, 0.3, 0.17, 0.17, 0.04); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0.3); ctx.lineTo(0, 0.46); line(ctx, 0.025, '#b8bccb');
  },
  function frog(ctx) {
    oval(ctx, 0, 0.75, 0.75, 0.5, '#c4f09a');
    for (const s of [-1, 1]) {
      disc(ctx, s * 0.42, -0.5, 0.33, '#58b83a');
      disc(ctx, s * 0.42, -0.5, 0.26, '#fff');
      disc(ctx, s * 0.42, -0.47, 0.14, INK);
      disc(ctx, s * 0.42 - 0.05, -0.52, 0.05, '#fff');
    }
    cheeks(ctx, 0.62, 0.12, 0.12);
    ctx.beginPath(); ctx.arc(0, -0.28, 0.62, 0.22 * Math.PI, 0.78 * Math.PI); line(ctx, 0.055);
    disc(ctx, -0.07, -0.02, 0.025, '#3d8a27'); disc(ctx, 0.07, -0.02, 0.025, '#3d8a27');
  },
  function bunny(ctx) {
    for (const s of [-1, 1]) { oval(ctx, s * 0.8, 0.0, 0.24, 0.62, '#e8cbb8', s * 0.12); oval(ctx, s * 0.82, 0.02, 0.12, 0.46, '#f9b4c4', s * 0.12); }
    eyes(ctx, 0.3, -0.14, 0.11);
    cheeks(ctx, 0.46, 0.14);
    tri(ctx, [-0.09, 0.08, 0.09, 0.08, 0, 0.19], PINK);
    mouthW(ctx, 0.2, 0.2);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d6c6b6'; ctx.lineWidth = 0.02;
    ctx.beginPath(); ctx.roundRect(-0.08, 0.3, 0.16, 0.16, 0.035); ctx.fill(); ctx.stroke();
  },
  function cat(ctx) {
    for (const s of [-1, 1]) {
      tri(ctx, [s * 0.98, -0.42, s * 0.5, -1.05, s * 0.2, -0.62], '#e6842a');
      tri(ctx, [s * 0.8, -0.56, s * 0.52, -0.92, s * 0.36, -0.64], '#ffc0cf');
    }
    ctx.globalAlpha = 0.8;
    for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(k * 0.15, -0.9); ctx.lineTo(k * 0.13, -0.6 + Math.abs(k) * 0.06); line(ctx, 0.07, '#e07a1d'); }
    ctx.globalAlpha = 1;
    oval(ctx, 0, 0.36, 0.42, 0.3, '#ffe2bd');
    eyes(ctx, 0.36, -0.12, 0.115);
    cheeks(ctx, 0.6, 0.16);
    whiskers(ctx, 0.26);
    tri(ctx, [-0.08, 0.14, 0.08, 0.14, 0, 0.24], PINK);
    mouthW(ctx, 0.25, 0.2);
  },
  function fox(ctx) {
    for (const s of [-1, 1]) {
      tri(ctx, [s * 0.98, -0.38, s * 0.52, -1.08, s * 0.16, -0.62], '#d55a22');
      tri(ctx, [s * 0.78, -0.56, s * 0.53, -0.94, s * 0.36, -0.66], '#4a3040');
    }
    for (const s of [-1, 1]) oval(ctx, s * 0.56, 0.52, 0.56, 0.52, '#fff6ea', s * -0.5);
    oval(ctx, 0, 0.5, 0.3, 0.34, '#fff6ea');
    eyes(ctx, 0.36, -0.1, 0.105);
    cheeks(ctx, 0.6, 0.22, 0.11);
    oval(ctx, 0, 0.3, 0.12, 0.09, INK);
    smile(ctx, 0, 0.44, 0.16, 0.045);
  },
  function pig(ctx) {
    for (const s of [-1, 1]) tri(ctx, [s * 0.92, -0.5, s * 0.5, -0.98, s * 0.26, -0.6], '#f58aa8');
    eyes(ctx, 0.38, -0.2, 0.105);
    cheeks(ctx, 0.62, 0.12, 0.13);
    oval(ctx, 0, 0.2, 0.36, 0.26, '#ff8fae');
    oval(ctx, -0.13, 0.2, 0.055, 0.09, '#c4517a'); oval(ctx, 0.13, 0.2, 0.055, 0.09, '#c4517a');
    smile(ctx, 0, 0.56, 0.16, 0.045);
  },
  function panda(ctx) {
    for (const s of [-1, 1]) disc(ctx, s * 0.7, -0.7, 0.36, INK);
    for (const s of [-1, 1]) {
      oval(ctx, s * 0.38, -0.08, 0.23, 0.3, INK, s * 0.45);
      disc(ctx, s * 0.36, -0.1, 0.11, '#fff');
      disc(ctx, s * 0.35, -0.09, 0.065, INK);
    }
    cheeks(ctx, 0.6, 0.3, 0.11);
    oval(ctx, 0, 0.26, 0.11, 0.08, INK);
    mouthW(ctx, 0.34, 0.2);
  },
  function lion(ctx) {
    disc(ctx, 0, 0, 1.1, '#b5601c');
    for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.2832; disc(ctx, Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.2, '#d07a2a'); }
    for (const s of [-1, 1]) { disc(ctx, s * 0.5, -0.56, 0.2, '#ffcd6b'); disc(ctx, s * 0.5, -0.56, 0.11, '#e59a4c'); }
    disc(ctx, 0, 0.02, 0.7, '#ffcd6b');
    oval(ctx, 0, 0.32, 0.3, 0.24, '#fff0cf');
    eyes(ctx, 0.3, -0.12, 0.095);
    cheeks(ctx, 0.47, 0.14, 0.1);
    tri(ctx, [-0.1, 0.16, 0.1, 0.16, 0, 0.28], '#8a4a1a');
    mouthW(ctx, 0.29, 0.18, 0.04);
  },
  function bear(ctx) {
    for (const s of [-1, 1]) { disc(ctx, s * 0.68, -0.68, 0.36, '#845633'); disc(ctx, s * 0.68, -0.68, 0.2, '#d6a983'); }
    oval(ctx, 0, 0.3, 0.42, 0.33, '#e6c59f');
    eyes(ctx, 0.36, -0.14, 0.1);
    cheeks(ctx, 0.62, 0.14, 0.11);
    oval(ctx, 0, 0.16, 0.13, 0.095, INK);
    ctx.beginPath(); ctx.moveTo(0, 0.24); ctx.lineTo(0, 0.34); line(ctx, 0.04);
    mouthW(ctx, 0.33, 0.2, 0.04);
  },
  function whale(ctx) {
    oval(ctx, 0, 0.92, 1.0, 0.62, '#dff2ff');
    ctx.globalAlpha = 0.5;
    for (const k of [-2, -1, 0, 1, 2]) { ctx.beginPath(); ctx.moveTo(k * 0.2, 0.52 + Math.abs(k) * 0.05); ctx.lineTo(k * 0.24, 0.92); line(ctx, 0.022, '#9cc4e6'); }
    ctx.globalAlpha = 1;
    // the spout
    ctx.beginPath(); ctx.moveTo(0, -0.58); ctx.lineTo(0, -0.74); line(ctx, 0.05, '#e8f6ff');
    ctx.beginPath(); ctx.arc(-0.12, -0.74, 0.12, 0, -0.9 * Math.PI, true); line(ctx, 0.05, '#e8f6ff');
    ctx.beginPath(); ctx.arc(0.12, -0.74, 0.12, Math.PI, 1.9 * Math.PI); line(ctx, 0.05, '#e8f6ff');
    eyes(ctx, 0.52, -0.05, 0.075);
    cheeks(ctx, 0.62, 0.17, 0.09);
    ctx.beginPath(); ctx.arc(0, -0.22, 0.5, 0.3 * Math.PI, 0.7 * Math.PI); line(ctx, 0.04);
  },
];

export function paint(ctx, level, R, { grey = false } = {}) {
  const col = COLORS[level - 1];
  ctx.save();
  ctx.scale(R, R);
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.clip();
  if (grey) {
    // not met yet: a shape with a question mark
    ctx.fillStyle = 'rgba(40, 60, 90, .28)'; ctx.fillRect(-1, -1, 2, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, .6)';
    ctx.font = '800 1.2px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0.08);
    ctx.restore();
    return;
  }
  const g = ctx.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1.05);
  g.addColorStop(0, mix(col, '#ffffff', 0.3)); g.addColorStop(0.6, col); g.addColorStop(1, mix(col, '#000000', 0.16));
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  FACES[level - 1](ctx);
  ctx.beginPath(); ctx.arc(0, 0, 0.965, 0, 6.2832);
  ctx.strokeStyle = mix(level === 9 ? '#b5601c' : col, '#2b2440', 0.4); ctx.lineWidth = 0.07; ctx.stroke();
  ctx.restore();
}
