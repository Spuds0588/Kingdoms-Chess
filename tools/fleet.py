"""Cut a rectangle of the [LPC] Ship Tiled map out as one image, the way the map's own layers stack.

The pack ships `lpc-ship-preview.tmx` with its `deck` and `ship` layers already in the artist's
arrangement. Rendering a rect of those layers at 32 px gives exactly the hulls the artist drew: no
tile is placed by hand here and nothing is picked at random. The walkable rows come from the map's
`deck` layer, not from the pixels, because the `ship` layer also draws the rails, the hull and the
stern castle, and a piece cannot stand on a rail.

Use: python3 tools/fleet.py <pack-dir> <x0> <y0> <w> <h> <out.png> [--rows]
     python3 tools/fleet.py --mask public/sprites/tiles/deck.png
     python3 tools/fleet.py <pack-dir> --fleet <out.png>
"""
import base64
import struct
import sys
from pathlib import Path
import xml.etree.ElementTree as ET
import zlib
from PIL import Image

LAYERS = ('deck', 'ship')
ROOT = Path(__file__).resolve().parent.parent

# The two hulls in the map a fleet board boards: the flagship (a two-deck ship) and its tender.
# The tender is mirrored, so the two hulls face opposite ways, and it sits one row further back: a
# higher hull in this art is the one further away.
#
# The hulls do not touch. One cell of open sea runs between them, and the gangplank is laid over
# that cell and one board of each hull, so the plank is the only way from one deck to the other.
FLAGSHIP = (6, 32, 24, 10)
TENDER = (39, 9, 21, 11)
SHIP_AT = (1, 3)
TENDER_AT = (26, 2)
# The gangplank is its own art (`public/sprites/tiles/gangplank.png`), three cells wide and three
# deep: a bridge laid over both decks. Two lengths of it are laid end to end, so the plank crosses
# the three cells of open sea and rests on one board of each hull.
PLANK_ART = ROOT / 'public/sprites/tiles/gangplank.png'
PLANK_AT = ((22, 7), (24, 7), (26, 7))
PLANK = (22, 7, 7, 3)
WIDTH, HEIGHT = 48, 13

def read_map(pack):
    root = ET.parse(f'{pack}/lpc-ship-preview.tmx').getroot()
    width = int(root.get('width'))
    out = {}
    for layer in root.findall('layer'):
        name = layer.get('name')
        if name not in LAYERS:
            continue
        data = layer.find('data')
        raw = zlib.decompress(base64.b64decode(data.text.strip()))
        vals = list(struct.unpack('<%dI' % (len(raw) // 4), raw))
        out[name] = [vals[i * width:(i + 1) * width] for i in range(len(vals) // width)]
    return out


def render(pack, x0, y0, w, h, layers=None):
    layers = layers or read_map(pack)
    sheet = Image.open(f'{pack}/lpc-ship.png').convert('RGBA')
    # lpc-ship.png carries a magenta key: it is transparent in the game.
    px = sheet.load()
    for y in range(sheet.height):
        for x in range(sheet.width):
            r, g, b, a = px[x, y]
            if r > 240 and g < 20 and b > 240:
                px[x, y] = (r, g, b, 0)
    out = Image.new('RGBA', (w * 32, h * 32), (0, 0, 0, 0))
    for name in LAYERS:
        grid = layers[name]
        for y in range(h):
            for x in range(w):
                gid = grid[y0 + y][x0 + x]
                if not gid:
                    continue
                tid = gid - 1
                sx = (tid % 32) * 32
                sy = (tid // 32) * 32
                out.alpha_composite(sheet.crop((sx, sy, sx + 32, sy + 32)), (x * 32, y * 32))
    return out


def fleet(pack):
    """The fleet board: the flagship and its tender, moored deck to deck, with a plank over the join.

    Returns the image and its walkable mask, both on the board's own cell grid.
    """
    layers = read_map(pack)
    w, h = WIDTH, HEIGHT
    ship = render(pack, *FLAGSHIP, layers=layers)
    # The tender is moored alongside, as the artist drew it: one hull behind the other, both pointing
    # the same way, the way a fleet lies at anchor.
    boat = render(pack, *TENDER, layers=layers)
    out = Image.new('RGBA', (w * 32, h * 32), (0, 0, 0, 0))
    out.alpha_composite(boat, (TENDER_AT[0] * 32, TENDER_AT[1] * 32))
    out.alpha_composite(ship, (SHIP_AT[0] * 32, SHIP_AT[1] * 32))
    # The gangplank goes last, so it lies over the join and covers the rail on both hulls. Three
    # lengths of it are laid end to end: the board reaches from one deck to the other.
    plank = Image.open(PLANK_ART).convert('RGBA')
    for px, py in PLANK_AT:
        out.alpha_composite(plank, (px * 32, py * 32))
    hulls = []
    for (x0, y0, cw, ch), box, flip in (
        (FLAGSHIP, SHIP_AT, False),
        (TENDER, TENDER_AT, False),
    ):
        one = [[False] * w for _ in range(h)]
        for y in range(ch):
            for x in range(cw):
                if not layers['deck'][y0 + y][x0 + x]:
                    continue
                cx = box[0] + (cw - 1 - x if flip else x)
                cy = box[1] + y
                if 0 <= cx < w and 0 <= cy < h:
                    one[cy][cx] = True
        hulls.append(walkable(one))
    mask = [[a or b for a, b in zip(r1, r2)] for r1, r2 in zip(hulls[0], hulls[1])]
    for y in range(PLANK[3]):
        for x in range(PLANK[2]):
            mask[PLANK[1] + y][PLANK[0] + x] = True
    return out, mask


def walkable(mask):
    """The deck a piece can walk on: each hull's own boards, with the small gaps filled in.

    The map's `deck` layer leaves a cell out where the artist drew a mast, a hatch or a rail post.
    A hole one or two cells wide in the middle of a deck is not a wall, so it is filled: a rank of
    pieces can cross the deck, and the rail and the hull still stop them at the edge.
    """
    h, w = len(mask), len(mask[0])
    out = [row[:] for row in mask]
    for y in range(h):
        row = out[y]
        first = next((x for x in range(w) if row[x]), None)
        last = next((x for x in range(w - 1, -1, -1) if row[x]), None)
        if first is None:
            continue
        for x in range(first, last):
            if row[x]:
                continue
            gap = 0
            while x + gap < last and not row[x + gap]:
                gap += 1
            if gap <= 2:
                for i in range(gap):
                    row[x + i] = True
    return out


def rows(mask):
    return [''.join('.' if cell else '~' for cell in line) for line in mask]


def mask_rows(path):
    """The walkable rows of a finished deck image, measured from the art itself.

    A cell is deck when it is flat deck timber: neither water, nor the pale bow wash, nor the dark
    rail, nor the gangplank. The plank is read back from its own place over the bulkhead, and the
    hull's near face is dropped. This is the map the fleet stage carries in its `rows`.
    """
    WIDTH, HEIGHT = 48, 13
    img = Image.open(path).convert('RGBA')
    deck = [[False] * WIDTH for _ in range(HEIGHT)]
    for y in range(HEIGHT):
        for x in range(WIDTH):
            cell = img.crop((x * 32, y * 32, x * 32 + 32, y * 32 + 32))
            px = [p for p in cell.getdata() if p[3] > 40]
            if len(px) < 200:
                continue
            r = sum(p[0] for p in px) / len(px)
            g = sum(p[1] for p in px) / len(px)
            b = sum(p[2] for p in px) / len(px)
            deck[y][x] = b <= r + 20 and 140 < r <= 175
    for y in range(HEIGHT):
        for x in range(WIDTH):
            if deck[y][x]:
                continue
            gap = 0
            while x + gap < WIDTH and not deck[y][x + gap]:
                gap += 1
            if 0 < gap <= 2 and x > 0 and x + gap < WIDTH and deck[y][x - 1] and deck[y][x + gap]:
                for i in range(gap):
                    deck[y][x + i] = True
    for y in range(PLANK[1], PLANK[1] + PLANK[3]):
        for x in range(PLANK[0], PLANK[0] + PLANK[2]):
            deck[y][x] = True
    for y in range(10, HEIGHT):
        deck[y] = [False] * WIDTH
    # The plank is the only road over the bulkhead between the hulls: on every other row those
    # columns are open sea, so no piece walks round the plank.
    for y in range(HEIGHT):
        if PLANK[1] <= y < PLANK[1] + PLANK[3]:
            continue
        for x in range(PLANK[0], PLANK[0] + PLANK[2]):
            deck[y][x] = False
    # A lone board off the deck is an artist's detail, not a place to stand: keep the one deck a
    # piece can walk end to end.
    seen = [[False] * WIDTH for _ in range(HEIGHT)]
    keep = [[False] * WIDTH for _ in range(HEIGHT)]
    for y in range(HEIGHT):
        for x in range(WIDTH):
            if not deck[y][x] or seen[y][x]:
                continue
            stack, part = [(x, y)], []
            seen[y][x] = True
            while stack:
                cx, cy = stack.pop()
                part.append((cx, cy))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < WIDTH and 0 <= ny < HEIGHT and deck[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        stack.append((nx, ny))
            if len(part) >= 10:
                for cx, cy in part:
                    keep[cy][cx] = True
    deck = keep
    return [''.join('.' if cell else '~' for cell in row) for row in deck]


if __name__ == '__main__':
    if sys.argv[1] == '--mask':
        print('\n'.join("      '%s'," % r for r in mask_rows(sys.argv[2])))
        sys.exit(0)
    pack = sys.argv[1]
    if sys.argv[2] == '--fleet':
        img, mask = fleet(pack)
        img.save(sys.argv[3])
        print('\n'.join("      '%s'," % r for r in rows(mask)))
        print('wrote', sys.argv[3], img.size)
        sys.exit()
    x0, y0, w, h = (int(v) for v in sys.argv[2:6])
    out = sys.argv[6]
    layers = read_map(pack)
    img = render(pack, x0, y0, w, h, layers=layers)
    img.save(out)
    if '--rows' in sys.argv:
        mask = [[bool(layers['deck'][y0 + y][x0 + x]) for x in range(w)] for y in range(h)]
        print('\n'.join(rows(mask)))
    print('wrote', out, img.size)
