import type { FloorName, FoeKind, PieceKind, PropKind } from '../sim/types';

const BASE = import.meta.env.BASE_URL;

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
  flagRed: 'sprites/props/flag-red.png',
  flagBlack: 'sprites/props/flag-black.png',
  deck: 'sprites/tiles/deck.png',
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
          img.src = `${BASE}${FILES[k]}`;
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
 * A worn track, as the pack lays it out: one 4x4 block where the column says which sides carry the
 * track in and out, and the row says the same for the top and bottom. Four ways each way, so the
 * block holds all sixteen joins and a road turns on its own.
 */
export type RoadSet = { col: number; row: number };

export type FloorSet = {
  grass: [number, number][];
  dirt: [number, number][];
  stone: [number, number][];
  /** A floor with grass beside its track names the turned pieces. A solid floor has none. */
  road?: RoadSet;
};
// Open sea comes from SciGho's Water+ pack as one seamless 16 px cell (`sprites/tiles/water.png`),
// so no floor set names its own water any more.
// Bare tilled earth: plain brown cells only. Cells that carry a grass edge or a white pool rim read
// as a wrong floor once they tile, so the floor sets never name them.
const SOIL: [number, number][] = [[6, 8], [7, 8], [5, 9], [9, 9]];
// Brown granite paving from the pack's stone block: plain mottled cells only, so no carved ring or
// cross repeats across the board like a pattern and no cell sits half over the block edge.
const STONE: [number, number][] = [[14, 16], [15, 16], [16, 16], [17, 16], [16, 15]];
// Pale marble, for hall edges and for stone that stands above the ground.
const MARBLE: [number, number][] = [[5, 16], [6, 16], [7, 16], [6, 15]];

export const FLOOR_ART: Record<Exclude<FloorName, 'grid'>, FloorSet> = {
  meadow: {
    grass: [[0, 12], [1, 12], [2, 12], [3, 12], [4, 12]],
    dirt: SOIL,
    stone: STONE,
    // The track block: columns 0-3 by left/right join, rows 7-10 by top/bottom join.
    road: { col: 0, row: 7 },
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
  // The salt kingdom: beach grass, a sandy track, pale stone piers and cold sea.
  island: {
    grass: [[1, 12], [2, 12], [3, 12], [4, 12], [0, 12]],
    dirt: SOIL,
    stone: MARBLE,
    road: { col: 0, row: 7 },
  },
  // The iron fleet: a deck of ridged brown boards with peg holes. Both ground lists name the same two
  // clean cells, so no grass edge, field mark or pale pool dot shows up between the boards.
  ship: {
    grass: [[12, 8], [1, 8]],
    dirt: [[1, 8], [12, 8]],
    stone: STONE,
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
  // A cluster of loose stones and a round green shrub, both one cell on the pack's sheet. A crop from
  // the inside of a bigger boulder fills its square with flat grey, so the props never use one.
  rock: { img: 'nature', x: 176, y: 192, w: 16, h: 16 },
  bush: { img: 'nature', x: 0, y: 160, w: 16, h: 16 },
  pillar: { img: 'nature', x: 336, y: 224, w: 48, h: 48, cellsW: 1.6, cellsH: 1.6 },
  rubble: { img: 'nature', x: 240, y: 288, w: 16, h: 16 },
  banner: { img: 'nature', x: 0, y: 0, w: 16, h: 16 },
};
