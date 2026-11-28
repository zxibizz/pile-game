// The picture: where the jar, the next critter and the row of all critters are on the screen, and the drawing.
//
// Lengths are CSS px; the canvas transform carries the density. The critters are painted once per size into sprites
// and only turned and placed in a frame; the background and the jar are one cached layer. The page draws a frame
// only while something moves (busy()).
import { W, H, HOLD_Y, LINE, TOP, RADII, COOLDOWN, radius } from './core.js';
import { paint, COLORS, mix } from './critters.js';

const BG_TOP = '#4b3b7c', BG_BOTTOM = '#211b45';
const FLOAT = 0.9, RING = 0.42, FOUND = 0.9;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const ease = (k) => 1 - (1 - k) * (1 - k);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createView() {
  // u: px per unit of the box; (bx, by): the box's top-left; next: the bubble of the next critter; chain: the row
  const L = { w: 0, h: 0, u: 30, bx: 0, by: 0, side: false, next: { x: 0, y: 0, r: 20 }, chain: [], chainR: 10 };
  let sprites = [], small = [], grey = null, layer = null, key = '';
  let floats = [], rings = [], sparks = [], foundAt = new Float64Array(TOP + 1).fill(-9), until = 0;

  function sprite(level, R, dpr, opts) {
    const px = Math.max(4, Math.ceil(R * dpr)), cv = document.createElement('canvas');
    cv.width = cv.height = px * 2 + 2;
    const ctx = cv.getContext('2d');
    ctx.translate(px + 1, px + 1);
    paint(ctx, level, px, opts);
    return { cv, half: (px + 1) / dpr };
  }

  function layout(c, win) {
    const pad = 10, top = win.top + 62 * win.ui, bottom = win.h - win.insets.b - pad;
    const left = win.insets.l + pad, right = win.w - win.insets.r - pad;
    const availW = right - left, availH = bottom - top;
    L.w = win.w; L.h = win.h;
    L.side = availW > availH * 1.05;
    const frame = 0.3;   // the jar's glass, in units
    if (L.side) {
      // the next critter and the row are a panel to the right of the jar
      const panel = 3.7;
      L.u = Math.min((availH - 4) / (H + frame), availW / (W + 2 * frame + panel), 64);
      L.bx = left + (availW - (W + panel) * L.u) / 2; L.by = top + (availH - (H + frame) * L.u) / 2;
      const px = L.bx + (W + frame + 0.5) * L.u, cw = (panel - 0.6) / 2;
      L.next = { x: px + cw * L.u, y: L.by + 1.5 * L.u, r: 1.25 * L.u };
      L.chainR = cw * 0.43 * L.u;
      L.chain = RADII.map((_, i) => ({ x: px + ((i % 2) + 0.5) * cw * L.u, y: L.by + (4.3 + Math.floor(i / 2) * cw * 1.06) * L.u }));
    } else {
      const head = 2.3, foot = 1.5;
      L.u = Math.min(availW / (W + 2 * frame), availH / (H + head + foot + frame), 64);
      L.bx = left + (availW - W * L.u) / 2;
      L.by = top + head * L.u + Math.max(0, (availH - (H + head + foot + frame) * L.u) * 0.45);
      L.next = { x: L.bx + (W - 1.05) * L.u, y: L.by - 1.2 * L.u, r: 1.0 * L.u };
      const cw = W / TOP;
      L.chainR = cw * 0.43 * L.u;
      L.chain = RADII.map((_, i) => ({ x: L.bx + (i + 0.5) * cw * L.u, y: L.by + (H + frame + foot * 0.52) * L.u }));
    }
    const k = [L.u.toFixed(3), c.dpr, c.W, c.H, L.bx.toFixed(1), L.by.toFixed(1)].join();
    if (k !== key) {
      key = k;
      sprites = RADII.map((r, i) => sprite(i + 1, r * L.u, c.dpr));
      small = RADII.map((_, i) => sprite(i + 1, L.chainR, c.dpr));
      grey = sprite(1, L.chainR, c.dpr, { grey: true });
      layer = document.createElement('canvas'); layer.width = c.W; layer.height = c.H;
      paintLayer(layer.getContext('2d'), c.dpr);
    }
    return L;
  }

  // the background and the jar: painted once per size
  function paintLayer(ctx, dpr) {
    const u = L.u;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, L.h);
    g.addColorStop(0, BG_TOP); g.addColorStop(1, BG_BOTTOM);
    ctx.fillStyle = g; ctx.fillRect(0, 0, L.w, L.h);
    // soft far hills, so the screen is not flat
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (const [fx, fy, r] of [[0.1, 1.02, 0.42], [0.62, 1.1, 0.6], [1.0, 0.98, 0.36]]) {
      ctx.beginPath(); ctx.ellipse(fx * L.w, fy * L.h, r * L.w, r * L.w * 0.55, 0, 0, 6.2832); ctx.fill();
    }
    // the jar: glass walls and a floor, open at the top
    const x0 = L.bx, y0 = L.by, x1 = L.bx + W * u, y1 = L.by + H * u, t = 0.3 * u;
    const inner = ctx.createLinearGradient(0, y0, 0, y1);
    inner.addColorStop(0, 'rgba(255,255,255,.05)'); inner.addColorStop(1, 'rgba(255,255,255,.12)');
    ctx.fillStyle = inner;
    ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, [0, 0, 0.18 * u, 0.18 * u]); ctx.fill();
    ctx.strokeStyle = 'rgba(214, 226, 255, .5)'; ctx.lineWidth = t; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 - t / 2, y0 + t / 2); ctx.lineTo(x0 - t / 2, y1 + t / 2); ctx.lineTo(x1 + t / 2, y1 + t / 2); ctx.lineTo(x1 + t / 2, y0 + t / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = t * 0.22;
    ctx.beginPath(); ctx.moveTo(x0 - t * 0.62, y0 + t); ctx.lineTo(x0 - t * 0.62, y0 + (H * 0.45) * u); ctx.stroke();
  }

  const toX = (x) => L.bx + x * L.u, toY = (y) => L.by + y * L.u;
  // the pointer's place in the box
  const worldX = (clientX) => (clientX - L.bx) / L.u;

  function put(ctx, dpr, sp, x, y, a, k) {
    const cs = Math.cos(a) * dpr * k, sn = Math.sin(a) * dpr * k;
    ctx.setTransform(cs, sn, -sn, cs, dpr * x, dpr * y);
    ctx.drawImage(sp.cv, -sp.half, -sp.half, sp.half * 2, sp.half * 2);
  }

  const keep = (t) => { if (t > until) until = t; };
  const busy = (time) => time < until;

  // ---------- effects ----------
  function onMerge(e, time) {
    const x = toX(e.x), y = toY(e.y), top = e.level === 0, col = COLORS[(top ? e.from : e.level) - 1];
    const r = radius(top ? e.from : e.level) * L.u;
    rings.push({ x, y, r, at: time, col });
    const n = top ? 22 : 7 + Math.min(6, e.level);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + (e.x * 7 + e.y * 3), sp = (1.6 + ((i * 37) % 10) / 10) * r * (top ? 1.6 : 1);
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, at: time, life: top ? 0.9 : 0.5, col: i % 3 ? col : '#ffffff', r: Math.max(2, r * 0.11) });
    }
    floats.push({ x, y: y - r * 0.6, text: '+' + e.gain, at: time, big: e.gain >= 21, col: mix(col, '#ffffff', 0.35) });
    keep(time + FLOAT + 0.1);
  }
  // a critter met for the first time: its place in the row lights up
  function onFound(level, time) { foundAt[level] = time; keep(time + FOUND); }
  function clear() { floats = []; rings = []; sparks = []; foundAt.fill(-9); until = 0; }

  // ---------- drawing ----------
  // st: time, aim (x of the held critter), found (the biggest critter ever met), held (false hides the hand), dim
  function draw(c, game, st) {
    const { ctx, dpr } = c, { time } = st, u = L.u;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // the line: faint until something is near it, red and beating when the end is close
    const k = game.dangerK, near = k > 0 || game.bodies.some((b) => b.landed && b.y - b.r < LINE + 1.2);
    if (!st.home) {
      const beat = k > 0 ? 0.55 + 0.45 * Math.sin(time * (8 + 10 * k)) : 0;
      ctx.strokeStyle = k > 0 ? `rgba(255, 93, 108, ${0.55 + 0.45 * beat})` : `rgba(255,255,255,${near ? 0.4 : 0.16})`;
      ctx.lineWidth = Math.max(1.5, (k > 0 ? 0.1 : 0.06) * u);
      ctx.setLineDash([0.32 * u, 0.26 * u]);
      ctx.beginPath(); ctx.moveTo(toX(0.15), toY(LINE)); ctx.lineTo(toX(W - 0.15), toY(LINE)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // the hand: a guide straight down and the held critter
    const hold = st.held !== false && !game.over && !st.home;
    const hk = hold ? clamp01((1 - game.cool / COOLDOWN - 0.4) / 0.6) : 0;
    const ax = hold ? toX(game.clampX(st.aim)) : 0;
    if (hk > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${0.22 * hk})`; ctx.lineWidth = Math.max(1.5, 0.05 * u);
      ctx.setLineDash([0.18 * u, 0.3 * u]);
      ctx.beginPath(); ctx.moveTo(ax, toY(HOLD_Y + radius(game.cur))); ctx.lineTo(ax, toY(H)); ctx.stroke();
      ctx.setLineDash([]);
    }

    if (game.over && !st.home) ctx.globalAlpha = 0.6;
    for (const b of game.bodies) {
      const sp = sprites[b.level - 1];
      put(ctx, dpr, sp, toX(b.x), toY(b.y), b.a, b.r / RADII[b.level - 1]);
    }
    ctx.globalAlpha = 1;
    if (hk > 0) put(ctx, dpr, sprites[game.cur - 1], ax, toY(HOLD_Y), 0, ease(hk) * (1 + 0.1 * Math.sin(hk * Math.PI)));

    if (!st.home) {
      // the next one, in its bubble
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,.1)';
      ctx.beginPath(); ctx.arc(L.next.x, L.next.y, L.next.r, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(214, 226, 255, .35)'; ctx.lineWidth = Math.max(1.5, 0.08 * u);
      ctx.beginPath(); ctx.arc(L.next.x, L.next.y, L.next.r - 0.04 * u, 0, 6.2832); ctx.stroke();
      const nk = Math.min(1, (L.next.r * 0.72) / (RADII[game.next - 1] * u));
      put(ctx, dpr, sprites[game.next - 1], L.next.x, L.next.y, 0, nk);
      // the row of all critters: the ones met so far, the rest are question marks
      for (let i = 0; i < TOP; i++) {
        const p = L.chain[i], known = i < st.found, f = clamp01((time - foundAt[i + 1]) / FOUND);
        const s = f < 1 ? 1 + 0.7 * Math.sin(f * Math.PI) * (1 - f) * 2 : 1;
        put(ctx, dpr, known ? small[i] : grey, p.x, p.y, 0, s);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // the first run: two arrows by the held critter say "move it"
    if (st.hint && hk >= 1) {
      const y = toY(HOLD_Y), d = (radius(game.cur) + 0.5 + 0.18 * Math.sin(time * 5)) * u, s = 0.3 * u;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const dir of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(ax + dir * (d + s), y); ctx.lineTo(ax + dir * d, y - s * 0.8); ctx.lineTo(ax + dir * d, y + s * 0.8); ctx.closePath(); ctx.fill();
      }
    }

    // a merge: a ring, sparks and the points
    rings = rings.filter((q) => time < q.at + RING);
    for (const q of rings) {
      const f = (time - q.at) / RING;
      ctx.globalAlpha = (1 - f) * 0.8;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, q.r * 0.16 * (1 - f));
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.7 + 0.9 * ease(f)), 0, 6.2832); ctx.stroke();
    }
    sparks = sparks.filter((q) => time < q.at + q.life);
    for (const q of sparks) {
      const t = time - q.at, f = t / q.life, d = 1 - Math.exp(-4 * t);
      ctx.globalAlpha = 1 - f * f;
      ctx.fillStyle = q.col;
      ctx.beginPath(); ctx.arc(q.x + (q.vx * d) / 4, q.y + (q.vy * d) / 4 + 60 * t * t, q.r * (1 - 0.6 * f), 0, 6.2832); ctx.fill();
    }
    floats = floats.filter((f) => time < f.at + FLOAT);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of floats) {
      const q = clamp01((time - f.at) / FLOAT);
      const size = u * (f.big ? 0.95 : 0.7) * (q < 0.15 ? 0.6 + (0.4 * q) / 0.15 : 1);
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
      const x = Math.min(L.w - size, Math.max(size, f.x)), y = Math.max(size, f.y - u * 1.1 * ease(q));
      ctx.lineWidth = size * 0.22; ctx.strokeStyle = 'rgba(28, 20, 60, .85)'; ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.col; ctx.fillText(f.text, x, y);
    }
    ctx.globalAlpha = 1;
    if (st.home) { ctx.fillStyle = 'rgba(33, 27, 69, .45)'; ctx.fillRect(0, 0, L.w, L.h); }
  }

  return { L, layout, draw, worldX, onMerge, onFound, clear, busy };
}
