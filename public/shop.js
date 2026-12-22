// The sweet shop around the pile: the awning, the wall, the counter and the jar; and the title on the wall.
import { CREAM, P, circ, fill, stroke, wash, dust } from './gouache.js';

const TEAL = '#276a70', RIM = '#599d99';

// s: w, h — the screen; awning — where its edge hangs; k — the size of the interface; jar {x, y, w, h} — the inside
export function paintShop(g, { w, h, awning, k, jar }) {
  const all = new Path2D(); all.rect(0, 0, w, h);
  fill(g, all, wash(g, 0, h, '#fbe3dc', '#fdf1de', '#fbe6d2'));
  // stripes with round ends; an even number of them
  const n = Math.max(6, 2 * Math.round(w / (78 * k))), sw = w / n, r = sw / 2, y = awning - r;
  for (let i = 0; i < n; i++) fill(g, P(`M${i * sw} 0H${(i + 1) * sw}V${y}A${r} ${r} 0 0 1 ${i * sw} ${y}Z`), i % 2 ? '#fff6ea' : '#f3b3b8');
  // the counter the jar stands on
  const top = jar.y + jar.h - 13 * k;
  fill(g, P(`M0 ${top}H${w}V${h}H0Z`), '#e9c49b');
  fill(g, P(`M0 ${top}H${w}V${top + 9 * k}H0Z`), '#f5dab8');
  for (let q = top + 72 * k; q < h; q += 46 * k) stroke(g, P(`M0 ${q}H${w}`), '#d9ae8255', 2);
  dust(g, all, 0.55);
  // the jar: its inside and the glass around it
  const { x, y: y0 } = jar, x1 = x + jar.w, y1 = y0 + jar.h, c = 13 * k, d = 4 * k;
  const inside = P(`M${x} ${y0}H${x1}V${y1 - c}Q${x1} ${y1} ${x1 - c} ${y1}H${x + c}Q${x} ${y1} ${x} ${y1 - c}Z`);
  fill(g, inside, wash(g, y0, y1, '#fffef259', '#fff8dfba', '#fff5dbdf'));
  dust(g, inside, 0.45);
  const glass = P(`M${x - d} ${y0 + 2}V${y1 - c}Q${x - d} ${y1 + d} ${x + c} ${y1 + d}H${x1 - c}Q${x1 + d} ${y1 + d} ${x1 + d} ${y1 - c}V${y0 + 2}`);
  stroke(g, glass, RIM, 10 * k); stroke(g, glass, '#c0e6d8', 6 * k);
  for (const q of [x - d, x1 + d]) stroke(g, P(`M${q} ${y0 + 2 * k}v${4 * k}`), RIM, 12 * k);
}

// the plate with the next sweet
export function paintPlate(g, R) { fill(g, circ(0, 0, R), CREAM); stroke(g, circ(0, 0, R * 0.91), '#f0b3ba', R * 0.06); }

// ---------- the title ----------
// Letters drawn with a brush, 42 high: [width, path]. Names in other scripts are set in the phone's own font.
const LETTERS = {
  A: [29, 'M0 42L14 0L29 42M6 29H23'], C: [25, 'M25 7Q19 0 13 0Q0 1 0 21Q0 41 13 42Q20 42 25 35'], D: [26, 'M0 0V42Q26 42 26 21Q26 0 0 0Z'],
  E: [21, 'M21 0H0V42H21M0 21H17'], G: [27, 'M25 7Q19 0 13 0Q0 1 0 21Q0 41 13 42Q27 41 27 24H16'],
  H: [26, 'M0 0V42M26 0V42M0 21H26'], I: [0, 'M0 0V42'], K: [28, 'M0 0V42M26 0L2 21L28 42'], L: [20, 'M0 0V42H20'],
  N: [26, 'M0 42V0L26 42V0'], O: [30, 'M15 0Q0 1 0 21Q0 41 15 42Q30 41 30 21Q30 1 15 0Z'],
  R: [25, 'M0 42V0Q24 -2 24 11Q24 23 0 23M11 23L25 42'], S: [24, 'M23 6Q18 0 12 0Q1 1 1 11Q2 19 12 21Q24 24 24 31Q23 42 12 42Q4 42 0 35'],
  T: [27, 'M0 0H27M13.5 0V42'], U: [26, 'M0 0V27Q1 42 13 42Q25 42 26 27V0'],
  B: [25, 'M0 0V42Q25 43 25 31Q25 21 0 21Q22 21 22 10Q22 -1 0 0'], W: [38, 'M0 0L10 42L19 12L28 42L38 0'], Z: [26, 'M0 0H26L0 42H26'],
  '\u00c9': [21, 'M21 0H0V42H21M0 21H17M9 -12L15 -18'], '\u0141': [22, 'M3 0V42H22M-4 26L13 15'],
  '\u0412': [25, 'M0 0V42Q25 43 25 31Q25 21 0 21Q22 21 22 10Q22 -1 0 0'], '\u041a': [28, 'M0 0V42M27 0L2 21L28 42'], '\u0423': [29, 'M0 0L15 25M29 0L8 42'],
  '\u0421': [25, 'M25 7Q19 0 13 0Q0 1 0 21Q0 41 13 42Q20 42 25 35'], '\u041d': [26, 'M0 0V42M26 0V42M0 21H26'], '\u042f': [25, 'M25 42V0Q1 -2 1 11Q1 23 25 23M14 23L0 42'],
  '\u0428': [36, 'M0 0V42H36V0M18 0V42'], '\u0418': [26, 'M0 0V42L26 0V42'],
};
const COLORS = [TEAL, '#d65e42', '#427e77', '#e7932a'];

// fits the name into maxW x maxH CSS px and sizes the canvas for it
export function paintTitle(cv, name, lang, maxW, maxH, dpr) {
  const up = [...name.normalize('NFC').toLocaleUpperCase(lang)], drawn = up.every((c) => c === ' ' || LETTERS[c]);
  const chars = drawn ? up : [...name], font = '900 46px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', g = cv.getContext('2d');
  g.font = font;
  const list = [];
  let x = 0;
  for (const ch of chars) {
    if (ch === ' ') { x += 20; continue; }
    const w = drawn ? LETTERS[ch][0] * 0.78 : g.measureText(ch).width;
    list.push({ ch, x: x + w / 2, w });
    x += w + (drawn ? 16.5 : 5);
  }
  const wide = x + 14, high = 92, k = Math.min(maxW / wide, maxH / high, 1.9);
  cv.width = Math.ceil(wide * k * dpr); cv.height = Math.ceil(high * k * dpr);
  cv.style.width = wide * k + 'px'; cv.style.height = high * k + 'px';
  g.scale(k * dpr, k * dpr); g.translate(drawn ? 15 : 9, 52);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const mid = x / 2;
  for (let pass = 0; pass < 3; pass++) {
    list.forEach((q, i) => {
      const f = (q.x - mid) / mid, c = ['#609d93', '#fff9e9', COLORS[i % 4]][pass];
      g.save(); g.translate(q.x, -4 + 9 * f * f + (i % 2) * 2 + (pass ? 0 : 3)); g.rotate(0.17 * f + (i % 2 ? 0.035 : -0.035));
      if (drawn) { g.scale(0.78, 1); g.translate(-LETTERS[q.ch][0] / 2, -21); stroke(g, P(LETTERS[q.ch][1]), c, pass === 2 ? 10 : 17); }
      else { g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = c; if (pass < 2) g.strokeText(q.ch, 0, 0); g.fillText(q.ch, 0, 0); }
      g.restore();
    });
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const all = new Path2D(); all.rect(0, 0, cv.width, cv.height);
  g.globalCompositeOperation = 'source-atop'; dust(g, all, 0.52);
}
