import type { FloorName, FoeKind, PieceKind, PropKind } from '../sim/types';

const BASE = import.meta.env.BASE_URL;
/**
 * Art version. Bump it whenever a shipped sprite changes its pixels but not its name.
 *
 * The browser and the service worker both cache by URL, and GitHub Pages serves a file with a ten
 * minute max-age, so a redrawn deck or castle can stay old for a whole session. A new `?v=` is a new
 * URL, so the new pixels are always fetched. `public/sw.js` carries the same number for the shell.
 */
const ASSET_V = '65';

const FILES = {
  board: 'sprites/chess/board.png',
  chess_pawn: 'sprites/chess/pawn.png',
  chess_knight: 'sprites/chess/knight.png',
  chess_bishop: 'sprites/chess/bishop.png',
  chess_rook: 'sprites/chess/rook.png',
  chess_queen: 'sprites/chess/queen.png',
  chess_king: 'sprites/chess/king.png',
  nature: 'sprites/tiles/TilesetNature.png',
  floorTiles: 'sprites/tiles/TilesetFloor.png',
  spikes: 'sprites/tiles/spikes.png',
  floorCarpet: 'sprites/tiles/floor-carpet.png',
  water: 'sprites/tiles/water.png',
  beach: 'sprites/tiles/beach.png',
  verge: 'sprites/tiles/verge.png',
  shallow: 'sprites/tiles/shallow.png',
  foam: 'sprites/tiles/foam.png',
  rock: 'sprites/tiles/rock.png',
  cliff: 'sprites/tiles/cliff.png',
  crag: 'sprites/props/crag.png',
  palm: 'sprites/props/palm.png',
  flagRed: 'sprites/props/flag-red.png',
  flagBlack: 'sprites/props/flag-black.png',
  deck: 'sprites/tiles/deck.png',
  plank: 'sprites/tiles/gangplank.png',
  meteor: 'sprites/fx/meteor.png',
  blast: 'sprites/fx/blast.png',
  rain: 'sprites/fx/rain.png',
  rainSplash: 'sprites/fx/rain-splash.png',
  fortress: 'sprites/props/fortress.png',
  foeIdol: 'sprites/foes/idol.png',
  foeSphinx: 'sprites/foes/sphinx.png',
  foeTotem: 'sprites/foes/totem.png',
  foeStoneHead: 'sprites/foes/stonehead.png',
  puddle: 'sprites/fx/puddle.png',
  markSkull: 'sprites/marks/skull.png',
  markHit: 'sprites/marks/hit.png',
  markWarn: 'sprites/marks/warn.png',
  circle: 'sprites/fx/circle.png',
  circleOrange: 'sprites/fx/circle-orange.png',
  fog: 'sprites/fx/fog.png',
  cloud: 'sprites/fx/cloud.png',
  cloud2: 'sprites/fx/cloud2.png',
  cell: 'sprites/ui/cell.png',
} as const;

export type AssetKey = keyof typeof FILES;
export const IMG = {} as Record<AssetKey, HTMLImageElement>;

export async function loadAssets(): Promise<void> {
  await Promise.all(
    (Object.keys(FILES) as AssetKey[]).map(
      (k) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            IMG[k] = img;
            resolve();
          };
          img.onerror = () => {
            console.log('[KC:RENDER] sprite missing', k, FILES[k]);
            resolve();
          };
          img.src = `${BASE}${FILES[k]}?v=${ASSET_V}`;
        }),
    ),
  );
}

/** Chess piece sheets: two 48 px frames, white left, black right. Heights differ. */
export const CHESS_FRAME: Record<PieceKind, { w: number; h: number }> = {
  pawn: { w: 48, h: 80 },
  knight: { w: 48, h: 80 },
  bishop: { w: 48, h: 80 },
  rook: { w: 48, h: 80 },
  queen: { w: 48, h: 96 },
  king: { w: 48, h: 112 },
  // The court's other board pieces are 48 px frames from the same statue library, so they stand on
  // the same square as a chess piece and read at the same size.
  idol: { w: 48, h: 48 },
  sphinx: { w: 48, h: 48 },
  totem: { w: 48, h: 48 },
  stonehead: { w: 48, h: 48 },
};

/** Which file draws each court piece. */
export const FOE_ASSET: Record<FoeKind, AssetKey> = {
  idol: 'foeIdol',
  sphinx: 'foeSphinx',
  totem: 'foeTotem',
  stonehead: 'foeStoneHead',
};

/** Measured art box inside one 48 px frame: x, y, w, h. Keeps every piece centred on its square. */
export const PIECE_ART: Record<PieceKind, { x: number; y: number; w: number; h: number }> = {
  pawn: { x: 6, y: 6, w: 36, h: 68 },
  knight: { x: 4, y: 8, w: 40, h: 65 },
  bishop: { x: 6, y: 0, w: 36, h: 80 },
  rook: { x: 6, y: 7, w: 36, h: 67 },
  queen: { x: 6, y: 7, w: 36, h: 82 },
  king: { x: 3, y: 6, w: 42, h: 100 },
  // Measured art box inside the 48 px frame, so a figure on its plinth stands as tall as a piece.
  idol: { x: 11, y: 4, w: 26, h: 38 },
  sphinx: { x: 14, y: 7, w: 21, h: 36 },
  totem: { x: 8, y: 5, w: 32, h: 38 },
  stonehead: { x: 14, y: 2, w: 20, h: 39 },
};

/** The chess board PNG: 8x8 squares of 48x40 px, starting at (32, 32). */
export const BOARD = { x: 32, y: 32, w: 384, h: 320, cellW: 48, cellH: 40 };

export const chessKey = (kind: PieceKind): AssetKey => `chess_${kind}` as AssetKey;
export const chessFile = (kind: PieceKind): string => `${BASE}${FILES[chessKey(kind)]}`;

/**
 * 16 px floor cells from TilesetFloor, as [column, row] on the 16 px grid. Each floor names the
 * ground, the track over it, the dressed stone, and the water that runs through it.
 */
/**
 * A worn track, in sixteen cells: the index is a mask of the sides that carry grass (1 left, 2 top,
 * 4 right, 8 bottom), and each cell is a piece of the pack's own grass-bordered field. A road cell
 * shows grass only where its neighbour is grass, so the track turns, tees and ends by itself and no
 * green blob sits in the middle of the dirt. Measured from `TilesetFloor`, not guessed.
 */
export const ROAD_CELLS: [number, number][] = [
  [5, 6], // 0  no grass: the open middle of a wide track
  [0, 8], // 1  grass on the left
  [1, 7], // 2  grass on the top
  [4, 7], // 3  grass left and top: the track turns to the right and down
  [2, 8], // 4  grass on the right
  [3, 8], // 5  grass left and right: a straight run up the board
  [7, 7], // 6  grass top and right
  [0, 7], // 7  grass left, top and right: the track comes up from the bottom
  [1, 9], // 8  grass on the bottom
  [2, 6], // 9  grass left and bottom
  [1, 10], // 10 grass top and bottom: a straight run across the board
  [0, 9], // 11 grass left, top and bottom: the track comes in from the right
  [7, 10], // 12 grass right and bottom
  [2, 9], // 13 grass left, right and bottom: the track comes down from the top
  [2, 7], // 14 grass top, right and bottom: the track comes in from the left
  [3, 10], // 15 grass all round: a lone patch of dirt in the field
];

export type FloorSet = {
  grass: [number, number][];
  dirt: [number, number][];
  stone: [number, number][];
  /** Beach sand, for the ring of land that meets the sea. */
  sand?: [number, number][];
  /** A floor with grass beside its track turns its road; a solid floor has no track at all. */
  road?: boolean;
};
// Open sea comes from SciGho's Water+ pack as one seamless 16 px cell (`sprites/tiles/water.png`),
// so no floor set names its own water any more.
// Bare tilled earth: plain brown cells only. Cells that carry a grass edge or a white pool rim read
// as a wrong floor once they tile, so the floor sets never name them.
const SOIL: [number, number][] = [[1, 8], [8, 8], [8, 9], [9, 9]];
// Brown granite paving from the pack's stone block: plain mottled cells only, so no carved ring or
// cross repeats across the board like a pattern and no cell sits half over the block edge.
const STONE: [number, number][] = [[14, 16], [15, 16], [16, 16], [17, 16], [16, 15]];
// Pale marble, for hall edges and for stone that stands above the ground.
const MARBLE: [number, number][] = [[5, 16], [6, 16], [7, 16], [6, 15]];
// Rocky coast ground: four 16 px cells in the rock pack's own tan (pixelart.py rock), and no other
// ground in that floor. Rock does not grow a road, a lawn or a stone path.
const ROCK: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1]];

export const FLOOR_ART: Record<Exclude<FloorName, 'grid'>, FloorSet> = {
  meadow: {
    // One family of green only: the pack's other grass is a darker green, and a board that mixes the
    // two shows a checkerboard of squares instead of a field.
    grass: [[0, 12], [1, 12], [2, 12], [3, 12], [4, 12]],
    dirt: SOIL,
    stone: STONE,
    road: true,
  },
  trampled: {
    grass: [[11, 12], [12, 12], [13, 12], [14, 12], [15, 12]],
    dirt: SOIL,
    stone: STONE,
  },
  // The hall: granite flags underfoot, a carpet on its track, pale marble at the edges.
  throne: {
    grass: STONE,
    dirt: SOIL,
    stone: MARBLE,
  },
  // The salt kingdom: beach grass, a sandy track, granite piers and cold sea. The pale stone list
  // below is the pack's snow block, not marble: on a salt island it tiles into a white band with snow
  // lumps on it, so the shore is granite instead.
  island: {
    grass: [[1, 12], [2, 12], [3, 12], [4, 12], [0, 12]],
    dirt: SOIL,
    stone: STONE,
    // Beach sand from the coast pack: five plain cells in the middle of its sand field, so the shore
    // band tiles without a shellfish or a footprint repeating every other cell. `pixelart.py beach`
    // lifts the pack's one dark sand tone to a pale beach.
    sand: [[7, 5], [5, 5], [2, 5], [6, 4], [7, 4]],
    road: true,
  },
  // The iron fleet: a deck of ridged brown boards with peg holes. Both ground lists name the same two
  // clean cells, so no grass edge, field mark or pale pool dot shows up between the boards.
  ship: {
    grass: [[12, 8], [1, 8]],
    dirt: [[1, 8], [12, 8]],
    stone: STONE,
  },
  // The rocky coast: one tan rock ground, its edge drawn as a cliff wall (tools/cliff.py) on the sea,
  // and boulders from the same pack for cover.
  rock: {
    grass: ROCK,
    dirt: ROCK,
    stone: ROCK,
  },
  // A whole ship, not a floor set: the deck board draws the ship's own 32 px tiles instead.
  deck: {
    grass: [[12, 8], [1, 8]],
    dirt: [[1, 8], [12, 8]],
    stone: STONE,
  },
};

/** A prop crop: the sheet it comes from and the box inside it, in PNG pixels. */
export type PropArt = { img: AssetKey; x: number; y: number; w: number; h: number; cellsW?: number; cellsH?: number };

/**
 * Scenery. The ground cover is cut from TilesetNature; the boat and the sail are the pack's own
 * vehicles, drawn over their water and their deck. `cellsW`/`cellsH` size an art that is wider than
 * one tile: a boat is 5 by 2 cells and a sail is 2 by 3.
 */
export const PROP_ART: Record<PropKind, PropArt | null> = {
  tree: { img: 'nature', x: 48, y: 288, w: 48, h: 48, cellsW: 2, cellsH: 2 },
  // A cluster of loose stones and a rounded leafy shrub, both one cell on the pack's sheet. The star
  // shaped tuft beside them carries a hard dark outline that reads as a sticker once it is scaled to
  // a cell, and a crop from inside a bigger boulder fills its square with flat grey.
  rock: { img: 'nature', x: 176, y: 192, w: 16, h: 16 },
  bush: { img: 'nature', x: 16, y: 160, w: 16, h: 16 },
  // A palm from fryhet's CC0 set: 46x52 px, so it stands about one and a half cells tall and its
  // fronds lean over the beach. Its trunk is thin, so a piece may walk past it.
  palm: { img: 'palm', x: 0, y: 0, w: 46, h: 52, cellsW: 1.5, cellsH: 1.7 },
  // A standing boulder from the rock pack, one and a half cells tall. It holds its square.
  crag: { img: 'crag', x: 0, y: 0, w: 64, h: 52, cellsW: 1.35 },
  pillar: { img: 'nature', x: 336, y: 224, w: 48, h: 48, cellsW: 1.6, cellsH: 1.6 },
  rubble: { img: 'nature', x: 240, y: 288, w: 16, h: 16 },
  banner: { img: 'nature', x: 0, y: 0, w: 16, h: 16 },
};
