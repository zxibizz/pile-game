// The page: screens and input; the rules are in core.js, the drawing in view.js. The shell (window, canvas, sound,
// saving, updates, languages, settings) comes from kit/.
//
// The held sweet follows the finger anywhere on the screen and is let go when the finger lifts; a mouse moves it
// without a button and lets go with a click; arrows and the space bar do the same. The run is saved at every drop
// and whenever the page is left, and goes on after the page is closed.
import { IN_HUB } from './lang.js';   // first: it puts the words into the page
import { initNav, toHub } from './hubnav.js';
import { VERSION } from './version.js';
import { t, lang } from './kit/i18n.js';
import { initShell, makeCanvas, loop, view as win } from './kit/shell.js';
import { initAudio } from './kit/audio.js';
import { load, save, remove, loadSettings } from './kit/store.js';
import { initUpdate, home as updateHome } from './kit/update.js';
import { addIcons } from './kit/icons.js';
import { $, on, langSheet, settingsSheet, anySheetOpen, versionLabel } from './kit/ui.js';
import { perfStrip } from './kit/perf.js';
import { Game, W, H, TOP } from './core.js';
import { botMove } from './bot.js';
import { createView } from './view.js';
import { paintTitle } from './shop.js';
import { sfx } from './sounds.js';

addIcons({
  trophy: 'M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5 5 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5 5 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7a2 2 0 0 0-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2z',
});
const SET_KEY = 'pile.settings', SAVE_KEY = 'pile.save', RUN_KEY = 'pile.run';
const settings = loadSettings(SET_KEY, { vol: 0.6, music: 0.4, haptic: true });
// found: the biggest sweet ever met (the row under the jar shows them)
const progress = { best: 0, runs: 0, found: 0, ...load(SAVE_KEY, 1, {}) };
const saveSettings = () => save(SET_KEY, settings);
const saveProgress = () => save(SAVE_KEY, progress);
initAudio(settings);
const query = new URLSearchParams(location.search);
const OVER_CARD = 1.3;   // seconds from the end to the card

// ---------- the game ----------
// home; play; pause; over: the end, the card is coming or shown
let mode = 'home', game = null, time = 0, dirty = true, aim = W / 2, aiming = null, best0 = 0, shownScore = -1, overAt = 0, warnAt = 0, botAt = 0;
const bot = query.has('bot');
const newSeed = () => (query.has('seed') ? Number(query.get('seed')) : Math.floor(Math.random() * 4294967296)) >>> 0;
const saveRun = () => { if (game && !game.over && game.drops > 0) save(RUN_KEY, game.toJSON()); else remove(RUN_KEY); };
// the pile behind the menu: a short run played by the bot
const demo = new Game(11);
for (let i = 0; i < 6000 && demo.drops < 44; i++) { if (demo.canDrop() && i % 60 === 0) demo.drop(botMove(demo)); demo.step(); }
for (let i = 0; i < 600; i++) demo.step();
demo.events.length = 0;

// ---------- screen ----------
let c = null;
const view = createView(), L = view.L;
function resize() {
  c = makeCanvas(document.body, c);
  view.layout(c, win);
  placeHome();
  dirty = true;
}
// the home screen lies on the picture: the title on the wall over the jar (inside it on a phone on its side), the
// record under the jar's rim, the play button over the pile
const title = document.querySelector('#home h1');
title.setAttribute('aria-label', t('app.name'));
title.replaceChildren(document.createElement('canvas'));
function placeHome() {
  const wall = L.by - L.awning, jar = H * L.u, st = $('home').style;
  const [y, maxH, maxW] = L.side ? [L.by + jar * 0.15, jar * 0.24, W * L.u * 0.94] : [L.awning + wall / 2, wall * 0.92, Math.min(L.w - 20, W * L.u * 1.02)];
  paintTitle(title.firstChild, t('app.name'), lang, maxW, maxH, c.dpr);
  st.setProperty('--mid', L.bx + (W / 2) * L.u + 'px');
  st.setProperty('--title-y', y + 'px');
  st.setProperty('--best-y', L.by + (L.side ? jar * 0.36 : 28 * win.ui) + 'px');
  st.setProperty('--play-y', L.by + jar * (L.side ? 0.62 : 0.56) + 'px');
}
initShell({ resize });

const perf = perfStrip();
function hud() {
  if (game.score !== shownScore) { shownScore = game.score; $('score').textContent = String(game.score); }
  const best = Math.max(best0, game.score);
  if ($('hudBest').textContent !== String(best)) $('hudBest').textContent = String(best);
}
function found(level) {
  if (level <= progress.found) return;
  const first = progress.found > 0 || level > 5;   // the ones that come to the hand are not news
  progress.found = level; saveProgress();
  if (first) { view.onFound(level, time); sfx.found(); }
}
function drop() {
  if (mode !== 'play' || !game.canDrop()) return false;
  const b = game.drop(aim);
  if (!b) return false;
  found(b.level);
  sfx.drop(); saveRun(); dirty = true;
  return true;
}
function events() {
  for (const e of game.events) {
    if (e.type === 'merge') {
      view.onMerge(e, time);
      if (e.level) { sfx.merge(e.level); found(e.level); } else sfx.top();
    } else if (e.type === 'land') sfx.land(e.speed, e.level, time);
    else if (e.type === 'over') { mode = 'over'; overAt = time; aiming = null; sfx.over(); remove(RUN_KEY); }
  }
  game.events.length = 0;
}
loop((dt, now) => {
  const t0 = performance.now();
  time += dt;
  let moving = false;
  if (mode === 'play') {
    if (bot && time >= botAt && game.canDrop()) { aim = botMove(game); drop(); botAt = time + 0.55; }
    moving = !game.asleep;
    game.advance(dt);
    events();
    hud();
    if (mode === 'play' && game.dangerK > 0.25 && time - warnAt > 0.45) { warnAt = time; sfx.warn(); }
  }
  if (mode === 'over' && time - overAt > OVER_CARD && $('over').hidden) showOver();
  const hint = mode === 'play' && progress.runs === 0 && game.drops === 0 && !aiming;
  if (!(dirty || moving || hint || perf || view.busy(time))) return;
  dirty = false;
  if (mode === 'home') view.draw(c, demo, { time, aim: 0, found: TOP, home: true });
  else view.draw(c, game, { time, aim, found: progress.found, hint, held: mode !== 'over' });
  if (perf) { perf.draw(c.ctx, c.W, c.H, c.dpr, 'v' + VERSION); perf.frame(now, performance.now() - t0); }
});

// ---------- input ----------
const aimAt = (e) => { aim = game.clampX(view.worldX(e.clientX)); dirty = true; };
document.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || aiming !== null || e.target !== c.cv || (e.pointerType === 'mouse' && e.button !== 0)) return;
  aiming = e.pointerId;
  aimAt(e);
});
document.addEventListener('pointermove', (e) => {
  if (mode !== 'play' || e.target !== c.cv && aiming === null) return;
  if (aiming === e.pointerId || (aiming === null && e.pointerType === 'mouse')) aimAt(e);
});
document.addEventListener('pointerup', (e) => {
  if (aiming !== e.pointerId) return;
  aiming = null;
  if (mode === 'play') { aimAt(e); drop(); }
});
document.addEventListener('pointercancel', (e) => { if (aiming === e.pointerId) aiming = null; });
document.addEventListener('keydown', (e) => {
  if (anySheetOpen()) return;
  if (mode === 'play' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD')) {
    aim = game.clampX(aim + (e.code === 'ArrowLeft' || e.code === 'KeyA' ? -0.35 : 0.35)); dirty = true;
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); }
  else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
    if (document.activeElement?.tagName === 'BUTTON') return;   // the button takes it
    if (mode === 'play') drop();
    else if (mode === 'home') play(); else if (mode === 'over' && !$('over').hidden) startGame(); else if (mode === 'pause') resume();
  }
});

// ---------- screens ----------
const screens = ['home', 'pause', 'over'];
function show(id) { for (const s of screens) $(s).hidden = s !== id; $('hud').hidden = id === 'home'; dirty = true; }
function showHome() {
  mode = 'home'; aiming = null;
  show('home');
  $('bestN').textContent = String(progress.best);
  updateHome();
}
function begin(g) {
  mode = 'play'; game = g; aiming = null; aim = W / 2; best0 = progress.best; shownScore = -1; botAt = time + 0.6;
  view.clear();
  hud();
  show(null);
}
function startGame() { remove(RUN_KEY); begin(new Game(newSeed())); }
// the play button goes on with the run left in the jar, if there is one
function play() {
  const kept = query.has('seed') ? null : Game.from(load(RUN_KEY, 1, null));
  if (kept && !kept.over) begin(kept); else startGame();
}
function bank() {   // the run's result goes into the save, once
  if (!game || game.banked || game.drops === 0) return false;
  game.banked = true;
  const record = game.score > progress.best;
  if (record) progress.best = game.score;
  progress.runs++;
  saveProgress();
  return record;
}
function showOver() {
  const first = progress.runs === 0, record = bank();
  $('overScore').textContent = String(game.score);
  $('overBest').textContent = String(progress.best);
  $('over').classList.toggle('rec', record && !first);
  if (record && !first) sfx.record();
  show('over');
}
function pause() {
  if (mode !== 'play') return;
  mode = 'pause'; aiming = null; saveRun(); show('pause');
}
function resume() { mode = 'play'; show(null); }
on('btnPlay', play);
on('btnPause', pause);
on('btnResume', resume);
on('btnHome', () => { saveRun(); showHome(); });   // the run stays in the jar
on('btnAgain', () => { bank(); startGame(); });
on('btnOverAgain', startGame);
on('btnOverHome', showHome);
const langs = langSheet({ beforeReload: () => { saveProgress(); if (mode === 'play' || mode === 'pause') saveRun(); } });
const sets = settingsSheet(settings, { save: saveSettings, preview: sfx.tap });
on('btnLang', () => langs.open());
$('btnHub').hidden = !IN_HUB;   // a button back to the hub when opened inside it
$('btnHub').addEventListener('click', (e) => { e.preventDefault(); toHub(); });
// the phone's "back": in a run — the pause, on the home screen — out to the hub (hubnav.js)
initNav({ inside: () => mode !== 'home', back: () => pause() });
on('btnSet', () => sets.open());
on('btnPauseSet', () => sets.open());
// leaving the page: the run is saved as it is, and waits in the pause
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { dirty = true; return; }
  if (mode === 'play') { if (bot) saveRun(); else pause(); }
});
addEventListener('pagehide', () => { if (mode === 'play' || mode === 'pause') saveRun(); });
initUpdate({ button: $('btnUpdate'), idle: () => mode === 'home' && !anySheetOpen() });
versionLabel($('home'), VERSION);
document.title = t('app.name');
showHome();
window.__pile = { get mode() { return mode; }, get game() { return game; }, get aim() { return aim; }, progress, L, view };   // for the browser checks
