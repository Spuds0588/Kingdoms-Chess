#!/usr/bin/env python3
"""Draw the shallow-water coast ring.

A coast is four bands: deep sea, shallow water, foam, sand, then grass. The deep sea is SciGho's
animated cell and the sand comes from the beach pack. This tool draws the band between them as one
sprite that sits on a *land* cell:

    sand (transparent middle) | foam line | shallow water | dithered edge into the deep sea

The renderer draws it on every land cell that touches water, a quarter of a cell larger than the
cell on each side, so the ring lies on the water and the sand shows through the middle. One sprite
handles a straight coast, a bay and a point, and a narrow channel gets a shelf on both sides.

    python3 tools/shore.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sprites/tiles/shore.png"

SIZE = 32  # the cell is the middle 16 px; the shelf reaches 8 px out on every side
FOAM = (236, 250, 246)
# Mask bits: 1 = water to the west, 2 = north, 4 = east, 8 = south. A cell carries the band only on
# the sides that face water, so a sand cell with land beside it has no line along that side.
SIDES = ((1, "W"), (2, "N"), (4, "E"), (8, "S"))


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sea_tones():
    water = Image.open(ROOT / "public/sprites/tiles/water.png").convert("RGB")
    px = list(water.getdata())
    px.sort(key=lambda p: p[0] * 2 + p[1] * 5 + p[2])
    n = max(1, len(px) // 6)
    return px[n // 2], px[-n // 2]


def main() -> None:
    deep, light = sea_tones()
    shallow = mix(light, (255, 255, 255), 0.46)
    mid = mix(light, (255, 255, 255), 0.2)
    sheet = Image.new("RGBA", (SIZE * 4, SIZE * 4), (0, 0, 0, 0))
    for mask in range(16):
        cell = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        px = cell.load()
        for y in range(SIZE):
            for x in range(SIZE):
                out_w, out_n, out_e, out_s = x < 8, y < 8, x > 23, y > 23
                if not ((out_w and mask & 1) or (out_n and mask & 2) or (out_e and mask & 4) or (out_s and mask & 8)):
                    continue  # no water on that side: no band, and the cell itself stays clear
                dx = 6 - x if out_w else x - 23 if out_e else 0
                dy = 6 - y if out_n else y - 23 if out_s else 0
                d = max(dx, dy)
                wob = (x * 5 + y * 7) % 3
                if d <= 1 + (1 if wob == 0 else 0):
                    # The foam breaks on the sand: one step of it, and it is never pure white.
                    px[x, y] = FOAM + (205,)
                elif d <= 5:
                    # The shelf, a little deeper with every step away from the foam.
                    t = (d - 2) / 4
                    px[x, y] = mix(shallow, mid, t) + (200,)
                elif (x + y) % 2 == 0:
                    # The outer step dithers into the deep sea, so the shelf has no drawn rim.
                    px[x, y] = mix(mid, deep, 0.45) + (150,)
        sheet.alpha_composite(cell, ((mask % 4) * SIZE, (mask // 4) * SIZE))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(f"wrote {OUT} {sheet.size[0]}x{sheet.size[1]}")


if __name__ == "__main__":
    main()
