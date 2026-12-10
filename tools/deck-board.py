"""Lay the fleet's two hulls side by side, gangplank them together, and print the deck map.

`tools/fleet.py` cuts the artist's own map, and in that map the hulls lie end to end: bow to stern.
Two ships would never board that way. This tool takes the two hulls out of
`public/sprites/tiles/deck.png`, lays them one above the other with open sea between (both pointing
the same way), draws a plain wooden gangplank from deck to deck, and prints the rows the fleet stage
carries: a cell is deck when it is flat deck timber, and the plank is the only road across.

Use: python3 tools/deck-board.py [--out public/sprites/tiles/deck.png]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
DECK = ROOT / 'public/sprites/tiles/deck.png'
PLANK = ROOT / 'public/sprites/tiles/gangplank.png'

# The two hulls inside the artist's cut, in cells: x, y, w, h.
# The old board laid a rope bridge over the join, and those pixels are baked into the cut: the
# hulls are taken from either side of it, so no rope comes along with them.
FLAGSHIP = (1, 3, 21, 10)
TENDER = (29, 2, 18, 11)
# Three rows of open sea between the two hulls: a ship is moored alongside, never end to end.
SEA_BETWEEN = 3
MARGIN_X = 2
PLANK_WOOD = (168, 118, 66, 255)
PLANK_DARK = (120, 78, 44, 255)
PLANK_LIGHT = (198, 152, 94, 255)


def deck_cell(img, x, y):
    """Is this cell flat deck timber, rather than water, rail or the hull's wall?"""
    cell = img.crop((x * 32, y * 32, x * 32 + 32, y * 32 + 32))
    px = [p for p in cell.getdata() if p[3] > 40]
    if len(px) < 200:
        return False
    r = sum(p[0] for p in px) / len(px)
    g = sum(p[1] for p in px) / len(px)
    b = sum(p[2] for p in px) / len(px)
    return b <= r + 20 and 140 < r <= 190


def trim(walk):
    """One cell clear of the rail and the hull, then the gaps a mast or a hatch leaves behind.

    The trim reads the map it started with: a loop that trims in place eats the whole deck, one cell
    at a time, and leaves a hull with no deck at all.
    """
    h, w = len(walk), len(walk[0])
    out = [row[:] for row in walk]
    for y in range(h):
        for x in range(w):
            if not walk[y][x]:
                continue
            around = [
                walk[y + dy][x + dx] if 0 <= y + dy < h and 0 <= x + dx < w else False
                for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))
            ]
            if any(not a for a in around):
                out[y][x] = False
    for y in range(h):
        row = out[y]
        for x in range(w):
            if row[x]:
                continue
            gap = 0
            while x + gap < w and not row[x + gap]:
                gap += 1
            if 0 < gap <= 2 and x > 0 and x + gap < w and row[x - 1] and row[x + gap]:
                for i in range(gap):
                    row[x + i] = True
    return out


def plank(cells_w, cells_h):
    """A plain wooden gangplank: boards laid across the walkway, one kerb down each side.

    No rope, no log steps: a gangplank is a plank road a piece walks over, and that is all it is.
    """
    w, h = cells_w * 32, cells_h * 32
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w - 1, h - 1], fill=PLANK_WOOD)
    # A board every eight pixels, so the seams run across the way a piece walks.
    for y in range(6, h, 8):
        d.line([(0, y), (w - 1, y)], fill=PLANK_DARK)
        d.line([(0, y + 1), (w - 1, y + 1)], fill=PLANK_LIGHT)
    d.line([(0, 0), (0, h - 1)], fill=PLANK_DARK)
    d.line([(w - 1, 0), (w - 1, h - 1)], fill=PLANK_DARK)
    d.line([(1, 1), (1, h - 2)], fill=PLANK_LIGHT)
    d.line([(w - 2, 1), (w - 2, h - 2)], fill=PLANK_LIGHT)
    return img


def build():
    """The board image, its walkable rows, and the gangplank that joins the two hulls."""
    src = Image.open(DECK).convert('RGBA')
    # The artist's cut is 48x13 cells. Anything else is a board this tool has already built, and the
    # hulls are not at the old places in it.
    if src.size != (48 * 32, 13 * 32):
        raise SystemExit('deck.png is not the artist\'s 48x13 cut: run tools/fleet.py to cut the hulls again')
    ship_box, tender_box = FLAGSHIP, TENDER
    ship = src.crop((ship_box[0] * 32, ship_box[1] * 32, (ship_box[0] + ship_box[2]) * 32, (ship_box[1] + ship_box[3]) * 32))
    tender = src.crop((tender_box[0] * 32, tender_box[1] * 32, (tender_box[0] + tender_box[2]) * 32, (tender_box[1] + tender_box[3]) * 32))
    # Where each hull actually has paint, in cells: the art carries empty rows where the sea shows.
    def art_box(img):
        bbox = img.split()[3].getbbox()
        return (bbox[0] // 32, bbox[1] // 32, -(-bbox[2] // 32), -(-bbox[3] // 32))
    sx0, sy0, sx1, sy1 = art_box(ship)
    tx0, ty0, tx1, ty1 = art_box(tender)
    ship = ship.crop((sx0 * 32, sy0 * 32, sx1 * 32, sy1 * 32))
    tender = tender.crop((tx0 * 32, ty0 * 32, tx1 * 32, ty1 * 32))
    ship_w, ship_h = ship.width // 32, ship.height // 32
    tender_w, tender_h = tender.width // 32, tender.height // 32
    # The artist's cut ends at the board edge, so a hull that runs to the frame reads as a ship that
    # sails on out of the picture, not as a sprite sliced down the middle.
    width = max(ship_w, tender_w) + MARGIN_X
    height = ship_h + SEA_BETWEEN + tender_h
    # Both hulls point the same way: one lies above the other, the way two ships moor alongside.
    ship_at = (MARGIN_X, 0)
    tender_at = (MARGIN_X, ship_h + SEA_BETWEEN)

    out = Image.new('RGBA', (width * 32, height * 32), (0, 0, 0, 0))
    out.alpha_composite(tender, (tender_at[0] * 32, tender_at[1] * 32))
    out.alpha_composite(ship, (ship_at[0] * 32, ship_at[1] * 32))
    walk = [['?' for _ in range(width)] for _ in range(height)]
    one = [[deck_cell(ship, x, y) for x in range(ship_w)] for y in range(ship_h)]
    two = [[deck_cell(tender, x, y) for x in range(tender_w)] for y in range(tender_h)]
    for y in range(height):
        for x in range(width):
            walk[y][x] = False
    for y, row in enumerate(trim(one)):
        for x, on in enumerate(row):
            if on:
                walk[ship_at[1] + y][ship_at[0] + x] = True
    for y, row in enumerate(trim(two)):
        for x, on in enumerate(row):
            if on:
                walk[tender_at[1] + y][tender_at[0] + x] = True
    # The gangplank runs from the flagship's lowest board to the tender's highest, three cells wide
    # and centred where the two decks overlap: that plank is the only road from one ship to the other.
    ship_rows = [y for y in range(height) for x in range(width) if walk[y][x] and y < ship_at[1] + ship_h]
    tender_rows = [y for y in range(height) for x in range(width) if walk[y][x] and y >= tender_at[1]]
    top, bottom = max(ship_rows), min(tender_rows)
    # The plank lands where the two decks stand on the same columns, so it rests on boards at both
    # ends; with no overlap it lands on the middle of the deck above it.
    ship_cols = {x for y in range(top - 3, top + 1) for x in range(width) if walk[y][x]}
    tender_cols = {x for y in range(bottom, bottom + 3) for x in range(width) if walk[y][x]}
    both = sorted(ship_cols & tender_cols) or sorted(ship_cols)
    cx = both[len(both) // 2]
    plank_w = 3
    plank_x = max(0, min(width - plank_w, cx - plank_w // 2))
    plank_h = bottom - top + 1
    board = plank(plank_w, plank_h)
    out.alpha_composite(board, (plank_x * 32, top * 32))
    for y in range(plank_h):
        for x in range(plank_w):
            walk[top + y][plank_x + x] = True
    # Keep the one deck a piece can walk end to end and drop a lone board off the side.
    seen = [[False] * width for _ in range(height)]
    keep = [[False] * width for _ in range(height)]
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
            if len(part) >= 10:
                for px, py in part:
                    keep[py][px] = True
    rows = [''.join('.' if keep[y][x] else '~' for x in range(width)) for y in range(height)]
    return out, rows, board


if __name__ == '__main__':
    img, rows, board = build()
    out = Path(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == '--out' else DECK
    img.save(out)
    board.save(PLANK)
    print('\n'.join("      '%s'," % r for r in rows))
    print('wrote', out, img.size, 'and', PLANK, board.size)
