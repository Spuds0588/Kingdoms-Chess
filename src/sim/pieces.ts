export interface PieceStat {
  name: string;
  hp: number;
  atk: number;
  /** Chess value, used by the AI and by the ranking screen. */
  value: number;
  glyph: string;
}

export const PIECES: Record<string, PieceStat> = {
  pawn: { name: 'PAWN', hp: 2, atk: 1, value: 1, glyph: 'P' },
  knight: { name: 'KNIGHT', hp: 4, atk: 2, value: 3, glyph: 'N' },
  bishop: { name: 'BISHOP', hp: 3, atk: 2, value: 3, glyph: 'B' },
  rook: { name: 'ROOK', hp: 5, atk: 3, value: 5, glyph: 'R' },
  queen: { name: 'QUEEN', hp: 6, atk: 4, value: 9, glyph: 'Q' },
  king: { name: 'KING', hp: 12, atk: 3, value: 100, glyph: 'K' },
  // The court's own board pieces. The player never fields one: they are what the later courts send.
  // An idol is heavy and swings at every square beside it; a sphinx is a statue that throws what it
  // hits two squares, so a blow from one beside the rail is a piece in the sea; a totem leans on the
  // pieces around it and holds its ground; a stone head hits like a falling rock, and a piece it
  // strikes is thrown three squares.
  idol: { name: 'IDOL', hp: 6, atk: 2, value: 2, glyph: 'i' },
  sphinx: { name: 'SPHINX', hp: 5, atk: 2, value: 3, glyph: 's' },
  totem: { name: 'TOTEM', hp: 7, atk: 2, value: 4, glyph: 't' },
  stonehead: { name: 'STONE HEAD', hp: 9, atk: 3, value: 5, glyph: 'h' },
};

/**
 * Field reach of a line piece, in tiles: one action runs the whole of it. Chess keeps the real,
 * unlimited line.
 */
export const SLIDE_RANGE: Record<string, number> = { rook: 6, bishop: 5, queen: 9 };

/** A king walks at most two tiles a turn, so a fleeing king can always be caught. */
export const KING_STEPS = 2;

/**
 * How far one action carries a piece. Every piece spends one action on one move or one blow: a strong
 * piece is strong because it reaches further and hits more on the way, never because it has actions of
 * its own to count. The HUD reads this table to tell the player the piece's reach.
 */
export const REACH: Record<string, number> = {
  pawn: 1,
  knight: 2,
  bishop: SLIDE_RANGE.bishop,
  rook: SLIDE_RANGE.rook,
  queen: SLIDE_RANGE.queen,
  king: KING_STEPS,
  idol: 1,
  sphinx: 1,
  totem: 1,
  stonehead: 1,
};

/** The line pieces: one action runs their reach and damages every enemy they pass. */
export const SWEEPS: ReadonlySet<string> = new Set(['rook', 'bishop', 'queen']);

/** How far a hit shoves the defender back on the field. Heavy pieces push two tiles. */
export const KNOCKBACK: Record<string, number> = { pawn: 0, knight: 1, bishop: 1, rook: 2, queen: 2, king: 1, idol: 0, sphinx: 2, totem: 1, stonehead: 3 };

/** A boss is too big to shove: a giant piece never leaves the square it stands on. */
export const GIANT_HOLDS = true;

/** Knight L-move offsets, long axis first: the path is always walked. */
export const KNIGHT_STEPS: readonly [number, number][] = [
  [2, 1],
  [2, -1],
  [-2, 1],
  [-2, -1],
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
];

export const ROOK_DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export const BISHOP_DIRS: readonly [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export const KING_DIRS: readonly [number, number][] = [...ROOK_DIRS, ...BISHOP_DIRS];
