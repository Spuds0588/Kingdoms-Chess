import type { FloorName, PieceKind, PropKind, Side, Weather } from './types';

export interface StageUnit {
  kind: PieceKind;
  side: Side;
  x: number;
  y: number;
  hp?: number;
  /** A court boss: three times the size, two actions a turn, and its blow lands on neighbours. */
  boss?: boolean;
}

export interface StageDef {
  name: string;
  mode: 'chess' | 'kingdoms';
  w: number;
  h: number;
  rows: string[];
  units: StageUnit[];
  /**
   * Actions per turn once the stage is in kingdoms mode. One action is one move or one blow for
   * every piece, so this number is the whole of a turn: a field gives three, and the last two boards
   * give four, because a long board and a court of statues take longer to break.
   */
  actions: number;
  sky: string;
  ground: string;
  /** Player moves that must pass before the board cracks (stage 1 only). */
  revealAfter?: number;
  /** The battlefield the old board grows into: rows are inserted, the black court retreats north. */
  reveal?: { w: number; h: number; rows: string[]; blacks: StageUnit[] };
  /** Real floor tiles: meadow, trampled ground, throne hall, salt island, iron ship deck, cyberspace. */
  floor?: FloorName;
  /** Hide the far field until your pieces can see it. */
  fog?: boolean;
  /** The court you fight here: its name and the colour its pieces are painted. */
  kingdom?: { name: string; color: string };
  /** The rogue court hacks the grid: its foot soldiers strike two tiles away, not one. */
  glitch?: boolean;
  /** Weather: rain slips the footing, a meteor shower falls on marked squares every turn. */
  weather?: Weather;
  /** A run that is won by reaching a square, not by taking a king. */
  escape?: { x: number; y: number };
}

/** Your army, on the two rows a stage leaves open at its near end. */
const army = (backRow: number, pawnRow: number): StageUnit[] => [
  { kind: 'rook', side: 'white', x: 1, y: backRow },
  { kind: 'knight', side: 'white', x: 2, y: backRow },
  { kind: 'bishop', side: 'white', x: 3, y: backRow },
  { kind: 'queen', side: 'white', x: 4, y: backRow },
  { kind: 'king', side: 'white', x: 5, y: backRow },
  { kind: 'bishop', side: 'white', x: 6, y: backRow },
  { kind: 'knight', side: 'white', x: 7, y: backRow },
  { kind: 'rook', side: 'white', x: 8, y: backRow },
  ...Array.from({ length: 8 }, (_, i): StageUnit => ({ kind: 'pawn', side: 'white', x: i + 1, y: pawnRow })),
];

/** One enemy piece. The constructor caps its health: only the King is bigger than its own kind. */
const foe = (kind: PieceKind, x: number, y: number, hp: number): StageUnit => ({ kind, side: 'black', x, y, hp });

/**
 * One row of a sea field: sea against both walls, and an optional channel of sea through the
 * middle. A channel is at least two tiles wide and the water never runs one row deep, so a piece
 * always has two tiles to walk through and no square is a one-tile ledge.
 */
const sea = (hole?: [x: number, n: number]): string => {
  const cells = Array<string>(10).fill('.');
  cells[0] = '~';
  cells[9] = '~';
  if (hole) for (let i = 0; i < hole[1]; i++) cells[hole[0] + i] = '~';
  return cells.join('');
};

/** The same row, in another ground: ',' stone, 'd' dirt, '^' spikes, '#' rock, 'I' banner. */
const ground = (fill: string, hole?: [x: number, n: number]): string => sea(hole).replace(/\./g, fill);

// Terrain legend: . grass  , stone  d dirt  ~ water (blocks)  b plank bridge (walkable over sea)
//                 ^ spikes  # rock (rough, one step to break)  T tree  % bush  I pillar
//                 P palm (on sand, holds its square)  g dune grass (on sand, walkable)
//                 C crag (a boulder on the rocky coast, holds its square)
export const STAGES: StageDef[] = [
  {
    name: 'THE OLD BOARD',
    mode: 'chess',
    w: 8,
    h: 8,
    sky: '#0d1510',
    ground: '#35522c',
    rows: Array(8).fill('........'),
    revealAfter: 4,
    floor: 'meadow',
    // Six rows widen under the board. The black court pulls back to the far end and the
    // white army keeps the ground it stood on, six rows lower.
    reveal: {
      w: 8,
      h: 14,
      rows: [
        'T......T',
        '........',
        'T......T',
        '...d....',
        '...d....',
        '..#d....',
        '...d..#.',
        '...d....',
        '...d....',
        '........',
        '........',
        '........',
        '........',
        '........',
      ],
      blacks: [
        { kind: 'king', side: 'black', x: 3, y: 1 },
        { kind: 'queen', side: 'black', x: 4, y: 1 },
        { kind: 'rook', side: 'black', x: 6, y: 1 },
        { kind: 'knight', side: 'black', x: 5, y: 2 },
        { kind: 'bishop', side: 'black', x: 2, y: 2 },
        { kind: 'pawn', side: 'black', x: 2, y: 3 },
        { kind: 'pawn', side: 'black', x: 5, y: 3 },
      ],
    },
    // The real opening position: both armies complete, white to move. No mid-game setup.
    units: [
      { kind: 'rook', side: 'white', x: 0, y: 7 },
      { kind: 'knight', side: 'white', x: 1, y: 7 },
      { kind: 'bishop', side: 'white', x: 2, y: 7 },
      { kind: 'queen', side: 'white', x: 3, y: 7 },
      { kind: 'king', side: 'white', x: 4, y: 7 },
      { kind: 'bishop', side: 'white', x: 5, y: 7 },
      { kind: 'knight', side: 'white', x: 6, y: 7 },
      { kind: 'rook', side: 'white', x: 7, y: 7 },
      ...Array.from({ length: 8 }, (_, x) => ({ kind: 'pawn' as const, side: 'white' as const, x, y: 6 })),
      { kind: 'rook', side: 'black', x: 0, y: 0 },
      { kind: 'knight', side: 'black', x: 1, y: 0 },
      { kind: 'bishop', side: 'black', x: 2, y: 0 },
      { kind: 'queen', side: 'black', x: 3, y: 0 },
      { kind: 'king', side: 'black', x: 4, y: 0 },
      { kind: 'bishop', side: 'black', x: 5, y: 0 },
      { kind: 'knight', side: 'black', x: 6, y: 0 },
      { kind: 'rook', side: 'black', x: 7, y: 0 },
      ...Array.from({ length: 8 }, (_, x) => ({ kind: 'pawn' as const, side: 'black' as const, x, y: 1 })),
    ],
    // The first field is the lean one: one action a turn, so a piece moves or strikes, never both.
    // The later boards and the relics add actions, which is the ladder the owner asked for.
    actions: 1,
  },
  {
    name: 'THE CRACKED FIELD',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#101a16',
    ground: '#2d4a2a',
    floor: 'meadow',
    // Fog arrives in stage 2: the field opens up and you have to scout it.
    fog: true,
    // 20 rows: a pawn line at row 18 sees eight rows, so 60% of the field starts under cloud.
    rows: [
      '#..dd....#',
      '...dd.....',
      '..Tdd..#..',
      '...dd.....',
      '...dd.T...',
      '#..dd.....',
      '...dd..#..',
      '...dd.....',
      '..Tdd.....',
      '#..dd.....',
      '...dd.T...',
      '...dd.....',
      '..Tdd..#..',
      '#..dd.....',
      '...dd.....',
      '...dd.....',
      '...dd.....',
      '..Tdd.....',
      '...dd.....',
      '#..dd....#',
    ],
    // After the first board the enemy is a court, not a chess set: a lord, a few riders and a
    // line of foot soldiers. More pawns from here on is the point of the campaign.
    units: [
      ...army(19, 18),
      foe('king', 4, 1, 14),
      foe('queen', 5, 1, 7),
      foe('rook', 8, 1, 6),
      foe('knight', 1, 2, 5),
      foe('bishop', 6, 2, 4),
      foe('pawn', 3, 2, 3),
      foe('pawn', 6, 2, 3),
      foe('pawn', 1, 3, 3),
      foe('pawn', 8, 3, 3),
    ],
    actions: 3,
  },
  {
    name: 'THE IRON GATE',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0c0d12',
    ground: '#3a3a44',
    floor: 'trampled',
    // Fog stays for the rest of the run: every field is scouted, not read off the map.
    fog: true,
    // 20 rows, same fog budget as the field: the causeway is long, the gate is at the far end.
    rows: [
      ',,,,.....#',
      ',,..^.....',
      ',....I....',
      ',,..^.....',
      ',,,..^....',
      ',,,,.....#',
      ',,,.......',
      ',,,,.....#',
      ',,,,,.....',
      ',,..^.....',
      ',,,....I..',
      ',,,,......',
      ',,..^.....',
      ',,,,......',
      ',,,,,.....',
      ',,,,......',
      ',,,,,.....',
      ',,,,......',
      ',,,,,.....',
      ',,,,,.....',
    ],
    units: [
      ...army(19, 18),
      foe('king', 7, 0, 20),
      foe('queen', 6, 0, 7),
      foe('rook', 0, 1, 6),
      foe('bishop', 8, 1, 4),
      foe('knight', 2, 2, 5),
      foe('pawn', 3, 1, 3),
      foe('pawn', 6, 1, 3),
      foe('pawn', 4, 2, 3),
      // The gate is the first board where the court sends something that is not a chess piece: a
      // shrine idol, standing on its own stone plinth.
      foe('idol', 2, 3, 6),
    ],
    actions: 3,
  },
  {
    name: 'THE THRONE',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#150f14',
    ground: '#41333c',
    floor: 'throne',
    fog: true,
    // A long hall of pillars and carpet. Every gap is four tiles wide, so no piece is ever
    // funnelled into a one-tile lane along a wall.
    rows: [
      '..........',
      '....dd....',
      '..........',
      '....II....',
      ',,,,,,,,,,',
      '....dd....',
      '..........',
      '....II....',
      '....dd....',
      '..........',
      ',,,,,,,,,,',
      '....dd....',
      '..........',
      '....II....',
      '..........',
      ',,,,,,,,,,',
      '....dd....',
      '..........',
      '..........',
      '..........',
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 1, 32),
      foe('queen', 6, 1, 7),
      foe('rook', 0, 2, 6),
      foe('rook', 8, 2, 6),
      foe('knight', 2, 2, 5),
      foe('pawn', 5, 2, 3),
      foe('pawn', 6, 2, 3),
      foe('pawn', 3, 3, 3),
      foe('pawn', 7, 3, 3),
      foe('sphinx', 6, 4, 8),
      foe('totem', 2, 4, 7),
    ],
    actions: 3,
  },

  // ---- the salt kingdom: islands, and the water between them ----
  {
    name: 'THE SALT SHORE',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0b1a22',
    ground: '#8d7a55',
    floor: 'island',
    fog: true,
    kingdom: { name: 'THE KELP COURT', color: '#2f8a5f' },
    // Three islands in a crooked chain, not a field with holes in it. Each island is a headland or
    // a bay: its edge steps in and out by a cell, and the outermost ring of land is rock shore, so
    // the eye reads a coast and not a ruler line. The army lands on the south beach, the court holds
    // the north headland behind a banner, and two channels cut the chain: the first is crossed by a
    // pair of gangplanks, the second by one plank beside a rock causeway. Every crossing is two cells
    // wide, so no lane ever resolves to a single square, and no crossing is the only door.
    rows: [
      '~~~~Iss~~~',
      '~~~s...sP~',
      '~~P.....s~',
      '~~s....s~~',
      '~~~s..s~~~',
      '~~s.ss.s~~',
      '~~bb~~bb~~',
      '~~bb~~bb~~',
      '~~s.ss.s~~',
      '~s..T...P~',
      '~s......s~',
      '~~s....s~~',
      '~~~s.ss~~~',
      '~~~bb~ss~~',
      '~~~bb~ss~~',
      '~~~s.ss~~~',
      '~~s..%.s~~',
      '~s......s~',
      '~s......s~',
      '~~ssssss~~',
    ],
    units: [
      ...army(18, 17),
      // The court stands in ranks on its headland: foot soldiers nearest the planks, lords behind
      // them, the king at the banner.
      foe('pawn', 4, 4, 3),
      foe('pawn', 5, 4, 3),
      foe('pawn', 2, 3, 3),
      foe('pawn', 7, 3, 3),
      foe('knight', 4, 3, 5),
      foe('knight', 6, 3, 5),
      foe('bishop', 3, 1, 4),
      foe('bishop', 7, 1, 4),
      foe('rook', 2, 2, 6),
      foe('rook', 7, 2, 6),
      foe('queen', 6, 2, 7),
      foe('king', 5, 1, 20),
    ],
    actions: 3,
  },
  {
    name: 'THE TWIN ISLETS',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#111a18',
    ground: '#96794f',
    floor: 'island',
    fog: true,
    kingdom: { name: 'THE RUST COURT', color: '#a0402f' },
    rows: [
      '~~~ssss~~~',
      '~~P....s~~',
      '~~s....s~~',
      '~~s....s~~',
      '~~~s..T~~~',
      '~~~s..s~~~',
      '~~s....s~~',
      '~~s....s~~',
      '~~~s..s~~~',
      '~~bb..bb~~',
      '~~bb%.bb~~',
      '~~bb..bb~~',
      '~~~s..s~~~',
      '~~s..%.s~~',
      '~~s....P~~',
      '~~s....s~~',
      '~~~s..s~~~',
      '~ss....ss~',
      '~s......s~',
      '~~ssssss~~',
    ],
    units: [
      ...army(18, 17),
      // The court holds the north island in two ranks, with the horse on the flanks.
      foe('king', 4, 0, 26),
      foe('queen', 5, 1, 7),
      foe('rook', 2, 1, 6),
      foe('rook', 7, 1, 6),
      foe('knight', 3, 2, 5),
      foe('knight', 6, 2, 5),
      foe('bishop', 2, 2, 4),
      foe('bishop', 7, 2, 4),
      foe('pawn', 4, 3, 3),
      foe('pawn', 5, 3, 3),
      foe('pawn', 4, 5, 3),
      foe('pawn', 5, 5, 3),
    ],
    actions: 3,
  },
  {
    name: 'THE LIGHTHOUSE',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0a1020',
    ground: '#8f7f5c',
    floor: 'island',
    fog: true,
    kingdom: { name: 'THE INDIGO COURT', color: '#4a4fae' },
    // A ring of sea around the tower, and a wide walk of stone up to it.
    rows: [
      '~~~Isss~~~',
      '~~s.ss.s~~',
      '~~ss~~ss~~',
      '~~ss~~ss~~',
      '~~ss~~ss~~',
      '~~s.ss.s~~',
      '~~sT...s~~',
      '~~P....s~~',
      '~~s.ss.s~~',
      '~~bb~~bb~~',
      '~~bb~~bb~~',
      '~~bb~~bb~~',
      '~~s.ss.s~~',
      '~~s...%P~~',
      '~~s....s~~',
      '~~~s..s~~~',
      '~~s....s~~',
      '~s......s~',
      '~s......s~',
      '~~ssssss~~',
    ],
    units: [
      ...army(18, 17),
      // The tower sits on the north tip and the court rings its lagoon: the water inside the island
      // splits a charge in two, so the army must pick a side of the lagoon.
      foe('king', 5, 0, 28),
      foe('queen', 4, 0, 7),
      foe('rook', 2, 5, 6),
      foe('rook', 7, 5, 6),
      foe('knight', 3, 5, 5),
      foe('knight', 6, 5, 5),
      foe('bishop', 2, 6, 4),
      foe('bishop', 7, 6, 4),
      foe('pawn', 4, 6, 3),
      foe('pawn', 5, 6, 3),
      foe('pawn', 4, 7, 3),
      foe('pawn', 5, 7, 3),
    ],
    actions: 3,
  },
  {
    name: 'THE BROKEN BRIDGE',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#141410',
    ground: '#a08a5e',
    floor: 'island',
    fog: true,
    kingdom: { name: 'THE GOLD COURT', color: '#9a7a1e' },
    // The planks are broken on purpose: a horse can leap the sea, a walker goes around it. Every
    // channel is four wide, so going around is always possible.
    rows: [
      '~~~ssss~~~',
      '~~s....s~~',
      '~~P....s~~',
      '~~s..T.s~~',
      '~~s....s~~',
      '~~s....s~~',
      '~~s..s.s~~',
      '~~~bb~bb~~',
      '~~~bb~~~~~',
      '~~~bb~bb~~',
      '~~s..s.s~~',
      '~~s....s~~',
      '~~s....P~~',
      '~~s....s~~',
      '~~~s%.s~~~',
      '~~s....s~~',
      '~~%....s~~',
      '~s......s~',
      '~s......s~',
      '~~ssssss~~',
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 0, 30),
      foe('queen', 5, 1, 7),
      foe('rook', 2, 1, 6),
      foe('rook', 7, 1, 6),
      foe('knight', 3, 2, 5),
      foe('knight', 6, 2, 5),
      foe('bishop', 2, 2, 4),
      foe('bishop', 7, 2, 4),
      foe('pawn', 3, 3, 3),
      foe('pawn', 6, 3, 3),
      foe('pawn', 3, 4, 3),
      foe('pawn', 6, 4, 3),
    ],
    actions: 3,
  },

  // ---- the iron fleet: decks, gangplanks, and the sea between the hulls ----
  {
    name: 'THE DROWNED FLEET',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0a1418',
    ground: '#5b4a35',
    floor: 'rock',
    fog: true,
    kingdom: { name: 'THE STEEL COURT', color: '#3f6f92' },
    rows: [
      '~~~....~~~',
      '~~......~~',
      '~........~',
      '~........~',
      '~........~',
      '~........~',
      '~C......C~',
      '~~bb~~bb~~',
      '~~......~~',
      '~........~',
      '~........~',
      '~........~',
      '~C......C~',
      '~~......~~',
      '~~bb~~bb~~',
      '~~......~~',
      '~........~',
      '~........~',
      '~........~',
      '~~~....~~~',
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 1, 32),
      foe('queen', 5, 2, 7),
      foe('rook', 1, 3, 6),
      foe('rook', 8, 3, 6),
      foe('knight', 2, 3, 5),
      foe('knight', 7, 3, 5),
      foe('bishop', 2, 4, 4),
      foe('bishop', 7, 4, 4),
      foe('pawn', 3, 5, 3),
      foe('pawn', 4, 5, 3),
      foe('pawn', 5, 5, 3),
      foe('pawn', 6, 5, 3),
      // The court's statues wait on the middle shelf, so the army meets them at the first plank.
      foe('idol', 2, 9, 6),
      foe('sphinx', 7, 9, 6),
    ],
    actions: 3,
  },
  {
    name: 'THE GANGPLANK',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0c1620',
    ground: '#57452f',
    floor: 'rock',
    fog: true,
    kingdom: { name: 'THE PLUM COURT', color: '#7a2f63' },
    rows: [
      '~~~....~~~',
      '~~......~~',
      '~........~',
      '~........~',
      '~........~',
      '~~bbbb~~~~',
      '~C......C~',
      '~........~',
      '~........~',
      '~........~',
      '~........~',
      '~~bbbb~~~~',
      '~C......C~',
      '~........~',
      '~........~',
      '~~......~~',
      '~~......~~',
      '~........~',
      '~........~',
      '~~~....~~~',
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 1, 34),
      foe('queen', 5, 2, 7),
      foe('rook', 1, 2, 6),
      foe('rook', 8, 2, 6),
      foe('knight', 2, 3, 5),
      foe('bishop', 7, 3, 4),
      foe('pawn', 3, 4, 3),
      foe('pawn', 4, 4, 3),
      foe('pawn', 5, 4, 3),
      foe('pawn', 6, 4, 3),
    ],
    actions: 3,
  },
  {
    name: 'THE CATAPULT DECK',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0a1a1a',
    ground: '#5e4a30',
    floor: 'rock',
    fog: true,
    kingdom: { name: 'THE TEAL COURT', color: '#2f6f6f' },
    rows: [
      '~~~....~~~',
      '~........~',
      '~........~',
      '~........~',
      '~~......~~',
      '~~bbbb~~~~',
      '~C......C~',
      '~........~',
      '~........~',
      '~........~',
      '~........~',
      '~........~',
      '~~bbbb~~~~',
      '~~~....~~~',
      '~~~....~~~',
      '~~C....C~~',
      '~........~',
      '~........~',
      '~........~',
      '~~~....~~~',
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 1, 36),
      foe('queen', 5, 1, 7),
      foe('rook', 1, 2, 6),
      foe('rook', 8, 2, 6),
      foe('rook', 1, 3, 6),
      foe('knight', 2, 3, 5),
      foe('knight', 7, 3, 5),
      foe('pawn', 3, 4, 3),
      foe('pawn', 4, 4, 3),
      foe('pawn', 5, 4, 3),
      foe('pawn', 6, 4, 3),
    ],
    actions: 4,
  },

  // ---- the rogue mind: the fleet's flag was a machine, and the last board is its own ----
  {
    name: 'THE ROGUE MIND',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#02070d',
    ground: '#04202b',
    floor: 'grid',
    fog: true,
    glitch: true,
    kingdom: { name: 'THE ROGUE AI', color: '#39e6ff' },
    // The deck is gone: this is the inside of the machine. The sea is dead grid, and the court
    // is a wave of hacked foot soldiers behind its lords.
    rows: [
      ground(','),
      ground('d'),
      ground(','),
      ground('d'),
      ground(',', [4, 2]),
      ground(',', [4, 2]),
      ground('d'),
      ground(',', [2, 3]),
      ground(',', [2, 3]),
      ground('d'),
      ground(',', [6, 2]),
      ground(',', [6, 2]),
      ground('d'),
      ground(',', [3, 4]),
      ground(',', [3, 4]),
      ground('d'),
      ground(','),
      ground('d'),
      ground(','),
      ground(','),
    ],
    units: [
      ...army(18, 17),
      foe('king', 4, 1, 44),
      foe('queen', 5, 1, 7),
      foe('rook', 2, 0, 6),
      foe('rook', 7, 0, 6),
      foe('knight', 3, 1, 5),
      foe('knight', 6, 1, 5),
      foe('bishop', 1, 0, 4),
      foe('bishop', 8, 0, 4),
      foe('pawn', 2, 1, 3),
      foe('pawn', 7, 1, 3),
      foe('pawn', 1, 1, 3),
      foe('pawn', 8, 1, 3),
      foe('pawn', 3, 2, 3),
      foe('pawn', 4, 2, 3),
      foe('pawn', 5, 2, 3),
      foe('pawn', 6, 2, 3),
      foe('pawn', 2, 2, 3),
      foe('pawn', 7, 2, 3),
      foe('sphinx', 4, 3, 8),
      foe('stonehead', 5, 0, 9),
    ],
    actions: 4,
  },
];

/**
 * Demo boards. Each one shows a single rule on its own, so it can be felt without the campaign
 * around it: `?level=rain`, `meteor`, `boss`, `fleet` or `horde`. They are not in STAGES and never
 * touch a save.
 */
export const DEMO_STAGES: Record<string, StageDef> = {
  // Rain: every step can slip, and every push goes one square further.
  rain: {
    name: 'DEMO: THE SLICK FIELD',
    mode: 'kingdoms',
    w: 10,
    h: 8,
    actions: 3,
    floor: 'meadow',
    sky: '#0b1114',
    ground: '#2d4a2a',
    weather: 'rain',
    // `w` is standing water: a piece that lands in a puddle slides on through, every time.
    rows: [
      '..........',
      '..#....#..',
      '....w.....',
      '....%.....',
      '..........',
      '..#..w.#..',
      '..........',
      '.....%..w.',
    ],
    units: [
      ...army(6, 5),
      { kind: 'king', side: 'black', x: 4, y: 1, hp: 14 },
      { kind: 'queen', side: 'black', x: 6, y: 1, hp: 7 },
      { kind: 'rook', side: 'black', x: 2, y: 1, hp: 6 },
      { kind: 'pawn', side: 'black', x: 3, y: 2, hp: 3 },
      { kind: 'pawn', side: 'black', x: 5, y: 2, hp: 3 },
      { kind: 'knight', side: 'black', x: 7, y: 2, hp: 5 },
    ],
  },
  // Meteors: no court to fight. The clock runs on its own, a rock falls every few seconds, and the
  // only way out is the gate of the fortress at the far end. Every piece that reaches that door is
  // inside the walls and scores, and the king reaching it wins.
  //
  // The board is long on purpose: a road runs from the army all the way up to the gate, and the
  // walk is the drama. Twenty-two rows is two screens of ground, so the sky has time to take pieces
  // on the way and a player has room to lose the road and find it again.
  meteor: {
    name: 'DEMO: THE FALLING SKY',
    mode: 'kingdoms',
    w: 10,
    h: 22,
    actions: 4,
    floor: 'trampled',
    sky: '#160f10',
    ground: '#3a2f2a',
    fog: false,
    weather: 'meteor',
    // The gate stands three rows from the top, so the whole castle is on the board: a building three
    // cells tall needs the room above its own square, and a castle cut off at the sky reads as a bug.
    escape: { x: 5, y: 3 },
    rows: [
      '..........',
      '..........',
      '..........',
      '.....E....',
      '.....d....',
      '..#..d....',
      '.....d....',
      '..%.dd....',
      '....dd....',
      '....dd....',
      '#...dd..T.',
      '....dd....',
      '....dd.#..',
      '....dd....',
      '..%..d....',
      '.....d..%.',
      '..#..d....',
      '.....d....',
      '.....d....',
      '..........',
      '.....d...T',
      '..........',
    ],
    units: [...army(20, 19)],
  },
  // A court boss: a black rook three times the size of a piece. It never strikes a neighbour: it
  // leaps up to two squares and lands, and every piece beside the landing square takes the quake.
  boss: {
    name: 'DEMO: THE GREAT ROOK',
    mode: 'kingdoms',
    w: 10,
    h: 8,
    actions: 3,
    floor: 'throne',
    sky: '#120f0c',
    ground: '#4a3f33',
    kingdom: { name: 'THE STONE COURT', color: '#6b5a44' },
    rows: Array(8).fill('..........'),
    units: [
      ...army(6, 5),
      { kind: 'rook', side: 'black', x: 4, y: 3, hp: 30, boss: true },
      { kind: 'pawn', side: 'black', x: 2, y: 3, hp: 3 },
      { kind: 'pawn', side: 'black', x: 7, y: 3, hp: 3 },
      { kind: 'bishop', side: 'black', x: 1, y: 1, hp: 4 },
      { kind: 'bishop', side: 'black', x: 8, y: 1, hp: 4 },
    ],
  },
  // The fleet: three hulls from the ship tileset, moored side by side — each alongside the next, never
  // bow to stern — with open sea between the decks and a gangplank laid across each gap. The court
  // holds two of the three ships, so the army has to cross water to reach it.
  // `deck.png` comes in two steps: `tools/fleet.py` cut the artist's own hulls out of the pack's
  // Tiled map, and `tools/deck-board.py` lays them out and draws a plain plank between each pair of
  // decks. One 32 px tile is one board cell, so the deck, the rail and the hull are the artist's
  // arrangement, and the planks are the only roads between ships. Every cell that is not deck or
  // plank is water: a piece shoved past the rail is gone.
  fleet: {
    name: 'DEMO: THE FLEET DECK',
    mode: 'kingdoms',
    w: 23,
    h: 31,
    actions: 3,
    floor: 'deck',
    sky: '#0a1418',
    ground: '#5b4a35',
    kingdom: { name: 'THE PLUM COURT', color: '#7a2f63' },
    // A row is the deck image's own tile row, printed by `python3 tools/deck-board.py`: a cell is deck
    // when the whole cell is flat deck timber. The three hulls lie alongside, with open sea between
    // them, and a gangplank over each gap. The rail, the hull's wall and the sea are water, so a shove
    // there is a drowning. The planks sit at different columns, so the fleet is not one straight lane.
    rows: [
      '~~~~~~~~~....~~~..~~~~.',
      '~~~~~~.................',
      '~~~....................',
      '~~~~...................',
      '~~~~~..................',
      '~~~~~~~~...............',
      '~~~~~~~~~~...~~~~~~~~~~',
      '~~~~~~~~~~...~~~~~~~~~~',
      '~~~~~~~~~~...~~~~~~~~~~',
      '~~~~~~~~~~...~~~~~~~~~~',
      '~~~~~~~~~~...~~~~~~~~~~',
      '~~~~....~~..........~~~',
      '~~~.............~...~~~',
      '~~~.................~~~',
      '~~~.................~~~',
      '~~~................~~~~',
      '~~~.............~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~~~~...~~~~~~~~~~~~~~~',
      '~~........~~~~....~~~~~',
      '~~...~.............~~~~',
      '~~.................~~~~',
      '~~.................~~~~',
      '~~~................~~~~',
      '~~~~~~.............~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    units: [
      // The army holds the near ship, the way it would board a fleet: the back rank behind a line
      // of foot soldiers, and the sea at its back.
      { kind: 'rook', side: 'white', x: 6, y: 27 },
      { kind: 'knight', side: 'white', x: 7, y: 27 },
      { kind: 'bishop', side: 'white', x: 8, y: 27 },
      { kind: 'queen', side: 'white', x: 9, y: 27 },
      { kind: 'king', side: 'white', x: 10, y: 27 },
      { kind: 'bishop', side: 'white', x: 11, y: 27 },
      { kind: 'knight', side: 'white', x: 12, y: 27 },
      { kind: 'rook', side: 'white', x: 13, y: 27 },
      ...Array.from({ length: 8 }, (_, i): StageUnit => ({ kind: 'pawn', side: 'white', x: i + 6, y: 26 })),
      // The court holds the middle ship with its statues, and its king waits on the far ship behind a
      // line of foot soldiers: the army has to take one plank to reach the court and a second to
      // reach the king.
      { kind: 'rook', side: 'black', x: 6, y: 14, hp: 6 },
      { kind: 'idol', side: 'black', x: 7, y: 14, hp: 6 },
      { kind: 'bishop', side: 'black', x: 8, y: 14, hp: 4 },
      { kind: 'sphinx', side: 'black', x: 9, y: 14, hp: 5 },
      { kind: 'knight', side: 'black', x: 10, y: 14, hp: 5 },
      { kind: 'stonehead', side: 'black', x: 11, y: 14, hp: 9 },
      ...Array.from({ length: 6 }, (_, i): StageUnit => ({ kind: 'pawn', side: 'black', x: 6 + i, y: 13, hp: 3 })),
      { kind: 'knight', side: 'black', x: 13, y: 3, hp: 5 },
      { kind: 'bishop', side: 'black', x: 14, y: 3, hp: 4 },
      { kind: 'queen', side: 'black', x: 15, y: 3, hp: 7 },
      { kind: 'king', side: 'black', x: 16, y: 3, hp: 20 },
      { kind: 'bishop', side: 'black', x: 17, y: 3, hp: 4 },
      { kind: 'rook', side: 'black', x: 18, y: 3, hp: 6 },
      ...Array.from({ length: 6 }, (_, i): StageUnit => ({ kind: 'pawn', side: 'black', x: 13 + i, y: 2, hp: 3 })),
    ],
  },
  // A sea campaign board, open, with its plank bridge in view: the salt kingdom's channels are
  // joined the same way the fleet's hulls are joined, and the bridge is the only place a piece can
  // cross that water. Fog is off here so the whole board and both ends of the bridge show at once.
  salt: {
    ...STAGES[4],
    name: 'DEMO: THE SALT BRIDGES',
    fog: false,
  },
  // The court's other board pieces: a shrine idol and a carved sphinx, both on their plinths.
  horde: {
    name: 'DEMO: THE COURT HORDE',
    mode: 'kingdoms',
    w: 10,
    h: 8,
    actions: 3,
    floor: 'throne',
    sky: '#11100f',
    ground: '#41333c',
    kingdom: { name: 'THE ASH COURT', color: '#6b4a3c' },
    rows: [
      '..........',
      '..........',
      '..........',
      '....d.....',
      '..........',
      '..........',
      '..........',
      '..........',
    ],
    units: [
      ...army(6, 5),
      { kind: 'king', side: 'black', x: 4, y: 0, hp: 14 },
      { kind: 'idol', side: 'black', x: 2, y: 1, hp: 6 },
      { kind: 'sphinx', side: 'black', x: 6, y: 1, hp: 5 },
      { kind: 'totem', side: 'black', x: 8, y: 3, hp: 7 },
      { kind: 'stonehead', side: 'black', x: 0, y: 2, hp: 9 },
      { kind: 'idol', side: 'black', x: 3, y: 3, hp: 6 },
      { kind: 'pawn', side: 'black', x: 7, y: 2, hp: 3 },
    ],
  },
};

/** Terrain legend: . grass  , stone  d dirt  w puddle  ~ water (blocks)  b plank bridge  ^ spikes  # rock
 * (rough, one step to break)  T tree  % bush  I pillar */
export const terrainFor = (c: string): { terrain: 'grass' | 'stone' | 'dirt' | 'sand' | 'water' | 'plank'; hazard: 'spikes' | null; prop: PropKind | null; puddle?: boolean } => {
  const dry = { terrain: 'grass' as const, hazard: null, prop: null, puddle: false };
  switch (c) {
    case 's':
      return { terrain: 'sand', hazard: null, prop: null };
    case 'w':
      return { ...dry, puddle: true };
    case ',':
      return { terrain: 'stone', hazard: null, prop: null };
    case 'd':
      return { terrain: 'dirt', hazard: null, prop: null };
    case '~':
      return { terrain: 'water', hazard: null, prop: null };
    case 'b':
      return { terrain: 'plank', hazard: null, prop: null };
    case '^':
      return { terrain: 'stone', hazard: 'spikes', prop: null };
    case '#':
      return { terrain: 'grass', hazard: null, prop: 'rock' };
    case 'T':
      return { terrain: 'grass', hazard: null, prop: 'tree' };
    case '%':
      return { terrain: 'grass', hazard: null, prop: 'bush' };
    case 'P':
      return { terrain: 'sand', hazard: null, prop: 'palm' };
    case 'g':
      return { terrain: 'sand', hazard: null, prop: 'bush' };
    case 'C':
      return { terrain: 'stone', hazard: null, prop: 'crag' };
    case 'I':
      return { terrain: 'stone', hazard: null, prop: 'banner' };
    default:
      return { terrain: 'grass', hazard: null, prop: null };
  }
};
