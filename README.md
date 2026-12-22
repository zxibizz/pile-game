# Sweet Tooth (pile-game)

Drop the sweets, merge the same ones: no ads, works offline.

A drop-and-merge game for the family: round sweets fall into a jar. The held one follows the finger and is let go
when the finger lifts; two of the same size that touch become one of the next size — drop, mint, chocolate, lime jelly,
macaron, cookie, donut, cupcake, roll, pie, cake; two cakes vanish for a bonus. The run ends when something that has landed stays
above the dashed line for a couple of seconds. Points: 1, 3, 6, 10 … for making the 2nd, 3rd, 4th … sweet. The row
under the jar shows the sweets met so far. The run is saved at every drop and goes on after the page is closed.

## Layout

- `public/` — the game, served as it is (no build step):
  - `core.js` — the rules, with no browser: the box, the physics of the discs (position-based, fixed steps), merging,
    the score, the end, saving a run;
  - `sweets.js` — the eleven sweets, drawn with canvas paths; `shop.js` — the shop around the jar and the title;
    `gouache.js` — the paint they share; `view.js` — the layout and the drawing (a frame is
    drawn only while something moves); `sounds.js` — sounds; `client.js` — screens and input;
  - `bot.js` — a player for the tests and for `?bot` in the browser (`?seed=N` fixes the run); `hubnav.js` — the
    phone's "back" inside the games hub; `lang.js` and `lang/<code>.js` — the game's words in 13 languages;
  - `version.js`, `sw.js` — the version and the offline cache (`tools/release.mjs` writes both);
  - `kit/` — the shell from [game-kit](https://github.com/zxibizz/game-kit): screen and canvas, sound, saving,
    updates, languages, settings. **Not edited here**: change it in game-kit and run `tools/kit-sync.mjs`.
- `server/` — Node 22 without dependencies: static files and `/healthz`.
- `test/` — `node --test test/*.test.js`: `core.test.js` (the rules, the physics at rest, the bot), `kit.test.js`
  comes from game-kit.
- `e2e/play.py` — the game in Chromium (`pwpy e2e/play.py`), screenshots in `~/tmp/e2e/pile/`.
- `tools/icons.py` — draws the icons with the game's own sweets.

## Develop

```sh
npm start                      # http://localhost:8080
node --test test/*.test.js
node tools/release.mjs --assets   # after adding or removing a file in public/
```

## Release

Every change in `public/` needs a new version, or devices stay on the old one:

```sh
node tools/release.mjs X.Y.Z   # version.js, sw.js, package.json and the offline file list
git commit -am "release: X.Y.Z" && git tag vX.Y.Z && git push origin main vX.Y.Z
```

The tag builds `ghcr.io/zxibizz/pile-game:X.Y.Z` (GitHub Actions, after the tests).

## game-kit

`kit.lock.json` records the version of game-kit and the hashes of its files. To move to another version:

```sh
node tools/kit-sync.mjs ../game-kit --ref vX.Y.Z
node --test test/*.test.js && node tools/release.mjs <next version>
```
