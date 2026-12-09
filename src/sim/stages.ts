import type { PieceKind, Side } from './types';

export interface StageUnit {
  kind: PieceKind;
  side: Side;
  x: number;
  y: number;
  hp?: number;
}

export interface StageDef {
  name: string;
  sub: string;
  intro: string;
  mode: 'chess' | 'kingdoms';
  w: number;
  h: number;
  rows: string[];
  units: StageUnit[];
  /** Actions per turn once the stage is in kingdoms mode. */
  actions: number;
  sky: string;
  ground: string;
  /** Player moves that must pass before the board cracks (stage 1 only). */
  revealAfter?: number;
  /** The battlefield the old board grows into: rows are inserted, the black court retreats north. */
  reveal?: { w: number; h: number; rows: string[]; blacks: StageUnit[] };
  /** Real floor tiles for the meadow. One element per stage: 1 field, 2 obstacles, 3 hazards, 4 boss. */
  floor?: 'meadow' | 'trampled' | 'throne';
  /** Hide the far field until your pieces can see it. */
  fog?: boolean;
  /** The stage teaches the guard stance. Off in stages 1 and 2. */
  guard?: boolean;
}

// Terrain legend: . grass  , stone  d dirt  ~ water (blocks)  ^ spikes  # rock  T tree  % bush  I pillar
export const STAGES: StageDef[] = [
  {
    name: 'THE OLD BOARD',
    sub: 'Opening position · White to move',
    intro: 'A faithful chess simulation.',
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
        { kind: 'bishop', side: 'black', x: 2, y: 2 },
        { kind: 'knight', side: 'black', x: 5, y: 2 },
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
    actions: 1,
  },
  {
    name: 'THE CRACKED FIELD',
    sub: 'Open ground · Two actions a turn',
    intro: 'Trees where the squares were.',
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
    units: [
      { kind: 'rook', side: 'white', x: 1, y: 19 },
      { kind: 'knight', side: 'white', x: 2, y: 19 },
      { kind: 'bishop', side: 'white', x: 3, y: 19 },
      { kind: 'queen', side: 'white', x: 4, y: 19 },
      { kind: 'king', side: 'white', x: 5, y: 19 },
      { kind: 'bishop', side: 'white', x: 6, y: 19 },
      { kind: 'knight', side: 'white', x: 7, y: 19 },
      { kind: 'rook', side: 'white', x: 8, y: 19 },
      ...Array.from({ length: 8 }, (_, i) => ({ kind: 'pawn' as const, side: 'white' as const, x: i + 1, y: 18 })),
      { kind: 'king', side: 'black', x: 4, y: 1 },
      { kind: 'queen', side: 'black', x: 5, y: 1 },
      { kind: 'rook', side: 'black', x: 8, y: 2 },
      { kind: 'bishop', side: 'black', x: 6, y: 2 },
      { kind: 'knight', side: 'black', x: 1, y: 3 },
      { kind: 'pawn', side: 'black', x: 3, y: 2 },
      { kind: 'pawn', side: 'black', x: 8, y: 3 },
    ],
    actions: 2,
  },
  {
    name: 'THE IRON GATE',
    sub: 'Spiked causeway · Black dug in',
    // The stage that teaches the guard stance. One line, on the card the stage already has.
    intro: 'Tap a piece twice to set it on guard. It strikes the first enemy that steps beside it.',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#0c0d12',
    ground: '#3a3a44',
    floor: 'trampled',
    // Fog stays for the rest of the run: every field is scouted, not read off the map.
    fog: true,
    // Guard is taught here and stays for the throne.
    guard: true,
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
      { kind: 'rook', side: 'white', x: 1, y: 19 },
      { kind: 'knight', side: 'white', x: 2, y: 19 },
      { kind: 'bishop', side: 'white', x: 3, y: 19 },
      { kind: 'queen', side: 'white', x: 4, y: 19 },
      { kind: 'king', side: 'white', x: 5, y: 19 },
      { kind: 'bishop', side: 'white', x: 6, y: 19 },
      { kind: 'knight', side: 'white', x: 7, y: 19 },
      { kind: 'rook', side: 'white', x: 8, y: 19 },
      ...Array.from({ length: 8 }, (_, i) => ({ kind: 'pawn' as const, side: 'white' as const, x: i + 1, y: 18 })),
      { kind: 'king', side: 'black', x: 7, y: 0, hp: 20 },
      { kind: 'queen', side: 'black', x: 6, y: 0, hp: 9 },
      { kind: 'rook', side: 'black', x: 0, y: 1, hp: 7 },
      { kind: 'bishop', side: 'black', x: 8, y: 1, hp: 5 },
      { kind: 'knight', side: 'black', x: 2, y: 2, hp: 6 },
      { kind: 'pawn', side: 'black', x: 3, y: 1, hp: 3 },
      { kind: 'pawn', side: 'black', x: 6, y: 1, hp: 3 },
    ],
    actions: 2,
  },
  {
    name: 'THE THRONE',
    sub: 'The black King waits in the hall',
    intro: 'Win the last board.',
    mode: 'kingdoms',
    w: 10,
    h: 20,
    sky: '#150f14',
    ground: '#41333c',
    floor: 'throne',
    fog: true,
    guard: true,
    // 20 rows: a long hall, so the King's end is still under cloud when the run starts.
    rows: [
      ',,,,,,,,,,',
      ',II.dd.II,',
      ',I..dd..I,',
      ',...dd...,',
      ',,,.dd.,,,',
      ',,,.dd.,,,',
      ',...dd...,',
      ',I..dd..I,',
      ',,,.dd.,,,',
      ',,,.dd.,,,',
      ',,,.dd.,,,',
      ',...dd...,',
      ',I..dd..I,',
      ',,,.dd.,,,',
      ',,,.dd.,,,',
      ',...dd...,',
      ',,,.dd.,,,',
      ',...dd...,',
      ',,,,,,,,,,',
      ',,,.dd.,,,',
    ],
    units: [
      { kind: 'rook', side: 'white', x: 1, y: 19 },
      { kind: 'knight', side: 'white', x: 2, y: 19 },
      { kind: 'bishop', side: 'white', x: 3, y: 19 },
      { kind: 'queen', side: 'white', x: 4, y: 19 },
      { kind: 'king', side: 'white', x: 5, y: 19 },
      { kind: 'bishop', side: 'white', x: 6, y: 19 },
      { kind: 'knight', side: 'white', x: 7, y: 19 },
      { kind: 'rook', side: 'white', x: 8, y: 19 },
      ...Array.from({ length: 8 }, (_, i) => ({ kind: 'pawn' as const, side: 'white' as const, x: i + 1, y: 18 })),
      { kind: 'king', side: 'black', x: 4, y: 1, hp: 32 },
      { kind: 'queen', side: 'black', x: 6, y: 1, hp: 9 },
      { kind: 'rook', side: 'black', x: 0, y: 2, hp: 7 },
      { kind: 'bishop', side: 'black', x: 8, y: 3, hp: 5 },
      { kind: 'pawn', side: 'black', x: 6, y: 3, hp: 3 },
      { kind: 'knight', side: 'black', x: 2, y: 2, hp: 6 },
      { kind: 'pawn', side: 'black', x: 4, y: 2, hp: 3 },
      { kind: 'pawn', side: 'black', x: 5, y: 2, hp: 3 },
    ],
    actions: 2,
  },
];

export const terrainFor = (c: string): { terrain: 'grass' | 'stone' | 'dirt' | 'water'; hazard: 'spikes' | null; prop: 'tree' | 'rock' | 'bush' | 'pillar' | 'banner' | null } => {
  switch (c) {
    case ',':
      return { terrain: 'stone', hazard: null, prop: null };
    case 'd':
      return { terrain: 'dirt', hazard: null, prop: null };
    case '~':
      return { terrain: 'water', hazard: null, prop: null };
    case '^':
      return { terrain: 'stone', hazard: 'spikes', prop: null };
    case '#':
      return { terrain: 'grass', hazard: null, prop: 'rock' };
    case 'T':
      return { terrain: 'grass', hazard: null, prop: 'tree' };
    case '%':
      return { terrain: 'grass', hazard: null, prop: 'bush' };
    case 'I':
      return { terrain: 'stone', hazard: null, prop: 'banner' };
    default:
      return { terrain: 'grass', hazard: null, prop: null };
  }
};
