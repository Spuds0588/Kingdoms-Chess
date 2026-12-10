"""Cut a rectangle of the [LPC] Ship Tiled map out as one image, the way the map's own layers stack.

The pack ships `lpc-ship-preview.tmx` with its `deck` and `ship` layers already in the artist's
arrangement. Rendering a rect of those layers at 32 px gives exactly the hulls the artist drew: no
tile is placed by hand here and nothing is picked at random. The walkable rows come from the map's
`deck` layer, not from the pixels, because the `ship` layer also draws the rails, the hull and the
stern castle, and a piece cannot stand on a rail.

Use: python3 tools/fleet.py <pack-dir> <x0> <y0> <w> <h> <out.png> [--rows]
     python3 tools/fleet.py <pack-dir> --fleet <out.png>
"""
import base64
import struct
import sys
import xml.etree.ElementTree as ET
import zlib
from PIL import Image

LAYERS = ('deck', 'ship')

# The two hulls in the map a fleet board boards: the flagship (a two-deck ship) and its tender.
# The tender is mirrored, so the two hulls face opposite ways, and it sits one row further back: a
# higher hull in this art is the one further away. Its bow is hidden behind the flagship's stern,
# which is how two ships moored together read.
FLAGSHIP = (6, 32, 24, 10)
TENDER = (39, 9, 21, 11)
SHIP_AT = (1, 3)
TENDER_AT = (22, 0)
# The gangplank: two cells of the flagship's own deck boards, laid over the join between the hulls.
PLANK = (23, 5, 2, 2)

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
    w, h = 44, 13
    ship = render(pack, *FLAGSHIP, layers=layers)
    boat = render(pack, *TENDER, layers=layers).transpose(Image.FLIP_LEFT_RIGHT)
    out = Image.new('RGBA', (w * 32, h * 32), (0, 0, 0, 0))
    out.alpha_composite(boat, (TENDER_AT[0] * 32, TENDER_AT[1] * 32))
    out.alpha_composite(ship, (SHIP_AT[0] * 32, SHIP_AT[1] * 32))
    out.alpha_composite(ship.crop((8 * 32, 4 * 32, 10 * 32, 6 * 32)), (PLANK[0] * 32, PLANK[1] * 32))
    mask = [[False] * w for _ in range(h)]
    for (x0, y0, cw, ch), box, flip in (
        (FLAGSHIP, SHIP_AT, False),
        (TENDER, TENDER_AT, True),
    ):
        for y in range(ch):
            for x in range(cw):
                if not layers['deck'][y0 + y][x0 + x]:
                    continue
                cx = box[0] + (cw - 1 - x if flip else x)
                cy = box[1] + y
                if 0 <= cx < w and 0 <= cy < h:
                    mask[cy][cx] = True
    for y in range(PLANK[3]):
        for x in range(PLANK[2]):
            mask[PLANK[1] + y][PLANK[0] + x] = True
    return out, mask


def rows(mask):
    return [''.join('.' if cell else '~' for cell in line) for line in mask]


if __name__ == '__main__':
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
