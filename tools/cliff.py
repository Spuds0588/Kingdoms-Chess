#!/usr/bin/env python3
"""Draw the cliff edge of a rocky coast.

A rocky coast does not have a beach: the ground is rock, and it ends in a wall. This tool draws the
edge of that wall as one sprite that sits on a *land* cell, on the sides that face the sea:

    lit lip | lip | dark crest | shadow | the rock ground

Sixteen cells, one for each way a land cell can face the sea. The band lies inside the cell, so it
never paints over a plank or the next land cell. The tones are sampled from Mushra Games' Brown Rock
Tileset, so the edge belongs to the same rock as the ground.

    python3 tools/cliff.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sprites/tiles/cliff.png"

CELL = 32  # 32 px, drawn at one board cell
LIP_LIGHT = (214, 172, 106)
LIP = (186, 140, 78)
LIP_DARK = (150, 104, 52)
CREST = (110, 62, 30)
FACE = (128, 73, 32)


def main() -> None:
    sheet = Image.new("RGBA", (CELL * 4, CELL * 4), (0, 0, 0, 0))
    for mask in range(16):
        cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        px = cell.load()
        for y in range(CELL):
            for x in range(CELL):
                # Distance inward from the cell edge: 0 is the very edge, 15 the middle.
                d = 99
                if mask & 1:
                    d = min(d, x)
                if mask & 2:
                    d = min(d, y)
                if mask & 4:
                    d = min(d, CELL - 1 - x)
                if mask & 8:
                    d = min(d, CELL - 1 - y)
                if d == 99:
                    continue
                # The lip is not a ruler: it steps by a pixel here and there.
                w = (x * 7 + y * 5 + mask * 3) % 5
                d = d + (1 if w == 0 else 0)
                grain = (x * 13 + y * 29) % 11
                if d <= 1:
                    # The rim is broken by the sea: a few pixels of the very edge are cut away, so
                    # the rock does not end on a ruler line.
                    if (x * 7 + y * 11 + mask * 5) % 9 == 0:
                        continue
                    px[x, y] = LIP_LIGHT + (255,)
                elif d <= 5:
                    px[x, y] = (LIP_DARK if grain == 0 else LIP) + (255,)
                elif d <= 7:
                    px[x, y] = LIP_DARK + (255,)
                elif d <= 10:
                    px[x, y] = CREST + (255,)
                elif d <= 14:
                    a = max(0, 220 - (d - 11) * 55)
                    px[x, y] = FACE + (a,)
        sheet.alpha_composite(cell, ((mask % 4) * CELL, (mask // 4) * CELL))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(f"wrote {OUT} {sheet.size[0]}x{sheet.size[1]}")


if __name__ == "__main__":
    main()
