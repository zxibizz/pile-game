// The rules, with no browser: the box, the critters and their physics, merging, the score, the end of a run, saving.
//
// A box W wide and H tall, y grows downwards, the floor is at y = H. A critter is a disc of one of TOP sizes. The
// player lets the held one (`cur`) go from HOLD_Y at any x; two of the same size that touch become one of the next
// size, where they met; two of the biggest vanish. The run ends when something that has already landed stays above
// LINE for OVER_TIME seconds (lying on something: a critter in the air does not count).
//
// The physics is position-based: every step the discs move by their speed, overlaps are pushed apart (a few passes,
// heavier discs move less), and the speed is what the disc really moved. Nothing bounces, piles stand still. A pass
// over the contacts then lets friction turn sliding into rolling. Fixed steps of DT, so a run is the same on every
// device and can be saved at any moment and go on.
export const W = 10, H = 14.5, HOLD_Y = 1.25, LINE = 2.6;
export const RADII = [0.42, 0.54, 0.68, 0.83, 1.0, 1.19, 1.4, 1.63, 1.89, 2.18, 2.5];
export const TOP = RADII.length;
export const DROPPABLE = [5, 5, 4, 3, 2];   // the sizes that come to the hand (1…), by weight
export const DT = 1 / 120, OVER_TIME = 2.2, COOLDOWN = 0.42;
export const TOP_BONUS = 100;
const G = 42, ITER = 8, GROW = 0.14, MU = 0.5, MAX_V = 60, SLEEP_V2 = 0.02, STILL_STEPS = 90, TOUCH = 0.03, PUSH_V = 3.5;

export const radius = (level) => RADII[level - 1];
// points for making a critter of this size: 1, 3, 6, 10 …
export const pointsFor = (level) => (level * (level - 1)) / 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// mulberry32 on a state kept in the game
function rnd(g) {
  g.s = (g.s + 0x6d2b79f5) >>> 0;
  let t = g.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const DROP_SUM = DROPPABLE.reduce((a, b) => a + b, 0);

// keeps a disc's speed within what this step allows (set in step())
function calm(b) {
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > b.cap) { b.vx *= b.cap / sp; b.vy *= b.cap / sp; }
  if (b.vy < b.up) b.vy = b.up;
}

function body(id, level, x, y) {
  const r = radius(level);
  return { id, level, x, y, px: x, py: y, vx: 0, vy: 0, a: 0, w: 0, r, r0: r, grow: 1, landed: false, age: 0, dead: false, push: 0, hit: false, floor: false, floorPush: 0, wall: 0, fall: 0, cap: 0, up: 0 };
}

export class Game {
  constructor(seed = 1) {
    this.seed = seed >>> 0; this.s = this.seed;
    this.bodies = []; this.uid = 1;
    this.score = 0; this.drops = 0; this.maxLevel = 0;
    this.cool = 0; this.danger = 0; this.still = 0; this.acc = 0;
    this.over = false; this.banked = false;
    this.events = [];   // what happened since the page last looked: merge, land, over
    this.cur = this.pick(); this.next = this.pick();
  }

  pick() {
    let k = rnd(this) * DROP_SUM;
    for (let i = 0; i < DROPPABLE.length; i++) { k -= DROPPABLE[i]; if (k < 0) return i + 1; }
    return 1;
  }

  // where the held critter can hang
  clampX(x, level = this.cur) { const r = radius(level); return clamp(x, r + 0.02, W - r - 0.02); }
  canDrop() { return !this.over && this.cool <= 0; }

  drop(x) {
    if (!this.canDrop() || !Number.isFinite(x)) return null;
    const b = body(this.uid++, this.cur, this.clampX(x), HOLD_Y);
    this.bodies.push(b);
    if (b.level > this.maxLevel) this.maxLevel = b.level;
    this.cur = this.next; this.next = this.pick();
    this.cool = COOLDOWN; this.drops++; this.still = 0;
    return b;
  }

  // nothing moves and nothing is pending: steps can be skipped until the next drop
  get asleep() { return this.still >= STILL_STEPS && this.cool <= 0 && this.danger === 0; }
  // 0…1: how close the end is
  get dangerK() { return clamp(this.danger / OVER_TIME, 0, 1); }

  // real time → fixed steps
  advance(dt) {
    if (this.over) return;
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= DT) {
      this.acc -= DT;
      if (!this.asleep) this.step();
      if (this.over) { this.acc = 0; break; }
    }
  }

  step() {
    if (this.over) return;
    const bs = this.bodies, n = bs.length, h = DT;
    if (this.cool > 0) this.cool = Math.max(0, this.cool - h);
    for (const b of bs) {
      b.vy += G * h;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_V) { b.vx *= MAX_V / sp; b.vy *= MAX_V / sp; }
      b.px = b.x; b.py = b.y;
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
      b.age += h; b.push = 0; b.hit = false;
      if (b.grow < 1) {
        b.grow = Math.min(1, b.grow + h / GROW);
        const k = 1 - (1 - b.grow) * (1 - b.grow);
        b.r = b.r0 + (radius(b.level) - b.r0) * k;
      }
    }

    // overlaps: pairs and walls, a few passes; a pair's contact is kept once, with all it was pushed
    const contacts = [], seen = new Map(), merges = [];
    for (let it = 0; it < ITER; it++) {
      for (let i = 0; i < n; i++) {
        const a = bs[i];
        for (let j = i + 1; j < n; j++) {
          const b = bs[j], rs = a.r + b.r, dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 >= rs * rs) {
            // lying side by side they only just touch: that is enough to merge
            if (it === 0 && a.level === b.level && d2 < (rs + TOUCH) * (rs + TOUCH) && a.grow >= 0.6 && b.grow >= 0.6) merges.push({ a, b });
            continue;
          }
          const d = Math.sqrt(d2);
          let nx = 0, ny = -1;
          if (d > 1e-9) { nx = dx / d; ny = dy / d; }
          const ov = rs - d, ma = a.r * a.r, mb = b.r * b.r, wa = mb / (ma + mb), wb = 1 - wa;
          a.x -= nx * ov * wa; a.y -= ny * ov * wa;
          b.x += nx * ov * wb; b.y += ny * ov * wb;
          const key = i * n + j;
          let c = seen.get(key);
          if (!c) {
            c = { a, b, nx, ny, push: 0 };
            seen.set(key, c); contacts.push(c);
            if (a.level === b.level && a.grow >= 0.6 && b.grow >= 0.6) merges.push(c);
          }
          c.nx = nx; c.ny = ny; c.push += ov;
        }
      }
      for (const b of bs) {
        if (b.x < b.r) { b.push += b.r - b.x; b.x = b.r; b.wall = 1; b.hit = true; }
        else if (b.x > W - b.r) { b.push += b.x - (W - b.r); b.x = W - b.r; b.wall = 2; b.hit = true; }
        if (b.y > H - b.r) { b.floorPush += b.y - (H - b.r); b.y = H - b.r; b.floor = true; b.hit = true; }
      }
    }

    // The speed is what the disc really moved — but being pushed out of an overlap must not throw it: a critter that
    // grows after a merge, or is squeezed in a tight pile, would shoot out of the jar. A push alone gives PUSH_V at most.
    for (const b of bs) {
      const before = Math.hypot(b.vx, b.vy);
      b.fall = b.vy; b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h;
      // faster than before only up to PUSH_V in all (step after step the pushes would add up); nor does a hard
      // landing bounce it back up
      b.cap = Math.max(before, PUSH_V); b.up = Math.min(b.fall, -PUSH_V);
      calm(b);
    }

    // friction: sliding at a contact becomes rolling, as far as the pressure allows
    for (const c of contacts) {
      const { a, b, nx, ny } = c, tx = -ny, ty = nx, ma = a.r * a.r, mb = b.r * b.r;
      const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - b.w * b.r - a.w * a.r;
      const jn = (c.push * (ma * mb)) / (ma + mb) / h;
      const jt = clamp(-vt / (3 / ma + 3 / mb), -MU * jn, MU * jn);
      b.vx += (tx * jt) / mb; b.vy += (ty * jt) / mb; a.vx -= (tx * jt) / ma; a.vy -= (ty * jt) / ma;
      b.w -= (2 * jt) / (mb * b.r); a.w -= (2 * jt) / (ma * a.r);
      a.hit = b.hit = true;
      this.touch(a); this.touch(b);
    }
    for (const b of bs) {
      const m = b.r * b.r;
      if (b.floor) {   // the floor: its normal is (0, 1), the tangent (-1, 0)
        const vt = b.vx - b.w * b.r, jn = (b.floorPush * m) / h, jt = clamp((-vt * m) / 3, -MU * jn, MU * jn);
        b.vx += jt / m; b.w -= (2 * jt) / (m * b.r);
        this.touch(b);
      }
      if (b.wall) {    // a side wall: slippery, only the spin is calmed
        b.w *= 0.98;
      }
      b.floor = false; b.floorPush = 0; b.wall = 0;
      calm(b);   // friction under a hard push is a push too
      b.w *= 1 - 1.2 * h;
      b.vx *= 1 - 0.3 * h;
      // at rest a pile only trembles: let it stand
      if (b.hit || b.landed) {
        const v2 = b.vx * b.vx + b.vy * b.vy;
        if (v2 < SLEEP_V2) { b.vx *= 0.8; b.vy *= 0.8; b.w *= 0.9; }
      }
    }

    // merges: each critter takes part in one a step
    let merged = false;
    for (const c of merges) {
      const { a, b } = c;
      if (a.dead || b.dead) continue;
      a.dead = b.dead = true; merged = true;
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      if (a.level >= TOP) {
        this.score += TOP_BONUS;
        this.events.push({ type: 'merge', x, y, level: 0, from: a.level, gain: TOP_BONUS });
        continue;
      }
      const m = body(this.uid++, a.level + 1, x, y);
      m.r = m.r0 = a.r; m.grow = 0;
      m.vx = (a.vx + b.vx) / 2; m.vy = (a.vy + b.vy) / 2; m.w = (a.w + b.w) / 2;
      m.a = a.a; m.landed = a.landed || b.landed; m.age = Math.max(a.age, b.age);
      bs.push(m);
      const gain = pointsFor(m.level);
      this.score += gain;
      if (m.level > this.maxLevel) this.maxLevel = m.level;
      this.events.push({ type: 'merge', x, y, level: m.level, from: a.level, gain, id: m.id });
    }
    if (merged) this.bodies = bs.filter((b) => !b.dead);

    // the end: something that has landed stays above the line
    let high = false, moving = merged;
    for (const b of this.bodies) {
      // above the line and lying on something: one thrown up or still falling is not the end
      if (b.landed && b.hit && b.y - b.r < LINE) high = true;
      if (b.grow < 1 || b.vx * b.vx + b.vy * b.vy > SLEEP_V2 * 2 || Math.abs(b.w) > 0.3) moving = true;
    }
    this.still = moving ? 0 : this.still + 1;
    if (high) {
      this.danger += h;
      if (this.danger >= OVER_TIME) { this.over = true; this.events.push({ type: 'over' }); }
    } else this.danger = Math.max(0, this.danger - 2 * h);
  }

  // the first touch of a critter is its landing
  touch(b) {
    if (b.landed) return;
    b.landed = true;
    this.events.push({ type: 'land', x: b.x, y: b.y, level: b.level, speed: Math.abs(b.fall) });
  }

  toJSON() {
    return {
      v: 1, seed: this.seed, s: this.s, uid: this.uid, score: this.score, drops: this.drops, maxLevel: this.maxLevel,
      cool: this.cool, danger: this.danger, cur: this.cur, next: this.next,
      bodies: this.bodies.map((b) => [b.level, b.x, b.y, b.vx, b.vy, b.a, b.w, b.grow, b.r0, b.landed ? 1 : 0, b.age]),
    };
  }

  // a saved run, or null when it is not one
  static from(o) {
    if (!o || o.v !== 1 || !Array.isArray(o.bodies) || o.bodies.length > 400) return null;
    const lvl = (v, top) => Number.isInteger(v) && v >= 1 && v <= top;
    const nums = [o.seed, o.s, o.uid, o.score, o.drops, o.maxLevel, o.cool, o.danger];
    if (!nums.every((v) => Number.isFinite(v) && v >= 0) || !lvl(o.cur, DROPPABLE.length) || !lvl(o.next, DROPPABLE.length)) return null;
    const g = new Game(o.seed);
    g.s = o.s >>> 0; g.uid = o.uid; g.score = o.score; g.drops = o.drops; g.maxLevel = o.maxLevel;
    g.cool = Math.min(o.cool, COOLDOWN); g.danger = Math.min(o.danger, OVER_TIME - DT); g.cur = o.cur; g.next = o.next;
    for (const q of o.bodies) {
      if (!Array.isArray(q) || q.length !== 11 || !lvl(q[0], TOP) || !q.every(Number.isFinite)) return null;
      const b = body(g.uid++, q[0], clamp(q[1], 0, W), clamp(q[2], -H, H));
      b.vx = q[3]; b.vy = q[4]; b.a = q[5]; b.w = q[6];
      b.grow = clamp(q[7], 0, 1); b.r0 = clamp(q[8], RADII[0], b.r);
      if (b.grow < 1) { const k = 1 - (1 - b.grow) * (1 - b.grow); b.r = b.r0 + (radius(b.level) - b.r0) * k; }
      b.landed = !!q[9]; b.age = q[10];
      g.bodies.push(b);
    }
    return g;
  }
}
