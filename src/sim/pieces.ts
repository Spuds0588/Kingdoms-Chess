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
  // hits two squares, so a blow from one beside the rail is a piece in the sea.
  idol: { name: 'IDOL', hp: 6, atk: 2, value: 2, glyph: 'i' },
  sphinx: { name: 'SPHINX', hp: 5, atk: 2, value: 3, glyph: 's' },
};

/** Field reach of a line piece, in tiles. Chess keeps the real, unlimited line. */
export const SLIDE_RANGE: Record<string, number> = { rook: 5, bishop: 4, queen: 5 };

/** A queen or a king may act three times in one turn. Every other piece is limited by the turn. */
export const LORD_ACTIONS = 3;

/** A king walks at most two tiles a turn, so a fleeing king can always be caught. */
export const KING_STEPS = 2;

/** A rook or a bishop may act twice a turn at most, even when the turn offers three actions. */
export const LINE_ACTION_CAP = 2;

/** How far a hit shoves the defender back on the field. Heavy pieces push two tiles. */
export const KNOCKBACK: Record<string, number> = { pawn: 0, knight: 1, bishop: 1, rook: 2, queen: 2, king: 1, idol: 0, sphinx: 2 };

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
