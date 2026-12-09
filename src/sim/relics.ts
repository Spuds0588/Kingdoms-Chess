import type { GameState, PieceKind, Side } from './types';

export type RelicId = 'banner' | 'whetstone' | 'thorns' | 'levy' | 'boots' | 'ward' | 'walls' | 'church' | 'training' | 'barracks';

export interface Relic {
  id: RelicId;
  name: string;
  desc: string;
  icon: string;
}

export const RELICS: Relic[] = [
  { id: 'banner', name: 'IRON BANNER', desc: 'Every soldier gains +1 max HP.', icon: '⚑' },
  { id: 'whetstone', name: 'WHETSTONE', desc: 'Knights and bishops gain +1 ATK.', icon: '✦' },
  { id: 'thorns', name: 'THORN CROWN', desc: 'Your King gains +2 ATK.', icon: '♔' },
  { id: 'levy', name: 'PEASANT LEVY', desc: 'A free pawn joins each stage.', icon: '♟' },
  { id: 'boots', name: 'SWIFT BOOTS', desc: 'One extra action every turn.', icon: '≫' },
  { id: 'ward', name: 'SPIKE WARD', desc: 'Spike traps cannot hurt your army.', icon: '◈' },
  { id: 'walls', name: 'FORTIFY WALLS', desc: 'One more rook joins each stage.', icon: '♜' },
  { id: 'church', name: 'BUILD CHURCH', desc: 'One more bishop joins each stage.', icon: '♝' },
  { id: 'training', name: 'KNIGHT TRAINING', desc: 'One more knight joins each stage.', icon: '♞' },
  { id: 'barracks', name: 'BUILD BARRACKS', desc: 'Three more pawns join each stage.', icon: '♟' },
];

/** Extra pieces a relic adds at the start of every field stage. */
export const RECRUITS: Partial<Record<RelicId, { kind: PieceKind; n: number }>> = {
  levy: { kind: 'pawn', n: 1 },
  walls: { kind: 'rook', n: 1 },
  church: { kind: 'bishop', n: 1 },
  training: { kind: 'knight', n: 1 },
  barracks: { kind: 'pawn', n: 3 },
};

export const recruits = (state: GameState): { kind: PieceKind; n: number }[] =>
  state.relics.map((id) => RECRUITS[id as RelicId]).filter((r): r is { kind: PieceKind; n: number } => !!r);

const byId = new Map(RELICS.map((r) => [r.id, r]));
export const relic = (id: string): Relic => byId.get(id as RelicId) ?? RELICS[0];

/** Stage-start hooks. Kept as plain functions: a hook pipeline with six relics is over-engineering. */
export function relicStats(state: GameState, kind: PieceKind, side: Side): { hp: number; atk: number } {
  return {
    // Relics are the player's: the black army never gains from them.
    hp: state.relics.includes('banner') && side === 'white' ? 1 : 0,
    atk:
      (state.relics.includes('whetstone') && (kind === 'knight' || kind === 'bishop') && side === 'white' ? 1 : 0) +
      (state.relics.includes('thorns') && kind === 'king' && side === 'white' ? 2 : 0),
  };
}

export const extraActions = (state: GameState): number => (state.relics.includes('boots') ? 1 : 0);
export const wardActive = (state: GameState): boolean => state.relics.includes('ward');

