// The rules: dropping, the physics at rest, merging, the score, the end of a run, saving, and the bot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, W, H, LINE, HOLD_Y, RADII, TOP, DT, OVER_TIME, COOLDOWN, TOP_BONUS, DROPPABLE, radius, pointsFor } from '../public/core.js';
import { botMove } from '../public/bot.js';

const run = (g, seconds) => { for (let i = 0; i < seconds / DT && !g.over; i++) g.step(); };
// a critter of any size put straight into the box
function put(g, level, x, y) {
  const cur = g.cur;
  g.cur = level; g.cool = 0;
  const b = g.drop(x);
  b.y = b.py = y;
  g.cur = cur; g.cool = 0;
  return b;
}
const inside = (g) => g.bodies.every((b) => Number.isFinite(b.x + b.y + b.vx + b.vy + b.a + b.w) && b.x >= b.r - 1e-6 && b.x <= W - b.r + 1e-6 && b.y <= H - b.r + 1e-6);
function deepest(g) {
  let m = 0;
  for (let i = 0; i < g.bodies.length; i++) for (let j = i + 1; j < g.bodies.length; j++) {
    const a = g.bodies[i], b = g.bodies[j];
    m = Math.max(m, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
  }
  return m;
}

test('sizes: each critter is bigger than the one before, the biggest takes half the box, the hand fits under the top', () => {
  for (let i = 1; i < TOP; i++) assert.ok(RADII[i] > RADII[i - 1] * 1.1);
  assert.ok(RADII[TOP - 1] * 2 <= W * 0.5 + 1e-9);
  assert.ok(HOLD_Y - radius(DROPPABLE.length) > 0 && HOLD_Y + radius(DROPPABLE.length) < LINE);
  assert.deepEqual([2, 3, 4, 11].map(pointsFor), [1, 3, 6, 55]);
});

test('dropping: the hand keeps inside the walls, waits a moment between drops, and the same seed deals the same critters', () => {
  const g = new Game(7), h = new Game(7);
  const first = g.cur, second = g.next;
  assert.ok(first >= 1 && first <= DROPPABLE.length);
  const b = g.drop(-5);
  assert.equal(b.level, first);
  assert.ok(Math.abs(b.x - radius(first)) < 0.05 && b.y === HOLD_Y);
  assert.equal(g.cur, second);
  assert.equal(g.drop(5), null, 'not at once');
  assert.equal(g.drop(NaN), null);
  run(g, COOLDOWN + 0.02);
  assert.ok(g.drop(99).x > W - radius(second) - 0.05);
  const seq = (q) => { const out = []; for (let i = 0; i < 40; i++) { out.push(q.cur); q.cool = 0; q.drop(1 + (i % 8)); q.bodies.length = 0; } return out; };
  const a = seq(new Game(3));
  assert.deepEqual(a, seq(new Game(3)));
  assert.notDeepEqual(a, seq(new Game(4)));
  assert.equal(new Set(a).size, DROPPABLE.length, 'every droppable size comes');
  assert.equal(h.cur, first);
});

test('merging: two of a size become one of the next where they met, others just lie side by side', () => {
  const g = new Game(1);
  put(g, 3, 3, H - radius(3)); put(g, 3, 3 + 2 * radius(3) - 0.05, H - radius(3));
  put(g, 5, 8, H - radius(5));
  run(g, 0.5);
  assert.deepEqual(g.bodies.map((b) => b.level).sort(), [4, 5]);
  assert.equal(g.score, pointsFor(4));
  const m = g.bodies.find((b) => b.level === 4);
  assert.ok(Math.abs(m.x - (3 + radius(3))) < 0.3 && Math.abs(m.r - radius(4)) < 1e-9, 'grown to its size, where they met');
  const e = g.events.find((q) => q.type === 'merge');
  assert.deepEqual([e.level, e.from, e.gain], [4, 3, 6]);
  assert.equal(g.maxLevel, 5);

  const d = new Game(1);
  put(d, 2, 4, H - radius(2)); put(d, 3, 4 + radius(2) + radius(3) - 0.02, H - radius(3));
  run(d, 1);
  assert.equal(d.bodies.length, 2);
  assert.equal(d.score, 0);
});

test('merging: a chain goes on by itself, and two of the biggest vanish for a bonus', () => {
  const g = new Game(1);
  // a column, one straight above another: 1 + 1 → 2, on a 2 → 3, on a 3 → 4
  let y = H;
  for (const level of [3, 2, 1, 1]) { y -= radius(level); put(g, level, 5, y - (level === 1 ? 0.2 : 0)); y -= radius(level); }
  run(g, 3);
  assert.deepEqual(g.bodies.map((b) => b.level), [4]);
  assert.equal(g.score, 1 + 3 + 6);

  const t = new Game(1);
  put(t, TOP, radius(TOP), H - radius(TOP)); put(t, TOP, W - radius(TOP) - 0.01, H - radius(TOP));
  run(t, 0.3);
  assert.equal(t.bodies.length, 0);
  assert.equal(t.score, TOP_BONUS);
  assert.equal(t.events.find((q) => q.type === 'merge').level, 0);
});

test('physics: a pile comes to rest inside the box, nothing sunk into anything, and then sleeps', () => {
  const g = new Game(12);
  let k = 0;
  for (let i = 0; i < 26; i++) {
    g.drop(0.6 + ((k = (k * 7 + 3) % 11) / 10) * (W - 1.2));
    run(g, 0.6);
    assert.ok(inside(g), `drop ${i}`);
  }
  run(g, 4);
  assert.ok(g.bodies.length >= 5);
  assert.ok(deepest(g) < 0.03, `overlap ${deepest(g)}`);
  assert.ok(g.bodies.every((b) => Math.hypot(b.vx, b.vy) < 0.2), 'still');
  assert.ok(g.asleep, 'asleep');
  const before = JSON.stringify(g.toJSON());
  g.advance(0.05);
  assert.equal(JSON.stringify(g.toJSON()), before, 'a sleeping pile is not stepped');
  assert.ok(g.bodies.every((b) => b.landed));
});

test('physics: a critter rolls off a bigger one instead of balancing on it', () => {
  const g = new Game(1);
  put(g, 7, 5, H - radius(7));
  const b = put(g, 2, 5.4, H - 2 * radius(7) - radius(2) - 0.5);
  run(g, 3);
  assert.ok(b.y > H - radius(2) - 0.01, 'on the floor');
  assert.ok(Math.abs(b.a) > 0.5, 'it turned on the way');
});

test('physics: nothing is thrown out of the jar — not by a merge growing in a tight pile, not by a hard landing', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const g = new Game(seed);
    let steps = 0, r = seed * 77;
    while (!g.over && g.drops < 300) {
      if (g.canDrop() && steps % 66 === 0) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; g.drop(seed % 2 ? botMove(g) : (r / 4294967296) * W); }
      g.step(); steps++;
      for (const b of g.bodies) {
        if (!b.landed) continue;
        assert.ok(b.y - b.r > -0.5, `seed ${seed}: a critter at ${b.y.toFixed(2)} is leaving the jar`);
        assert.ok(b.vy > -8, `seed ${seed}: thrown up at ${(-b.vy).toFixed(1)}`);
      }
      g.events.length = 0;
    }
  }
});

test('the end: a critter in the air above the line does not end the run', () => {
  const g = new Game(1);
  put(g, 6, 5, H - radius(6));
  const b = put(g, 3, 5, 1.5);
  b.landed = true;   // as if thrown up from the pile
  for (let i = 0; i < 40; i++) { b.y = b.py = 1.5; b.vx = b.vy = 0; run(g, 0.1); assert.equal(g.danger, 0); }
  assert.ok(!g.over);
});

test('the end: what has landed and stays above the line ends the run; a critter on its way down does not', () => {
  const g = new Game(1);
  // a column of different sizes up to above the line
  let y = H;
  for (const level of [8, 9, 8, 7]) { y -= radius(level); put(g, level, 5, y); y -= radius(level); }
  assert.ok(y < LINE);
  run(g, 0.2);
  assert.ok(g.dangerK > 0 && !g.over);
  run(g, OVER_TIME * 3);
  if (!g.over) {
    // the column fell apart: nothing is above the line any more, the danger is gone
    assert.ok(g.bodies.every((b) => b.y - b.r >= LINE - 0.01));
    assert.equal(g.danger, 0);
  } else {
    assert.equal(g.events.filter((e) => e.type === 'over').length, 1);
    assert.equal(g.drop(5), null, 'no drops after the end');
  }

  // a box filled to the brim does end
  const f = new Game(2);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 2; i++) put(f, 9 + ((row + i) % 2), 2.6 + i * 4.8, H - 2.3 - row * 4.4);
  run(f, OVER_TIME + 1.5);
  assert.ok(f.over, 'over');
  const n = f.score; f.step(); f.advance(1);
  assert.equal(f.score, n);

  const d = new Game(3);
  for (let i = 0; i < 12; i++) { d.drop(1 + (i * 3.7) % 8); run(d, 1.2); assert.equal(d.danger, 0, `drop ${i}`); }
});

test('saving: a run saved at any moment goes on exactly as it would have', () => {
  const g = new Game(21);
  for (let i = 0; i < 9; i++) { g.drop(1 + (i * 2.9) % 8); run(g, 0.5); }
  g.drop(4); run(g, 0.1);   // one in the air
  const copy = Game.from(JSON.parse(JSON.stringify(g.toJSON())));
  assert.ok(copy);
  for (let i = 0; i < 5; i++) {
    run(g, 0.7); run(copy, 0.7);
    g.drop(2 + i); copy.drop(2 + i);
  }
  run(g, 2); run(copy, 2);
  const strip = (o) => ({ ...o, uid: 0 });
  assert.deepEqual(strip(copy.toJSON()), strip(g.toJSON()));
  assert.ok(g.score > 0);
});

test('saving: what is not a run is refused', () => {
  const ok = new Game(5); ok.drop(3); run(ok, 1);
  const o = ok.toJSON();
  assert.ok(Game.from(o));
  for (const bad of [null, 1, {}, { ...o, v: 2 }, { ...o, bodies: 'x' }, { ...o, cur: 9 }, { ...o, next: 0 }, { ...o, score: NaN }, { ...o, score: -1 },
    { ...o, bodies: [[1, 2, 3]] }, { ...o, bodies: [[99, 1, 1, 0, 0, 0, 0, 1, 0.4, 1, 1]] }, { ...o, bodies: [[1, 1, 1, 0, 0, 0, Infinity, 1, 0.4, 1, 1]] }]) {
    assert.equal(Game.from(bad), null, JSON.stringify(bad));
  }
});

test('the bot: plays whole runs with nothing broken, and better than dropping at random', () => {
  const play = (seed, pick) => {
    const g = new Game(seed);
    let steps = 0;
    while (!g.over && g.drops < 600) {
      if (g.canDrop() && (g.asleep || steps % 84 === 0)) g.drop(pick(g));
      g.step(); steps++;
      if (steps % 240 === 0) assert.ok(inside(g), `seed ${seed}`);
      g.events.length = 0;
    }
    assert.ok(g.over || g.drops >= 600);
    return g;
  };
  let r = 99, bot = 0, random = 0, big = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const g = play(seed, botMove);
    bot += g.score; big = Math.max(big, g.maxLevel);
    assert.ok(g.score >= 80 && g.drops >= 25, `seed ${seed}: ${g.score}`);
    random += play(seed, () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r / 4294967296) * W; }).score;
  }
  assert.ok(big >= 8, `the bot reaches the big ones: ${big}`);
  assert.ok(bot > random * 1.15, `bot ${bot}, random ${random}`);
});
