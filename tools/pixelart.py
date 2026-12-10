#!/usr/bin/env python3
"""Pixel-art workshop for Kingdoms Chess.

Everything sits on the 16 px world grid and 48 px chess frame. Use this instead of
hand-cropping so the source rects in src/render/assets.ts match the real pixels.

  python3 tools/pixelart.py grid public/sprites/tiles/TilesetNature.png --zoom 2
  python3 tools/pixelart.py crop <src> 32,48,16,16 out.png --zoom 8
  python3 tools/pixelart.py sheet <src> --cell 16 --out /tmp/tiles
  python3 tools/pixelart.py credits            # verify every shipped asset is credited
  python3 tools/pixelart.py icons              # the rook mark: title crop, PWA icons, favicon

Nearest-neighbour only. No smoothing, no AI art.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "assets.manifest.json"


def save(im: Image.Image, out: str) -> None:
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    print(f"wrote {out} {im.size[0]}x{im.size[1]}")


def grid(src: str, cell: int, zoom: int, out: str) -> None:
    """Labelled cell grid. Cell (col,row) top-left is (col*cell, row*cell)."""
    im = Image.open(ROOT / src).convert("RGBA")
    scale = zoom
    big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    d = ImageDraw.Draw(big)
    for x in range(0, im.width, cell):
        d.line([(x * scale, 0), (x * scale, big.height)], fill=(255, 0, 0, 200))
    for y in range(0, im.height, cell):
        d.line([(0, y * scale), (big.width, y * scale)], fill=(255, 0, 0, 200))
    for row in range(im.height // cell):
        for col in range(im.width // cell):
            if (col + row) % 2 == 0:
                d.text((col * cell * scale + 2, row * cell * scale + 1), f"{col},{row}", fill=(255, 255, 0))
    save(big, out)


def crop(src: str, rect: str, out: str, zoom: int) -> None:
    x, y, w, h = (int(v) for v in rect.split(","))
    im = Image.open(ROOT / src).convert("RGBA").crop((x, y, x + w, y + h))
    if zoom > 1:
        im = im.resize((w * zoom, h * zoom), Image.NEAREST)
    save(im, out)


def sheet(src: str, cell: int, out: str) -> None:
    """Split a tileset into editable cell tiles: <out>/r<row>c<col>.png."""
    im = Image.open(ROOT / src).convert("RGBA")
    Path(out).mkdir(parents=True, exist_ok=True)
    n = 0
    for row in range(im.height // cell):
        for col in range(im.width // cell):
            tile = im.crop((col * cell, row * cell, col * cell + cell, row * cell + cell))
            if tile.getbbox():
                tile.save(Path(out) / f"r{row}c{col}.png")
                n += 1
    print(f"wrote {n} tiles to {out}")


def recolor(src: str, out: str, mode: str) -> None:
    """Remap an asset onto a palette, or run auto-contrast greyscale with a tint.

    `recolor in.png out.png auto:0.86,0.86,0.92` keeps every pixel's spread (grass tufts
    survive as stone speckle). `... beige` snaps to the 1987 menu ramp instead.
    """
    if mode.startswith("auto"):
        tint = [1.0, 1.0, 1.0]
        if ":" in mode:
            tint = [float(c) for c in mode.split(":", 1)[1].split(",")]
        im = Image.open(ROOT / src).convert("RGBA")
        px = im.load()
        lums = [0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2] for p in im.getdata() if p[3]]
        lo, hi = min(lums), max(lums)
        span = (hi - lo) or 1
        mean = sum(lums) / len(lums)
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if not a:
                    continue
                # Keep the base tone, use a third of the source spread for texture.
                v = 30 + (0.65 * ((mean - lo) / span) + 0.35 * ((0.299 * r + 0.587 * g + 0.114 * b - lo) / span)) * 210
                px[x, y] = (min(255, int(v * tint[0])), min(255, int(v * tint[1])), min(255, int(v * tint[2])), a)
        save(im, out)
        return
    ramps = {
        "beige": [(26, 24, 20), (75, 70, 61), (138, 131, 117), (207, 200, 182), (240, 235, 222)],
        "stone": [(18, 18, 22), (62, 62, 70), (112, 112, 122), (166, 167, 176), (214, 216, 222)],
        "carpet": [(28, 6, 8), (72, 12, 16), (118, 22, 26), (166, 38, 42), (208, 68, 68)],
    }
    ramp = ramps[mode]
    lums = [0.299 * r + 0.587 * g + 0.114 * b for r, g, b in ramp]
    im = Image.open(ROOT / src).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            l = 0.299 * r + 0.587 * g + 0.114 * b
            px[x, y] = (*ramp[min(range(len(lums)), key=lambda k: abs(lums[k] - l))], a)
    save(im, out)


ROOK_ART = (6, 7, 36, 67)  # the measured art box inside one 48 px chess frame


def rook_marks() -> tuple[Image.Image, Image.Image]:
    """The project mark: the top two thirds of the black rook, and the top third of the white one."""
    src = Image.open(ROOT / "public/sprites/chess/rook.png").convert("RGBA")
    x, y, w, h = ROOK_ART
    big = src.crop((48 + x, y, 48 + x + w, y + (h * 2) // 3))
    small = src.crop((x, y, x + w, y + h // 3))
    return big, small


def icons() -> None:
    """The title mark and every icon it feeds: the rook crown on the board's own dark tile."""
    big, small = rook_marks()
    save(big, str(ROOT / "public/sprites/ui/rook-title.png"))
    # The app icons carry the title mark; the small favicon carries the white rook's crown, so it
    # reads on a light tab as well as a dark one.
    for size, art in ((180, big), (192, big), (512, big), (32, small)):
        # A black piece needs a light board: the app icon sits on the pack's own pale board, and the
        # small favicon is the white rook's crown on the dark tile.
        light = size >= 64
        icon = Image.new("RGBA", (size, size), (222, 214, 193, 255) if light else (20, 18, 14, 255))
        if light:
            d = ImageDraw.Draw(icon)
            step = size // 8
            for i in range(8):
                for j in range(8):
                    if (i + j) % 2:
                        d.rectangle([i * step, j * step, (i + 1) * step - 1, (j + 1) * step - 1], fill=(203, 194, 171, 255))
        inner = int(size * (0.72 if size >= 64 else 0.9))
        ratio = min(inner / art.width, inner / art.height)
        scaled = art.resize((max(1, int(art.width * ratio)), max(1, int(art.height * ratio))), Image.NEAREST)
        icon.alpha_composite(scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2))
        name = f"favicon-{size}.png" if size == 32 else f"icon-{size}.png"
        save(icon, str(ROOT / f"public/icons/{name}"))


IRON = (86, 88, 100, 255)
IRON_DARK = (54, 56, 66, 255)
IRON_LIGHT = (134, 136, 150, 255)
IRON_BORE = (22, 22, 28, 255)
WOOD = (166, 99, 58, 255)
WOOD_DARK = (105, 57, 32, 255)
WOOD_LIGHT = (208, 152, 100, 255)
STONE = (128, 128, 132, 255)
STONE_DARK = (86, 86, 92, 255)


def siege() -> None:
    """The two field guns, drawn here on the 16 px grid: a cannon and a catapult, no pack art.

    A cannon points right; the renderer mirrors it for a gun that points left.
    """
    cannon = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(cannon)
    d.rectangle([2, 10, 13, 13], fill=WOOD)
    d.line([2, 13, 13, 13], fill=WOOD_DARK)
    d.ellipse([2, 11, 6, 15], fill=WOOD_DARK, outline=(38, 22, 12, 255))
    d.ellipse([9, 11, 13, 15], fill=WOOD_DARK, outline=(38, 22, 12, 255))
    d.point([4, 13], fill=WOOD_LIGHT)
    d.point([11, 13], fill=WOOD_LIGHT)
    d.rectangle([1, 6, 14, 9], fill=IRON)
    d.line([1, 6, 14, 6], fill=IRON_LIGHT)
    d.line([1, 9, 14, 9], fill=IRON_DARK)
    d.rectangle([1, 5, 5, 10], fill=IRON)
    d.line([1, 5, 5, 5], fill=IRON_LIGHT)
    d.rectangle([12, 5, 14, 10], fill=IRON_LIGHT)
    d.rectangle([13, 6, 14, 9], fill=IRON_BORE)
    save(cannon, str(ROOT / "public/sprites/props/cannon.png"))

    cat = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(cat)
    d.rectangle([1, 12, 14, 14], fill=WOOD)
    d.line([1, 14, 14, 14], fill=WOOD_DARK)
    d.line([3, 12, 7, 4], fill=WOOD_DARK, width=2)
    d.line([12, 12, 8, 4], fill=WOOD_DARK, width=2)
    d.line([6, 4, 9, 4], fill=WOOD_LIGHT)
    # The arm is cocked back over the frame, with a stone in its cup.
    d.line([7, 6, 13, 3], fill=WOOD_LIGHT)
    d.line([7, 7, 13, 4], fill=WOOD)
    d.rectangle([12, 1, 14, 3], fill=WOOD_DARK)
    d.point([13, 1], fill=STONE)
    d.point([13, 2], fill=STONE_DARK)
    d.ellipse([2, 11, 5, 14], fill=WOOD_DARK, outline=(38, 22, 12, 255))
    d.ellipse([10, 11, 13, 14], fill=WOOD_DARK, outline=(38, 22, 12, 255))
    save(cat, str(ROOT / "public/sprites/props/catapult.png"))


# The fortress gate, from the temple sheet: the pack's own pitched roof and its own battlemented
# arch. The wall is cut on the middle of its archway and mirrored, so the gate is whole and no piece
# of the sheet is cut in half. The pack draws a gateway as a hole, so a dark hall is laid behind it.
# The castle gate, in the temple's own stone. A crop of the sheet's gate ends in the middle of a
# course, which reads as a half-drawn sprite, so the gate is built as one whole castle from the
# temple's palette: a tower on each side, a curtain wall between them, a battlement over the gate, a
# pitched roof and an arched doorway cut through to the dark hall. Nothing is cut at the edges: the
# towers, the battlements, the roof and the plinth are all inside the sprite.
GATE_W, GATE_H = 128, 104
BRICK = (172, 116, 64, 255)
MORTAR = (124, 87, 72, 255)
STONE = (166, 133, 124, 255)
LIGHT = (206, 176, 138, 255)
PLINTH = (96, 78, 62, 255)
HALL = (18, 15, 22, 255)
ROOF = (198, 158, 112, 255)
ROOF_DARK = (128, 88, 58, 255)
SHADOW = (40, 32, 28, 180)
FLAG = (162, 54, 48, 255)


def courses(d: ImageDraw.ImageDraw, box: tuple[int, int, int, int]) -> None:
    """Brick courses inside `box`: a course every eight pixels, the joints staggered."""
    x0, y0, x1, y1 = box
    d.rectangle([x0, y0, x1, y1], fill=BRICK)
    for i, y in enumerate(range(y0, y1 + 1, 8)):
        d.line([(x0, y + 7), (x1, y + 7)], fill=MORTAR)
        for x in range(x0 - 8 + (8 if i % 2 else 0), x1 + 1, 16):
            d.line([(max(x0, x), y), (min(x1, x + 1), y + 6)], fill=MORTAR)


def merlons(d: ImageDraw.ImageDraw, x0: int, x1: int, top: int, bottom: int) -> None:
    """A battlement: light blocks with a gap between them, on a stone band."""
    d.rectangle([x0, bottom - 3, x1, bottom], fill=LIGHT)
    for x in range(x0 + 1, x1 - 4, 10):
        d.rectangle([x, top, x + 6, bottom - 4], fill=LIGHT)
        d.line([(x, top), (x + 6, top)], fill=STONE)


def gate() -> None:
    """`public/sprites/props/fortress.png`: one whole castle gate, towers, roof and plinth."""
    out = Image.new("RGBA", (GATE_W, GATE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    plinth_top = GATE_H - 8
    tower_w, wall_top, tower_top = 26, 40, 18
    left, right = 0, GATE_W - tower_w - 1
    # The curtain wall between the towers, on the same courses as they are.
    courses(d, (tower_w - 1, wall_top, GATE_W - tower_w, plinth_top - 1))
    merlons(d, tower_w - 1, GATE_W - tower_w, wall_top - 12, wall_top)
    # A tower each side, its batter (the wider foot a castle tower stands on) and its battlement.
    for x0 in (left, right):
        courses(d, (x0, tower_top, x0 + tower_w - 1, plinth_top - 1))
        d.rectangle([x0 - 2, plinth_top - 6, x0 + tower_w + 1, plinth_top - 1], fill=STONE)
        merlons(d, x0, x0 + tower_w - 1, tower_top - 12, tower_top)
        # Arrow slits: two dark lines per tower, so the tower reads as a wall and not a block.
        for y in (tower_top + 18, tower_top + 38):
            d.rectangle([x0 + 11, y, x0 + 14, y + 9], fill=HALL)
            d.line([(x0 + 11, y), (x0 + 11, y + 9)], fill=STONE)
        # A pennant on a pole, so the castle flies its court's colours.
        cx = x0 + tower_w // 2
        d.line([(cx, tower_top - 22), (cx, tower_top - 12)], fill=STONE)
        d.polygon([(cx + 1, tower_top - 22), (cx + 9, tower_top - 19), (cx + 1, tower_top - 16)], fill=FLAG)
    # The gate tower: a pitched roof over the doorway, dark under the eaves, so the gate reads as a
    # building that faces the field rather than as a hole in a wall.
    cx = GATE_W // 2
    roof_l, roof_r, roof_base = cx - 22, cx + 22, wall_top + 2
    d.polygon([(roof_l, roof_base), (cx, roof_base - 22), (roof_r, roof_base)], fill=ROOF, outline=ROOF_DARK)
    for i in range(1, 6):
        d.line([(roof_l + i * 4, roof_base - 1), (cx, roof_base - 22 + i * 4)], fill=ROOF_DARK)
        d.line([(roof_r - i * 4, roof_base - 1), (cx, roof_base - 22 + i * 4)], fill=ROOF_DARK)
    d.rectangle([roof_l - 1, roof_base, roof_r + 1, roof_base + 3], fill=ROOF_DARK)
    # The doorway: an arch cut through to the dark hall, framed in light stone with a keystone.
    door_w, door_h, spring = 28, 26, 11
    floor = plinth_top
    for grow, colour in ((3, LIGHT), (1, STONE), (0, HALL)):
        l, r = cx - door_w // 2 - grow, cx + door_w // 2 + grow
        top = floor - door_h - spring - grow
        d.rectangle([l, floor - door_h + grow, r, floor], fill=colour)
        d.pieslice([l, top, r, top + (r - l)], 180, 360, fill=colour)
    d.rectangle([cx - 3, floor - door_h - spring - 3, cx + 3, floor - door_h - spring + 1], fill=STONE)
    # A lantern each side of the door, the only warm light on the castle.
    for lx in (cx - door_w // 2 - 7, cx + door_w // 2 + 7):
        d.rectangle([lx, floor - 34, lx + 3, floor - 28], fill=(44, 38, 34, 255))
        d.rectangle([lx, floor - 32, lx + 3, floor - 29], fill=(236, 190, 112, 255))
    # The plinth and the shadow it casts, so the castle stands on the ground.
    d.rectangle([0, plinth_top, GATE_W - 1, GATE_H - 3], fill=PLINTH)
    d.rectangle([0, plinth_top, GATE_W - 1, plinth_top], fill=STONE)
    d.rectangle([0, GATE_H - 2, GATE_W - 1, GATE_H - 1], fill=SHADOW)
    save(out, str(ROOT / "public/sprites/props/fortress.png"))


# Standing water, in three shapes: a wide pool, a round pool and a long thin one. The colours are the
# sea's own cell, so a puddle on the field is the same water as the sea round the fleet.
# Every pool stays two pixels inside its 32 px cell, so the damp ring round it is never cut off by
# the edge of the sprite.
POOLS = (
    ((2, 11, 22, 26), (8, 7, 29, 24), (4, 16, 18, 27), (14, 9, 28, 20)),
    ((9, 11, 24, 26), (6, 14, 21, 27), (14, 12, 27, 23)),
    ((2, 14, 21, 24), (9, 11, 29, 21), (17, 15, 29, 24), (6, 15, 22, 26)),
)
# The shallows catch the sky, the middle holds the sea's own blue, the near edge sits in its own
# shadow, and the damp ground round the pool is darker than the grass it lies in.
SKY = (126, 176, 196)
SEA = (76, 104, 133)
DEEP = (58, 82, 110)
# The rim and the ripples are steps of the pool's own blue, never a bright line laid over it: a pale
# or a navy line on a 32 px pool reads as a scratch in the sprite, not as water.
RIM = (52, 72, 92)
RIPPLE = (104, 136, 158)
DAMP = (44, 56, 66)


def blend(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int, int]:
    """One colour a part of the way from `a` to `b`."""
    t = max(0.0, min(1.0, t))
    return (int(round(a[0] + (b[0] - a[0]) * t)), int(round(a[1] + (b[1] - a[1]) * t)), int(round(a[2] + (b[2] - a[2]) * t)), 255)


def puddles() -> None:
    """`public/sprites/fx/puddle.png`: three 32 px pools, sky at the far edge and shadow at the near one."""
    strip = Image.new("RGBA", (32 * len(POOLS), 32), (0, 0, 0, 0))
    for i, pool in enumerate(POOLS):
        shape = Image.new("L", (32, 32), 0)
        d = ImageDraw.Draw(shape)
        for box in pool:
            d.ellipse(box, fill=255)
        rows = [y for y in range(32) if any(shape.getpixel((x, y)) for x in range(32))]
        top, bot = rows[0], rows[-1]
        cell = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        # The ground round the pool is damp: one soft ring, a little wider than the pool, so the water
        # lies in the ground and does not sit on it like a sticker.
        damp = ImageChops.subtract(shape.filter(ImageFilter.MaxFilter(5)), shape).filter(ImageFilter.GaussianBlur(0.8))
        ring = Image.new("RGBA", (32, 32), DAMP + (0,))
        ring.putalpha(damp.point(lambda v: int(v * 0.30)))
        cell.alpha_composite(ring)
        # The water itself, row by row: the sky at the far edge, the sea across the middle, and the
        # pool's own shadow at the near edge.
        water = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        px = water.load()
        for y in range(top, bot + 1):
            t = (y - top) / max(1, bot - top)
            colour = blend(SKY, SEA, t / 0.75) if t < 0.75 else blend(SEA, DEEP, (t - 0.75) / 0.25)
            for x in range(32):
                if shape.getpixel((x, y)):
                    px[x, y] = colour
        cell.alpha_composite(water)
        # A darker line just inside the edge, so the rim reads as wet ground and not as grey stone.
        inner = ImageChops.subtract(shape, shape.filter(ImageFilter.MinFilter(3)))
        rim = Image.new("RGBA", (32, 32), RIM + (0,))
        rim.putalpha(inner.point(lambda v: 110 if v else 0))
        cell.alpha_composite(rim)
        # Two short ripples: the marks a still pool keeps on its surface. They are one step of the
        # sea's own blue, so a pool has no bright line in it at all.
        rd = ImageDraw.Draw(cell)
        for ry in (top + 9, top + 14):
            span = [x for x in range(32) if shape.getpixel((x, ry))]
            if len(span) < 14:
                continue
            x0 = span[0] + (len(span) - 6) // 2
            # Opaque: a half-transparent line drawn straight onto the cell would erase the water under it
            # and let the grass show through, which reads as a green scratch in the pool.
            rd.line([(x0, ry), (x0 + 5, ry)], fill=RIPPLE + (255,))
        strip.alpha_composite(cell, (i * 32, 0))
    save(strip, str(ROOT / "public/sprites/fx/puddle.png"))


def beach() -> None:
    """The coast pack's sand, moved to a pale beach tone.

    The set ships one sand tone only, and it is a dark brown that reads as wet earth beside this
    game's bright sea. This tool keeps the pack's own grain (every pixel moves by its own lightness),
    so the band still tiles and no cell goes flat. The source sheet lives in tools/, not in public/,
    so it is not shipped.
    """
    im = Image.open(ROOT / "tools/beach-src.png").convert("RGBA")
    px = im.load()
    clamp = lambda v: max(0, min(255, int(v)))
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            # Lightness of the pack's grain, centred on its own mid brown, drives the pale sand.
            lum = r * 0.3 + g * 0.5 + b * 0.2
            k = (lum - 118) / 255.0
            px[x, y] = (clamp(226 + k * 150), clamp(208 + k * 140), clamp(163 + k * 110), a)
    save(im, str(ROOT / "public/sprites/tiles/beach.png"))


def rock() -> None:
    """Rocky coast ground.

    The rock pack's own plateau top is a flat tan field, so this tool lays that tone in a seamless
    16 px cell with a few darker pebbles in a hash, never a border, and writes four variants. The
    cliff edge (tools/cliff.py) and the boulders are the pack's own pixels.

    The colours are the pack's: its plateau top (179,132,70), its darker speck (168,121,58) and its
    light speck (194,143,76).
    """
    sheet = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    base, dark, light = (171, 125, 64), (156, 110, 52), (186, 140, 78)
    for v in range(4):
        cell = Image.new("RGBA", (16, 16), base + (255,))
        px = cell.load()
        for y in range(16):
            for x in range(16):
                h = (x * 37 + y * 53 + v * 101) % 97
                if h < 9:
                    px[x, y] = dark + (255,)
                elif h < 13:
                    px[x, y] = light + (255,)
        sheet.alpha_composite(cell, ((v % 2) * 16, (v // 2) * 16))
    save(sheet, str(ROOT / "public/sprites/tiles/rock.png"))


def verge() -> None:
    """The grass lip that grows into a sand cell.

    A beach must not end on a ruler line. Sixteen cells, one for each side that holds grass (1 left,
    2 top, 4 right, 8 bottom): the middle of the cell is clear, and the side that faces grass carries
    the island's own grass in a ragged two to four px lip. The renderer draws it on every sand cell
    beside grass, so the two grounds meet in a broken line and not a staircase.
    """
    grass = Image.open(ROOT / "public/sprites/tiles/TilesetFloor.png").convert("RGBA")
    # The island floor's first grass cell, so the lip is the same green the field uses.
    cell = grass.crop((1 * 16, 12 * 16, 2 * 16, 13 * 16))
    gpx = cell.load()
    sheet = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for mask in range(16):
        out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        px = out.load()
        for y in range(16):
            for x in range(16):
                d = [x if mask & 1 else 99, y if mask & 2 else 99, 15 - x if mask & 4 else 99, 15 - y if mask & 8 else 99]
                if min(d) > 2 + ((x * 7 + y * 11 + mask * 5) % 3):
                    continue
                px[x, y] = gpx[x, y]
        sheet.alpha_composite(out, ((mask % 4) * 16, (mask // 4) * 16))
    save(sheet, str(ROOT / "public/sprites/tiles/verge.png"))


def credits() -> None:
    data = json.loads(MANIFEST.read_text())
    code = {".js", ".css", ".html", ".webmanifest"}
    shipped = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "public").rglob("*") if p.is_file() and p.suffix not in code)
    rows = {row["file"] for row in data["assets"]}
    missing = [f for f in shipped if f not in rows and not f.startswith("public/icons/")]
    print(f"packs: {', '.join(p['name'] + ' (' + p['license'] + ')' for p in data['packs'])}")
    print(f"assets: {len(rows)} credited, {len(shipped)} shipped files")
    if missing:
        print("NOT CREDITED:\n  " + "\n  ".join(missing))
        sys.exit(1)
    print("all shipped assets are credited")


def main(argv: list[str]) -> None:
    if len(argv) < 2:
        print(__doc__)
        return
    cmd, rest = argv[1], argv[2:]
    flag = lambda name, default: int(rest[rest.index(name) + 1]) if name in rest else default
    if cmd == "grid":
        grid(rest[0], flag("--cell", 16), flag("--zoom", 2), rest[rest.index("--out") + 1] if "--out" in rest else "/tmp/pixelart-grid.png")
    elif cmd == "crop":
        crop(rest[0], rest[1], rest[2], flag("--zoom", 1))
    elif cmd == "sheet":
        sheet(rest[0], flag("--cell", 16), rest[rest.index("--out") + 1])
    elif cmd == "recolor":
        recolor(rest[0], rest[1], rest[2])
    elif cmd == "icons":
        icons()
    elif cmd == "siege":
        siege()
    elif cmd == "gate":
        gate()
    elif cmd == "puddles":
        puddles()
    elif cmd == "beach":
        beach()
    elif cmd == "verge":
        verge()
    elif cmd == "rock":
        rock()
    elif cmd == "credits":
        credits()
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv)
