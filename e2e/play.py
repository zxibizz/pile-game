"""The game in Chromium: pwpy e2e/play.py [game-kit checkout]

- the home screen; play shows the held sweet; the mouse moves it and a click lets it go where the pointer is;
- two sweets of a size put side by side merge: one bigger sweet, the points on the screen;
- a finger: the sweet follows it and is let go where the finger lifts;
- the run goes on after a reload (the play button), and "start over" in the pause card starts a fresh one;
- the bot (?bot) plays a run to its end with no errors: the card shows the score, the record is kept;
- the jar, the next sweet and the row of sweets fit phones upright and on their side, a tablet and a desktop.
The shell itself (offline, update, iPhone window, languages) is checked by game-kit's e2e/shell.py.
Screenshots: ~/tmp/e2e/pile/.
"""
import pathlib
import sys

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2] / 'game-kit')
sys.path.insert(0, str(KIT / 'e2e'))
from common import Check, serve, shots, watch_errors  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

GAME = pathlib.Path(__file__).resolve().parents[1]
OUT = shots(GAME)

# the screen point of a place in the box
AT = '''([x, y]) => { const L = __pile.L; return [L.bx + x * L.u, L.by + y * L.u]; }'''
# two sweets of size 4 side by side on the floor, and a 2 away from them
PAIR = '''async () => { const { H, radius } = await import('./core.js'); const g = __pile.game, cur = g.cur;
  for (const [level, x] of [[4, 3], [4, 3 + 2 * radius(4) - 0.05], [2, 8]]) { g.cur = level; g.cool = 0; const b = g.drop(x); b.y = b.py = H - radius(level); }
  g.cur = cur; g.cool = 0; }'''
LEVELS = '__pile.game.bodies.map((b) => b.level).sort().join()'


def main():
    c = Check('pile: play')
    with sync_playwright() as p, serve(GAME) as base:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
        page = ctx.new_page()
        errors = watch_errors(page)
        page.goto(base + '/?lang=ru')
        page.wait_for_selector('#home:not([hidden])')
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / 'home.png'))
        t, r, k = (page.locator(q).bounding_box() for q in ('#home h1 canvas', '#home .row', '#btnPlay'))
        c.ok(t['x'] >= 0 and t['x'] + t['width'] <= 390 and t['y'] + t['height'] <= r['y'] + 6 and r['y'] + r['height'] < k['y'], 'the title, the record and the play button do not overlap')
        page.click('#btnPlay')
        page.wait_for_function('__pile.mode === "play"')
        page.wait_for_timeout(900)
        page.screenshot(path=str(OUT / 'hint.png'))
        c.ok(page.evaluate('__pile.game.bodies.length') == 0 and page.evaluate('__pile.game.canDrop()'), 'play: an empty jar and a sweet in the hand')

        held = page.evaluate('__pile.game.cur')
        x, y = page.evaluate(AT, [7.5, 6])
        page.mouse.move(x, y, steps=3)
        page.wait_for_timeout(100)
        c.ok(abs(page.evaluate('__pile.aim') - 7.5) < 0.05, 'the mouse moves the held sweet')
        page.mouse.down()
        page.mouse.up()
        page.wait_for_timeout(1500)
        got = page.evaluate('__pile.game.bodies.map((b) => [b.level, b.x, b.landed])')
        c.ok(len(got) == 1 and got[0][0] == held and abs(got[0][1] - 7.5) < 0.3 and got[0][2], 'a click lets it go: it lies under the pointer')

        page.evaluate('__pile.game.bodies.length = 0')
        page.evaluate(PAIR)
        page.wait_for_timeout(250)
        page.screenshot(path=str(OUT / 'merge.png'))
        page.wait_for_timeout(600)
        c.ok(page.evaluate(LEVELS) == '2,5' and page.evaluate('__pile.game.score') == 10, 'two of a size merge into the next one: 10 points')
        c.ok(page.inner_text('#score') == '10', 'the score is shown')
        c.ok(page.evaluate('__pile.progress.found') == 5, 'the new sweet is remembered in the row')

        # a finger: follows, and lets go where it lifts
        cdp = ctx.new_cdp_session(page)
        touch = lambda kind, px, py: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': px, 'y': py}]})
        x0, y0 = page.evaluate(AT, [2, 9])
        x1, _ = page.evaluate(AT, [5.5, 9])
        n = page.evaluate('__pile.game.drops')
        touch('touchStart', x0, y0)
        for i in range(1, 6):
            touch('touchMove', x0 + (x1 - x0) * i / 5, y0 + i * 4)
        page.wait_for_timeout(150)
        c.ok(abs(page.evaluate('__pile.aim') - 5.5) < 0.05 and page.evaluate('__pile.game.drops') == n, 'the sweet follows the finger and waits')
        page.screenshot(path=str(OUT / 'finger.png'))
        touch('touchEnd', 0, 0)
        page.wait_for_timeout(200)
        last = page.evaluate('__pile.game.bodies[__pile.game.bodies.length - 1].x')
        c.ok(page.evaluate('__pile.game.drops') == n + 1 and abs(last - 5.5) < 0.05, 'lifting the finger lets it go there')
        page.wait_for_timeout(1500)

        # the run survives a reload
        kept = page.evaluate('[__pile.game.score, __pile.game.drops, __pile.game.bodies.length]')
        page.reload()
        page.wait_for_selector('#home:not([hidden])')
        page.click('#btnPlay')
        page.wait_for_function('__pile.mode === "play"')
        c.ok(page.evaluate('[__pile.game.score, __pile.game.drops, __pile.game.bodies.length]') == kept, 'after a reload the play button goes on with the same run')
        page.wait_for_timeout(400)
        page.click('#btnPause')
        page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / 'pause.png'))
        page.click('#btnAgain')
        page.wait_for_timeout(300)
        c.ok(page.evaluate('__pile.game.drops') == 0 and page.evaluate('__pile.game.bodies.length') == 0, 'start over: a fresh run')
        c.ok(page.evaluate('__pile.progress.best') == kept[0], f'the run left behind is banked: best {kept[0]}')

        # the bot plays to the end
        page.goto(base + '/?bot&seed=5&lang=ru')
        page.wait_for_selector('#home:not([hidden])')
        page.click('#btnPlay')
        page.wait_for_timeout(9000)
        page.screenshot(path=str(OUT / 'bot.png'))
        page.wait_for_selector('#over:not([hidden])', timeout=300000)
        page.wait_for_timeout(900)
        page.screenshot(path=str(OUT / 'over.png'))
        s = page.evaluate('__pile.game.score')
        c.ok(s > 0 and page.inner_text('#overScore') == str(s) and page.evaluate('__pile.progress.best') >= s, f'the bot\'s run ends with the card: {s} points')
        page.click('#btnOverHome')
        c.ok(page.inner_text('#bestN') == str(page.evaluate('__pile.progress.best')), 'the record is on the home screen')
        page.click('#btnPlay')
        page.wait_for_timeout(300)
        c.ok(page.evaluate('__pile.game.drops') == 0, 'after the end the play button starts a fresh run')
        ctx.close()

        # other screens: everything inside the window, nothing under the top row
        for name, w, h in [('small', 320, 568), ('side', 844, 390), ('tablet', 1024, 768), ('tablet-up', 768, 1024), ('desk', 1440, 900)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True)
            page = ctx.new_page()
            errors += watch_errors(page)
            page.goto(base + '/?seed=7&lang=ru&bot')
            page.click('#btnPlay')
            page.wait_for_timeout(6000)
            page.screenshot(path=str(OUT / f'{name}.png'))
            box = page.evaluate('''async () => { const { W, H } = await import('./core.js'); const L = __pile.L, r = document.getElementById('hud').getBoundingClientRect();
              const xs = [L.bx, L.bx + W * L.u, L.next.x - L.next.r, L.next.x + L.next.r, ...L.chain.flatMap((q) => [q.x - L.chainR, q.x + L.chainR])];
              const ys = [L.by, L.by + H * L.u, L.next.y - L.next.r, L.next.y + L.next.r, ...L.chain.flatMap((q) => [q.y - L.chainR, q.y + L.chainR])];
              return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys), hud: r.bottom, u: L.u }; }''')
            c.ok(box['l'] >= 0 and box['r'] <= w and box['b'] <= h and box['t'] >= box['hud'] - 1 and box['u'] >= 14,
                 f'{name} {w}×{h}: the jar, the next sweet and the row fit ({box["u"]:.1f} px per unit)')
            c.ok(page.evaluate('__pile.game.drops') >= 5, f'{name}: the run goes')
            ctx.close()
        c.ok(not errors, f'no errors in the console: {errors[:3]}')
    c.done()


main()
