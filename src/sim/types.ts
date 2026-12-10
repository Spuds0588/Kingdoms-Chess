/** Pure data for Kingdoms Chess. Nothing here may touch the DOM. */

export type Side = 'white' | 'black';
/**
 * A unit's kind. The player's army is always chess: pawn, knight, bishop, rook, queen, king. The
 * court may field its own monsters (`wisp`, `slime`) from the later stages on, so a board can be a
 * fight against something that was never a piece.
 */
export type PieceKind = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king' | 'wisp' | 'slime';
/** The court's monsters: drawn from the pack's creature art, never a chess piece, never white. */
export type FoeKind = 'wisp' | 'slime';
export const isFoe = (k: PieceKind): k is FoeKind => k === 'wisp' || k === 'slime';
export type Terrain = 'grass' | 'stone' | 'dirt' | 'water' | 'void';
/** The ground a stage is painted with. `grid` is code-drawn cyberspace, not a pack tile. */
export type FloorName = 'meadow' | 'trampled' | 'throne' | 'island' | 'ship' | 'grid';
export type HazardKind = 'spikes';
/** Scenery. A prop blocks its square unless it is a rock (rough ground) or a bush (walkable). */
export type PropKind = 'tree' | 'rock' | 'bush' | 'pillar' | 'banner' | 'rubble' | 'boat' | 'sail';
/** Weather is a stage rule: rain makes the ground slick, and a meteor shower falls on a clock. */
export type Weather = 'rain' | 'meteor';

export interface Coord {
  x: number;
  y: number;
}

export interface Unit {
  id: number;
  side: Side;
  kind: PieceKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  alive: boolean;
  /** Cleared on first move; gates the pawn double step. */
  fresh: boolean;
  /** A court boss: three times the size, two actions a turn, and its blow lands on the neighbours. */
  boss?: boolean;
  /** On guard: strikes the first enemy that steps into its eight squares. */
  guard?: boolean;
  /** A guard strikes once per turn. Reset when the turn changes. */
  guardSpent?: boolean;
}

export interface Tile {
  x: number;
  y: number;
  terrain: Terrain;
  hazard: HazardKind | null;
  prop: PropKind | null;
  /** Deterministic 0..99 used for texture variation. */
  seed: number;
}

export interface MoveOption {
  /** Enemies the piece hits on its way through (rook sweeps, knight charges). */
  hits?: number[];
  /** A strike from beside the enemy: the piece hits without leaving its square. */
  attackOnly?: boolean;
  unitId: number;
  to: Coord;
  /** Tiles stepped onto after the origin, ending at the target. */
  path: Coord[];
  /** Actions this move costs: a piece with steps to spare may walk more than one. */
  steps?: number;
  targetKind: 'empty' | 'enemy';
}

export type SimEvent =
  | { t: 'move'; unitId: number; path: Coord[] }
  | { t: 'hit'; unitId: number; targetId: number; amount: number; at: Coord; killed: boolean }
  | { t: 'bump'; unitId: number; to: Coord }
  | { t: 'slip'; unitId: number; at: Coord }
  | { t: 'fall'; at: Coord; amount: number }
  | { t: 'hazard'; unitId: number; amount: number; at: Coord }
  | { t: 'death'; unitId: number; kind: PieceKind; side: Side; at: Coord }
  | { t: 'spawn'; unitId: number; at: Coord }
  | { t: 'turn'; side: Side; actions: number }
  | { t: 'reveal' }
  | { t: 'check'; side: Side | null }
  | { t: 'status'; status: 'playing' | 'won' | 'lost' }
  | { t: 'log'; text: string };

/** A meteor on its way down: `left` ms until it hits, `total` the length of the fall. */
export interface Falling {
  x: number;
  y: number;
  left: number;
  total: number;
}

export interface GameState {
  stage: number;
  mode: 'chess' | 'kingdoms';
  w: number;
  h: number;
  tiles: Map<string, Tile>;
  units: Unit[];
  turn: Side;
  actions: number;
  /** Actions each queen or king has used this turn, by unit id. Reset on the turn change. */
  lordUsed: Record<number, number>;
  /** Tiles each king has walked this turn. A king walks two a turn, so a fleeing king can be caught. */
  walked: Record<number, number>;
  turnNo: number;
  playerMoves: number;
  relics: string[];
  /** Meteors in the air right now. Their clock runs on real time, not on the turn. */
  falling: Falling[];
  /** Ms until the next volley leaves the sky. */
  nextFall: number;
  status: 'playing' | 'won' | 'lost';
  check: Side | null;
  log: string[];
  seed: number;
}

export interface ActionIntent {
  /** 'guard' braces the piece instead of moving; `to` is then its own tile. */
  type: 'move' | 'guard';
  unitId: number;
  to: Coord;
}

export interface ActionResult {
  ok: boolean;
  events: SimEvent[];
}

export const key = (x: number, y: number): string => `${x},${y}`;
export const sideName = (s: Side): string => (s === 'white' ? 'WHITE' : 'BLACK');
/** Chess square name for a tile, e.g. e4. */
export const square = (x: number, y: number, h: number): string => `${'abcdefghij'[x] ?? x}${h - y}`;
