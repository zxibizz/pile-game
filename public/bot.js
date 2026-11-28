// A player for the tests and for ?bot in the browser: where to let the held critter go.
//
// It looks straight down: if a critter of the same size lies open to the sky, it aims at it; otherwise at the deepest
// place the held one fits into, bigger ones kept to the left. No look-ahead and no physics — an ordinary careful
// player, not a strong one.
import { W, H, radius } from './core.js';

// the height (y) at which a disc of radius r let go at x comes to rest on what lies there, and what it touches first
function landing(game, x, r) {
  let y = H - r, on = null;
  for (const b of game.bodies) {
    const dx = Math.abs(b.x - x), rs = b.r + r;
    if (dx >= rs) continue;
    const top = b.y - Math.sqrt(rs * rs - dx * dx);
    if (top < y) { y = top; on = b; }
  }
  return { y, on };
}

export function botMove(game) {
  const r = radius(game.cur);
  let best = null, bestV = -Infinity;
  const tryAt = (x0) => {
    const x = game.clampX(x0), l = landing(game, x, r);
    let v = l.y;                                             // deeper is better
    if (l.on && l.on.level === game.cur) v += 6;             // it will merge at once
    else if (l.on && l.on.level < game.cur) v -= 1.5;        // not on top of a smaller one: it gets buried
    v -= Math.abs(x / W - (1 - game.cur / 6)) * 0.8;         // small ones to the right, big ones to the left
    if (v > bestV) { bestV = v; best = x; }
  };
  for (let k = 0; k <= 24; k++) tryAt(r + ((W - 2 * r) * k) / 24);
  for (const b of game.bodies) if (b.level === game.cur) tryAt(b.x);
  return best;
}
