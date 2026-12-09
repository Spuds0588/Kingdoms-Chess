import type { GameState, PieceKind, Side } from './types';

export type RelicId = 'banner' | 'whetstone' | 'thorns' | 'levy' | 'boots' | 'ward';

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
];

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
export const hasLevy = (state: GameState): boolean => state.relics.includes('levy');
