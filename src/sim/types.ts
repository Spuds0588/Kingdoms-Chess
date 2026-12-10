/** Pure data for Kingdoms Chess. Nothing here may touch the DOM. */

export type Side = 'white' | 'black';
export type PieceKind = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
export type Terrain = 'grass' | 'stone' | 'dirt' | 'water' | 'void';
/** The ground a stage is painted with. `grid` is code-drawn cyberspace, not a pack tile. */
export type FloorName = 'meadow' | 'trampled' | 'throne' | 'island' | 'ship' | 'grid';
export type HazardKind = 'spikes';
export type PropKind = 'tree' | 'rock' | 'bush' | 'pillar' | 'banner' | 'rubble';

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
  | { t: 'hazard'; unitId: number; amount: number; at: Coord }
  | { t: 'death'; unitId: number; kind: PieceKind; side: Side; at: Coord }
  | { t: 'spawn'; unitId: number; at: Coord }
  | { t: 'turn'; side: Side; actions: number }
  | { t: 'reveal' }
  | { t: 'check'; side: Side | null }
  | { t: 'status'; status: 'playing' | 'won' | 'lost' }
  | { t: 'log'; text: string };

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
