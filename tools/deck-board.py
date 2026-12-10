"""Lay the fleet's hulls out as one sea board: ships alongside, planks between them.

`tools/fleet.py` cut the artist's own hulls out of the pack's Tiled map. In that map the hulls lay
end to end, bow to stern, which is never how ships board. This tool takes the two hulls from
`tools/deck-src.png`, puts them alongside one another, adds a second copy of the small hull at the
stern so the fleet is three ships long, joins them with plain wooden gangplanks, and prints the rows
the fleet stage carries.

The rules this tool keeps:

* A ship is never end to end with another: every hull lies level, one above the other, both pointing
  the same way (the third hull is turned end for end, which is a turn, not a boarding).
* A cell is deck only when the whole cell is flat deck timber. A rail, the hull's wall, a gap the
  artist left for a hatch and the sea are water: a piece shoved there drowns.
* One plank joins each pair of hulls, and the planks never line up, so the routes through the fleet
  are not one straight lane.
* The tool draws `public/sprites/tiles/gangplank.png` itself: plain boards with a dark kerb.

Use: python3 tools/deck-board.py [--out public/sprites/tiles/deck.png]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
# The artist's own cut: two hulls, one above the other, in 32 px cells. `tools/fleet.py` made it.
SRC = ROOT / 'tools/deck-src.png'
DECK = ROOT / 'public/sprites/tiles/deck.png'
PLANK = ROOT / 'public/sprites/tiles/gangplank.png'

# The hulls inside the source cut, in cells: x, y, w, h. The second hull is drawn once more, turned
# end for end, as the third ship of the line.
HULL_A = (1, 0, 21, 7)
HULL_B = (1, 10, 18, 9)
# Open sea between two hulls, in rows: enough water that the plank reads as a plank.
SEA = 3
MARGIN = 2
PLANK_W = 3

PLANK_WOOD = (168, 118, 66, 255)
PLANK_DARK = (120, 78, 44, 255)
PLANK_LIGHT = (198, 152, 94, 255)


def flat_deck(cell: Image.Image) -> bool:
    """Is this whole cell flat deck timber, rather than water, a rail or the hull's wall?

    The deck boards are the brightest warm brown in the art. The rail, the hull's wall and the shadow
    under the deck are darker, the sea is blue and the gaps are transparent, so a cell passes only
    when nearly all of it is that one colour. That is what keeps a piece from starting in the water: a
    cell is walkable because the art there is deck, never because a neighbour is deck.
    """
    px = [p for p in cell.getdata() if p[3] > 40]
    if len(px) < 900:
        return False
    n = len(px)
    r = sum(p[0] for p in px) / n
    g = sum(p[1] for p in px) / n
    timber = sum(1 for p in px if p[0] > 110 and p[0] - p[2] > 25) / n
    return r >= 135 and g >= 80 and timber >= 0.65


def cells(img: Image.Image) -> list[list[bool]]:
    """The deck of one hull, in its own cells.

    A row of the hull that holds a few loose deck-coloured cells is trim, not deck: the artist's
    raised rail and the band over the hull's wall catch the light in a handful of cells. A deck row
    is a run of boards, so a row joins the deck only when at least five of its cells are deck.
    """
    w, h = img.width // 32, img.height // 32
    grid = [[flat_deck(img.crop((x * 32, y * 32, x * 32 + 32, y * 32 + 32))) for x in range(w)] for y in range(h)]
    for row in grid:
        if sum(row) < 5:
            for x in range(w):
                row[x] = False
    return grid


def clean(src: Image.Image, box: tuple[int, int, int, int], plank_top: int, plank_bottom: int, plank_x: int) -> Image.Image:
    """One hull with the old gangplank taken back out of it.

    The source cut carries the board that used to join the two hulls over three columns of each
    deck. The cell just beside the strip is the same boards, uninterrupted, so it stands in for the
    strip and the hull comes out clean. `plank_x` is the first column of the strip in source cells.
    """
    x, y, w, h = box
    hull = src.crop((x * 32, y * 32, (x + w) * 32, (y + h) * 32)).copy()
    col = plank_x - x - 1
    for row in range(plank_top, plank_bottom + 1):
        ly = row - y
        if not 0 <= ly < h:
            continue
        clean_cell = hull.crop((col * 32, ly * 32, col * 32 + 32, ly * 32 + 32))
        for i in range(PLANK_W):
            if col + 1 + i >= w:
                break
            hull.paste(clean_cell, ((col + 1 + i) * 32, ly * 32))
    return hull


def plank(cells_w: int, cells_h: int) -> Image.Image:
    """A plain wooden gangplank: boards laid across the walkway, one kerb down each side."""
    w, h = cells_w * 32, cells_h * 32
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w - 1, h - 1], fill=PLANK_WOOD)
    for y in range(6, h, 8):
        d.line([(0, y), (w - 1, y)], fill=PLANK_DARK)
        d.line([(0, y + 1), (w - 1, y + 1)], fill=PLANK_LIGHT)
    d.line([(0, 0), (0, h - 1)], fill=PLANK_DARK)
    d.line([(w - 1, 0), (w - 1, h - 1)], fill=PLANK_DARK)
    d.line([(1, 1), (1, h - 2)], fill=PLANK_LIGHT)
    d.line([(w - 2, 1), (w - 2, h - 2)], fill=PLANK_LIGHT)
    return img


def build():
    src = Image.open(SRC).convert('RGBA')
    if src.size != (23 * 32, 19 * 32):
        raise SystemExit('deck-src.png is not the 23x19 artist cut: copy `public/sprites/tiles/deck.png` '
                         'over it before the first run of a new arrangement')
    # The old plank joined the hulls over rows 4 to 12, columns 8 to 10.
    hull_a = clean(src, HULL_A, 4, 12, 8)
    hull_b = clean(src, HULL_B, 10, 12, 8)
    hull_c = hull_b.transpose(Image.FLIP_LEFT_RIGHT)
    mask_a = cells(hull_a)
    mask_b = cells(hull_b)
    mask_c = [row[:] for row in mask_b]
    mask_c = [list(reversed(row)) for row in mask_c]

    a_at = (MARGIN, 0)
    b_at = (MARGIN, HULL_A[3] + SEA)
    c_at = (MARGIN, b_at[1] + HULL_B[3] + SEA)
    width = MARGIN + max(HULL_A[2], HULL_B[2])
    height = c_at[1] + HULL_B[3]

    out = Image.new('RGBA', (width * 32, height * 32), (0, 0, 0, 0))
    walk = [[False] * width for _ in range(height)]

    for hull, mask, at in ((hull_a, mask_a, a_at), (hull_b, mask_b, b_at), (hull_c, mask_c, c_at)):
        out.alpha_composite(hull, (at[0] * 32, at[1] * 32))
        for y, row in enumerate(mask):
            for x, on in enumerate(row):
                if on:
                    walk[at[1] + y][at[0] + x] = True

    # One plank from each hull's lowest deck row to the next hull's highest, three cells wide, laid
    # where both decks have boards under it. The two planks sit at different columns on purpose: the
    # fleet is a battlefield, not a corridor.
    def planks(above: tuple[int, int], above_h: int, below: tuple[int, int]) -> tuple[int, int, int]:
        above_rows = [y for y in range(above[1], above[1] + above_h) if any(walk[y][x] for x in range(width))]
        below_rows = [y for y in range(below[1], height) if any(walk[y][x] for x in range(width))]
        top, bottom = above_rows[-1], below_rows[0]
        return top, bottom, 0

    joins = []
    for above, above_h, below, want in ((a_at, HULL_A[3], b_at, 11), (b_at, HULL_B[3], c_at, 6)):
        top, bottom, _ = planks(above, above_h, below)
        cols = [x for x in range(width) if any(walk[y][x] for y in range(top - 1, top + 1))]
        cols = [x for x in cols if any(walk[y][x] for y in range(bottom, min(height, bottom + 2)))]
        if not cols:
            cols = [x for x in range(width) if any(walk[y][x] for y in range(top - 1, top + 1))]
        cx = min(cols, key=lambda c: abs(c - want)) if cols else width // 2
        x0 = max(0, min(width - PLANK_W, cx - PLANK_W // 2))
        joins.append((x0, top, bottom - top + 1))

    board = Image.new('RGBA', (PLANK_W * 32, max(h for _, _, h in joins) * 32), (0, 0, 0, 0))
    art = plank(PLANK_W, max(h for _, _, h in joins))
    for x0, top, h in joins:
        out.alpha_composite(art.crop((0, 0, PLANK_W * 32, h * 32)), (x0 * 32, top * 32))
        for y in range(h):
            for x in range(PLANK_W):
                walk[top + y][x0 + x] = True
    board = art

    # Keep the fleet a piece can walk end to end and drop a lone board in the water.
    seen = [[False] * width for _ in range(height)]
    keep = [[False] * width for _ in range(height)]
    parts = []
    for y in range(height):
        for x in range(width):
            if not walk[y][x] or seen[y][x]:
                continue
            stack, part = [(x, y)], []
            seen[y][x] = True
            while stack:
                px, py = stack.pop()
                part.append((px, py))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = px + dx, py + dy
                    if 0 <= nx < width and 0 <= ny < height and walk[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        stack.append((nx, ny))
            parts.append(part)
            if len(part) >= 10:
                for px, py in part:
                    keep[py][px] = True
    rows = [''.join('.' if keep[y][x] else '~' for x in range(width)) for y in range(height)]
    return out, rows, board, parts


if __name__ == '__main__':
    img, rows, board, parts = build()
    out = Path(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == '--out' else DECK
    img.save(out)
    board.save(PLANK)
    print('\n'.join("      '%s'," % r for r in rows))
    print('walkable cells:', sum(r.count('.') for r in rows), 'of', len(rows) * len(rows[0]))
    print('parts:', sorted((len(p) for p in parts), reverse=True)[:6])
    print('wrote', out, img.size, 'and', PLANK, board.size)
