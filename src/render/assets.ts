import type { FloorName, PieceKind, PropKind } from '../sim/types';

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
  flagRed: 'sprites/props/flag-red.png',
  flagBlack: 'sprites/props/flag-black.png',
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
};

/** Measured art box inside one 48 px frame: x, y, w, h. Keeps every piece centred on its square. */
export const PIECE_ART: Record<PieceKind, { x: number; y: number; w: number; h: number }> = {
  pawn: { x: 6, y: 6, w: 36, h: 68 },
  knight: { x: 4, y: 8, w: 40, h: 65 },
  bishop: { x: 6, y: 0, w: 36, h: 80 },
  rook: { x: 6, y: 7, w: 36, h: 67 },
  queen: { x: 6, y: 7, w: 36, h: 82 },
  king: { x: 3, y: 6, w: 42, h: 100 },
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
  water: [number, number][];
  /** A floor with grass beside its track names the turned pieces. A solid floor has none. */
  road?: RoadSet;
};
// Open sea with a little foam: the low-foam cells only, so no tile is half white. The foam moves
// between them on a timer, which is what makes the sea move.
const WATER: [number, number][] = [[5, 22], [6, 22], [8, 22], [9, 22], [5, 23], [8, 25]];
// Grey stone from the pack's own block: every cell is mottled, so no floor is a flat colour.
const STONE: [number, number][] = [[11, 16], [13, 15], [16, 17], [18, 14], [19, 16]];

export const FLOOR_ART: Record<Exclude<FloorName, 'grid'>, FloorSet> = {
  meadow: {
    grass: [[0, 12], [1, 12], [2, 12], [3, 12], [4, 12]],
    dirt: [[1, 9], [3, 9], [5, 10], [7, 10]],
    stone: STONE,
    water: WATER,
    // The track block: columns 0-3 by left/right join, rows 7-10 by top/bottom join.
    road: { col: 0, row: 7 },
  },
  trampled: {
    grass: [[11, 12], [12, 12], [13, 12], [14, 12], [15, 12]],
    dirt: [[12, 23], [14, 23], [16, 23], [18, 23]],
    stone: STONE,
    water: WATER,
  },
  throne: {
    grass: [[1, 23], [3, 23], [5, 24], [7, 23]],
    dirt: [[12, 23], [14, 23], [16, 23], [18, 23]],
    stone: STONE,
    water: WATER,
  },
  // The salt kingdom: beach grass, a sandy track, pale stone piers and cold sea.
  island: {
    grass: [[1, 12], [2, 12], [3, 12], [4, 12], [0, 12]],
    dirt: [[1, 9], [2, 9], [3, 9], [5, 10]],
    stone: [[1, 23], [2, 23], [3, 23], [5, 24]],
    water: WATER,
    road: { col: 0, row: 7 },
  },
  // The iron fleet: brown decks, plank walks, pale stone and the same sea.
  ship: {
    grass: [[12, 8], [1, 8], [11, 11], [0, 11], [1, 11]],
    dirt: [[14, 11], [12, 11], [12, 8], [1, 8]],
    stone: STONE,
    water: WATER,
  },
};

/** Prop crops, all 16 px grid source rects from TilesetNature (PNG coordinates). */
export const PROP_ART: Record<PropKind, { x: number; y: number; w: number; h: number } | null> = {
  tree: { x: 48, y: 288, w: 48, h: 48 },
  rock: { x: 256, y: 288, w: 16, h: 16 },
  bush: { x: 240, y: 272, w: 16, h: 16 },
  pillar: { x: 240, y: 224, w: 48, h: 64 },
  rubble: { x: 240, y: 288, w: 16, h: 16 },
  banner: { x: 0, y: 0, w: 16, h: 16 },
};
