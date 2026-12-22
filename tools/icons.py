"""Draws the game's icons with the game's own sweets (sweets.js): pwpy tools/icons.py [game-kit checkout]

Three sweets in a little pile on the stripes of the awning, full bleed (the icons are maskable: the picture keeps
inside the middle 80 %, which every launcher shape keeps). Writes public/icons/*.png.
"""
import base64
import pathlib
import sys

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2] / 'game-kit')
sys.path.insert(0, str(KIT / 'e2e'))
from common import serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

GAME = pathlib.Path(__file__).resolve().parents[1]
JS = '''async ([size, inner]) => {
  const { paint, paintLight } = await import('./sweets.js');
  const { P, fill, dust } = await import('./gouache.js');
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  for (let i = 0; i < 6; i++) fill(ctx, P(`M${i * size / 6} 0h${size / 6 + 1}V${size}h${-size / 6 - 1}Z`), i % 2 ? '#fff6ea' : '#f3b3b8');
  dust(ctx, P(`M0 0H${size}V${size}H0Z`), .5);
  // [sweet, x, y, radius, turn] in units of the inner square, from its middle
  const u = (size * inner) / 2;
  for (const [level, x, y, r, a] of [[7, -0.3, 0.22, 0.66, 0.3], [4, 0.62, 0.5, 0.39, 0.2], [2, 0.5, -0.32, 0.42, 0.2]]) {
    ctx.save(); ctx.translate(size / 2 + x * u, size / 2 + y * u);
    ctx.save(); ctx.rotate(a); paint(ctx, level, r * u, Math.max(1, size / 170)); ctx.restore();
    paintLight(ctx, r * u);
    ctx.restore();
  }
  return cv.toDataURL('image/png');
}'''

with sync_playwright() as p, serve(GAME) as base:
    page = p.chromium.launch().new_page()
    page.goto(base + '/manifest.webmanifest')   # a page of the origin at its root, for the modules
    for name, size, inner in [('icon-512.png', 512, 0.66), ('icon-192.png', 192, 0.66), ('apple-touch-icon.png', 180, 0.76), ('favicon-64.png', 64, 0.94)]:
        url = page.evaluate(JS, [size, inner])
        (GAME / 'public/icons' / name).write_bytes(base64.b64decode(url.split(',', 1)[1]))
        print(name)
