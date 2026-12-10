#!/usr/bin/env python3
"""Draw the shallow water and the foam line.

A coast is four bands: deep sea, shallow water, foam, sand, then grass. The deep sea is SciGho's
animated cell and the sand comes from the beach pack. This tool writes the two bands that sit *on
the water*:

  shallow.png  one seamless 16 px cell of pale water, drawn at half alpha over the sea, so the tide
               still moves under the shelf and no cell has a rim
  foam.png     sixteen 16 px cells, one for each way a water cell can face land, with the foam that
               breaks on the sand only on those sides

The renderer draws the shelf on every water cell that touches land, and the foam on the sides that
face land, so a straight bank, a bay and a point all read the same way and two shallow cells join
without a line between them.

    python3 tools/shore.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TILES = ROOT / "public/sprites/tiles"
CELL = 16
FOAM = (238, 250, 246)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sea_tones():
    water = Image.open(TILES / "water.png").convert("RGB")
    px = list(water.getdata())
    px.sort(key=lambda p: p[0] * 2 + p[1] * 5 + p[2])
    n = max(1, len(px) // 6)
    return px[n // 2], px[-n // 2]


def main() -> None:
    deep, light = sea_tones()
    shallow = mix(light, (110, 224, 222), 0.6)
    # The shelf: one seamless cell, so the same tide shows through it from one cell to the next. The
    # pattern is a hash of the cell coordinates, never a border, so no square shows up on the sea.
    shelf = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    px = shelf.load()
    for y in range(CELL):
        for x in range(CELL):
            # Two close tones only, so the shelf reads as water and not as a checker of squares.
            band = (x * 3 + y * 5) % 9
            px[x, y] = (shallow if band < 7 else mix(shallow, light, 0.22)) + (255,)
    shelf.save(TILES / "shallow.png")
    print(f"wrote {TILES / 'shallow.png'} {shelf.size[0]}x{shelf.size[1]}")

    # Foam: sixteen cells, mask bits 1 = land to the west, 2 = north, 4 = east, 8 = south. The line
    # sits on the water side of the cell edge and breaks in a short dash, so it reads as surf and
    # not as a drawn border.
    sheet = Image.new("RGBA", (CELL * 4, CELL * 4), (0, 0, 0, 0))
    for mask in range(16):
        cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        p = cell.load()
        for y in range(CELL):
            for x in range(CELL):
                d = 99
                if mask & 1:
                    d = min(d, x)
                if mask & 2:
                    d = min(d, y)
                if mask & 4:
                    d = min(d, CELL - 1 - x)
                if mask & 8:
                    d = min(d, CELL - 1 - y)
                if d > 1:
                    continue
                wob = (x * 5 + y * 7 + mask * 3) % 3
                p[x, y] = FOAM + (200 if wob else 120,)
        sheet.alpha_composite(cell, ((mask % 4) * CELL, (mask // 4) * CELL))
    sheet.save(TILES / "foam.png")
    print(f"wrote {TILES / 'foam.png'} {sheet.size[0]}x{sheet.size[1]}")


if __name__ == "__main__":
    main()
