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
};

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
