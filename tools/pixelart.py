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

from PIL import Image, ImageDraw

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
    elif cmd == "credits":
        credits()
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv)
