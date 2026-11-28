// The game's sounds, made of the kit's notes and knocks (kit/audio.js). A merge sings higher the bigger the critter.
import { note, burst, knock, semi, vary, haptic } from './kit/audio.js';

const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];   // pentatonic
const step = (base, n) => semi(base, LADDER[Math.min(LADDER.length - 1, Math.max(0, n))]);
let landAt = 0;

export const sfx = {
  tap() { note(660, { type: 'triangle', vol: 0.12, dur: 0.1, lp: 2400 }); },
  drop() { note(620 * vary(0.03), { type: 'sine', vol: 0.1, dur: 0.12, to: 360 }); },
  // speed: how fast it fell; many at once are one knock
  land(speed, level, now) {
    if (now - landAt < 0.05) return;
    landAt = now;
    knock(Math.min(1, 0.25 + speed / 30), { f: 300 - level * 14 });
  },
  merge(level) {
    const f = step(330, level - 2);
    note(f, { type: 'triangle', vol: 0.16, dur: 0.22, lp: 3000 });
    note(f * 2, { type: 'sine', vol: 0.05, dur: 0.3, delay: 0.03 });
    burst({ type: 'bandpass', f0: 900 + level * 120, q: 1.2, vol: 0.08, dur: 0.1 });
    haptic(level > 5 ? [14, 30, 14] : 12);
  },
  // two of the biggest are gone
  top() {
    for (const [i, n] of [0, 4, 7, 12, 16].entries()) note(semi(523, n), { type: 'triangle', vol: 0.15, dur: 0.3, delay: i * 0.08, lp: 3200 });
    burst({ type: 'highpass', f0: 3000, q: 0.5, vol: 0.12, dur: 0.4 });
    haptic([20, 40, 20, 40, 30]);
  },
  // a critter met for the first time
  found() {
    for (const [i, n] of [7, 12, 16].entries()) note(semi(523, n), { type: 'sine', vol: 0.1, dur: 0.22, delay: 0.12 + i * 0.07 });
  },
  warn() { note(196, { type: 'triangle', vol: 0.1, dur: 0.12, lp: 900 }); },
  over() {
    for (const [i, n] of [7, 4, 0, -5].entries()) note(semi(330, n), { type: 'triangle', vol: 0.15, a: 0.01, dur: 0.3, delay: i * 0.14, lp: 1800 });
    haptic(40);
  },
  record() {
    for (const [i, n] of [0, 4, 7, 12].entries()) note(semi(523, n), { type: 'triangle', vol: 0.14, dur: 0.22, delay: 0.25 + i * 0.09, lp: 2600 });
  },
};
