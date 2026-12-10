#!/usr/bin/env python3
"""Draw the shallow-water coast tiles.

A coast is four bands: deep sea, shallow water, sand, grass. The deep sea is SciGho's animated cell.
This tool draws the *shallow* band as sixteen 16 px cells, one for each way a cell of sea can touch
land, in the sea's own colours:

    mask bit 1 = land to the west, 2 = north, 4 = east, 8 = south

A side that touches land carries the foam line and the wet sand shadow. A side that does not touch
land fades back into the deep sea with a dither, so two shallow cells blend and the band has no drawn
edge. Cells are placed at (mask % 4, mask // 4) on a 64x64 sheet.

    python3 tools/shore.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sprites/tiles/shore.png"

FOAM = (228, 246, 241)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sea_tones():
    """The two tones of the game's own sea cell: its darkest sixth and its lightest sixth."""
    water = Image.open(ROOT / "public/sprites/tiles/water.png").convert("RGB")
    px = list(water.getdata())
    px.sort(key=lambda p: p[0] * 2 + p[1] * 5 + p[2])
    n = max(1, len(px) // 6)
    deep = px[n // 2]
    light = px[-n // 2]
    return deep, light


def main() -> None:
    deep, light = sea_tones()
    shallow = mix(light, (255, 255, 255), 0.2)
    wet = mix(shallow, deep, 0.42)
    sheet = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for mask in range(16):
        cell = Image.new("RGBA", (16, 16), shallow + (255,))
        px = cell.load()
        # A fixed dither, so neighbouring shallow cells tile as one surface.
        for y in range(16):
            for x in range(16):
                if (x * 3 + y * 5) % 7 == 0:
                    px[x, y] = mix(shallow, light, 0.45) + (255,)
                elif (x * 5 + y * 2) % 11 == 0:
                    px[x, y] = mix(shallow, deep, 0.25) + (255,)
        sides = ((1, "W"), (2, "N"), (4, "E"), (8, "S"))
        for bit, side in sides:
            if not mask & bit:
                continue
            # The foam: a band three or four pixels deep, its inner edge uneven so it never reads as
            # a straight border. One step of wet water sits behind it, then the shelf.
            for i in range(16):
                wob = (i * 7 + mask * 5) % 3
                depth = 2 + (1 if wob == 0 else 0)
                for d in range(depth + 2):
                    x, y = (i, d) if side == "N" else (i, 15 - d) if side == "S" else (d, i) if side == "W" else (15 - d, i)
                    if d < depth:
                        px[x, y] = FOAM + (255,)
                    elif d == depth:
                        px[x, y] = wet + (255,)
        # Sides without land fade into the deep sea, so the shallow band has a soft outer edge.
        for bit, side in sides:
            if mask & bit:
                continue
            for i in range(16):
                for d in range(4):
                    x, y = (i, d) if side == "N" else (i, 15 - d) if side == "S" else (d, i) if side == "W" else (15 - d, i)
                    t = (3 - d) / 4
                    # Dither out to the deep sea over the whole cell edge, so the shelf has no rim.
                    if (i + d) % 2 == 0 or d < 2:
                        px[x, y] = mix(light, deep, 0.3 + t * 0.5) + (255,)
        sheet.alpha_composite(cell, ((mask % 4) * 16, (mask // 4) * 16))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(f"wrote {OUT} {sheet.size[0]}x{sheet.size[1]}")


if __name__ == "__main__":
    main()
