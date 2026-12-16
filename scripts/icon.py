#!/usr/bin/env python3
"""Render the app icon and Android's adaptive-icon foreground.

    ./scripts/icon.py      # writes assets/icon.png and assets/adaptive-icon.png

The icon is a domino as a locomotive: a five | three lying on its side for
the boiler, with a smokestack, a cab, three wheels and a rail, on
terracotta. It says both halves of the name at the size of a search result,
where a domino alone reads as any dominoes game. Chosen 2026-12-16 from
eight concepts; among the top ten for "mexican train dominoes" that day,
most icons were green or blue and none was a flat terracotta.

Drawn here rather than kept only as a PNG so the source is versioned and a
tweak is a one-line change. The pips use the app's own colours for a five
and a three (src/theme.js, `pips`).

- icon.png: 1024 x 1024, no alpha. The App Store rejects an icon with an
  alpha channel, and iOS rounds the corners itself.
- adaptive-icon.png: 1024 x 1024, transparent, artwork inside the centre
  ~60%. Android masks the adaptive icon to a circle, squircle or square, and
  only the middle 66 of its 108 dp is guaranteed visible. Its background
  colour is `adaptiveIcon.backgroundColor` in app.config.js. app.config.js
  also uses this file as the Android 12+ splash icon, on the theme's
  background rather than terracotta: check how the ivory engine reads there
  before an Android launch.

Everything is drawn at 4x and scaled down, which is what smooths the edges.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
TERRACOTTA = (190, 78, 36)  # #BE4E24
IVORY = (251, 249, 244)  # #FBF9F4, a tile's face
EDGE = (133, 123, 103)  # #857B67, the line round a tile
INK = (42, 38, 32)  # #2A2620
FIVE = (10, 110, 122)  # #0A6E7A
THREE = (188, 38, 38)  # #BC2626

SIZE = 1024
SCALE = 4

# Where the pips sit on a half, as (column, row) in a 3 x 3 grid.
PIPS = {
    3: [(0, 0), (1, 1), (2, 2)],
    5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)],
}


def half(draw, cx, cy, h, count, colour):
    """One half's pips, centred on (cx, cy); `h` is the side of a half."""
    step = h * 0.27
    r = h * 0.1
    for col, row in PIPS[count]:
        x = cx + (col - 1) * step
        y = cy + (row - 1) * step
        draw.ellipse([x - r, y - r, x + r, y + r], fill=colour)


def artwork(draw, cx, cy, h):
    """The engine, centred on (cx, cy); `h` is the side of one of the
    domino's halves, so the boiler is 2h wide and h tall."""
    # The engine runs from 0.54h above the boiler's top (the stack's cap)
    # to 1.46h below it (the rail): this centres it.
    top = cy - h * 0.46
    left = cx - h

    # The smokestack with its cap, and the cab, behind the boiler.
    draw.rounded_rectangle(
        [left + h * 0.24, top - h * 0.44, left + h * 0.52, top + h * 0.2], h * 0.05, fill=IVORY
    )
    draw.rounded_rectangle(
        [left + h * 0.15, top - h * 0.54, left + h * 0.61, top - h * 0.36], h * 0.06, fill=IVORY
    )
    draw.rounded_rectangle(
        [left + h * 1.22, top - h * 0.38, left + h * 1.86, top + h * 0.2], h * 0.08, fill=IVORY
    )

    # The boiler: the domino, on its drop edge.
    drop = h * 0.09
    radius = h * 0.16
    draw.rounded_rectangle([left, top + drop, left + h * 2, top + h + drop], radius, fill=EDGE)
    draw.rounded_rectangle([left, top, left + h * 2, top + h], radius, fill=IVORY)
    bar = h * 0.024
    draw.rounded_rectangle([cx - bar, top + h * 0.14, cx + bar, top + h * 0.86], bar, fill=INK)
    half(draw, left + h * 0.5, top + h * 0.5, h, 5, FIVE)
    half(draw, left + h * 1.5, top + h * 0.5, h, 3, THREE)

    # Three wheels, and the rail under them.
    wy = top + h * 1.13
    wr = h * 0.26
    for fx in (0.33, 1.0, 1.67):
        x = left + h * fx
        draw.ellipse([x - wr, wy - wr, x + wr, wy + wr], fill=INK)
        hub = wr * 0.36
        draw.ellipse([x - hub, wy - hub, x + hub, wy + hub], fill=IVORY)
    rail = h * 0.035
    draw.rounded_rectangle(
        [left - h * 0.2, wy + wr, left + h * 2.2, wy + wr + rail * 2], rail, fill=INK
    )


def render(background, fraction):
    """`fraction` is the domino's width as a share of the canvas."""
    big = SIZE * SCALE
    im = Image.new("RGBA", (big, big), background)
    artwork(ImageDraw.Draw(im), big / 2, big / 2, big * fraction / 2)
    return im.resize((SIZE, SIZE), Image.LANCZOS)


def main():
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    render((*TERRACOTTA, 255), 0.68).convert("RGB").save(out / "icon.png", optimize=True)
    render((0, 0, 0, 0), 0.44).save(out / "adaptive-icon.png", optimize=True)
    print("wrote assets/icon.png and assets/adaptive-icon.png")


if __name__ == "__main__":
    main()
