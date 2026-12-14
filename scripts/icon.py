#!/usr/bin/env python3
"""Render the app icon and Android's adaptive-icon foreground.

    ./scripts/icon.py      # writes assets/icon.png and assets/adaptive-icon.png

A placeholder until the app has a design: one upright domino, a five over a
three, in the Paper theme's colours (src/theme.js). Drawn here rather than
kept only as a PNG so the source is versioned and a tweak is a one-line
change.

- icon.png: 1024 x 1024, no alpha. The App Store rejects an icon with an
  alpha channel, and iOS rounds the corners itself.
- adaptive-icon.png: 1024 x 1024, transparent, artwork inside the centre
  ~60%. Android masks the adaptive icon to a circle, squircle or square, and
  only the middle 66 of its 108 dp is guaranteed visible. app.config.js also
  uses this file as the Android 12+ splash icon, which gets the same kind of
  circular crop.

Everything is drawn at 4x and scaled down, which is what smooths the edges.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BACKGROUND = (243, 239, 230)  # #F3EFE6, Paper's background
FACE = (251, 249, 244)  # #FBF9F4, a raised card's face
EDGE = (200, 189, 164)  # #C8BDA4, a hard drop edge
INK = (42, 38, 32)  # #2A2620

SIZE = 1024
SCALE = 4

# Where the pips sit on a half, as (column, row) in a 3 x 3 grid.
PIPS = {
    3: [(0, 0), (1, 1), (2, 2)],
    5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)],
}


def half(draw, cx, cy, w, count):
    """One half's pips, centred on (cx, cy); `w` is the domino's width."""
    step = w * 0.27
    r = w * 0.085
    for col, row in PIPS[count]:
        x = cx + (col - 1) * step
        y = cy + (row - 1) * step
        draw.ellipse([x - r, y - r, x + r, y + r], fill=INK)


def artwork(draw, cx, cy, h):
    """The domino, centred on (cx, cy), `h` its height (twice its width)."""
    w = h / 2
    r = w * 0.16
    edge = h * 0.035
    top = cy - h / 2 - edge / 2
    left = cx - w / 2
    # The drop edge, then the face over all but its bottom strip.
    draw.rounded_rectangle([left, top, left + w, top + h + edge], r, fill=EDGE)
    draw.rounded_rectangle([left, top, left + w, top + h], r, fill=FACE)
    # The bar between the halves.
    bar = h * 0.012
    inset = w * 0.14
    mid = top + h / 2
    draw.rounded_rectangle([left + inset, mid - bar, left + w - inset, mid + bar], bar, fill=INK)
    half(draw, cx, top + h / 4, w, 5)
    half(draw, cx, top + h * 3 / 4, w, 3)


def render(background, fraction):
    big = SIZE * SCALE
    im = Image.new("RGBA", (big, big), background)
    artwork(ImageDraw.Draw(im), big / 2, big / 2, big * fraction)
    return im.resize((SIZE, SIZE), Image.LANCZOS)


def main():
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    render((*BACKGROUND, 255), 0.7).convert("RGB").save(out / "icon.png", optimize=True)
    render((0, 0, 0, 0), 0.52).save(out / "adaptive-icon.png", optimize=True)
    print("wrote assets/icon.png and assets/adaptive-icon.png")


if __name__ == "__main__":
    main()
