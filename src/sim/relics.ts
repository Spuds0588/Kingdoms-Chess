import type { GameState, PieceKind, Side } from './types';

export type RelicId = 'banner' | 'whetstone' | 'thorns' | 'levy' | 'boots' | 'bash' | 'walls' | 'church' | 'training' | 'barracks';

export interface Relic {
  id: RelicId;
  name: string;
  desc: string;
  /** The chess piece shown as this relic's icon: the army's own art, not a new pack. */
  sprite: PieceKind;
}

export const RELICS: Relic[] = [
  { id: 'banner', name: 'IRON BANNER', desc: 'Every soldier gains +1 max HP.', sprite: 'pawn' },
  { id: 'whetstone', name: 'WHETSTONE', desc: 'Knights and bishops gain +1 ATK.', sprite: 'knight' },
  { id: 'thorns', name: 'THORN CROWN', desc: 'Your King gains +2 ATK.', sprite: 'king' },
  { id: 'levy', name: 'PEASANT LEVY', desc: 'A free pawn joins each stage.', sprite: 'pawn' },
  { id: 'boots', name: 'SWIFT BOOTS', desc: 'One extra action every turn.', sprite: 'queen' },
  { id: 'bash', name: 'SHIELD BASH', desc: 'A guard knocks its attacker back one square.', sprite: 'rook' },
  { id: 'walls', name: 'FORTIFY WALLS', desc: 'One more rook joins each stage.', sprite: 'rook' },
  { id: 'church', name: 'BUILD CHURCH', desc: 'One more bishop joins each stage.', sprite: 'bishop' },
  { id: 'training', name: 'KNIGHT TRAINING', desc: 'One more knight joins each stage.', sprite: 'knight' },
  { id: 'barracks', name: 'BUILD BARRACKS', desc: 'Three more pawns join each stage.', sprite: 'pawn' },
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

/** How many copies of one relic the army holds. Relics stack, so ten of one is a real build. */
export const held = (state: GameState, id: RelicId): number => state.relics.filter((r) => r === id).length;

/** Stage-start hooks. Kept as plain functions: a hook pipeline with six relics is over-engineering. */
export function relicStats(state: GameState, kind: PieceKind, side: Side): { hp: number; atk: number } {
  return {
    // Relics are the player's: the black army never gains from them.
    hp:
      (side === 'white' ? held(state, 'banner') : 0) +
      // Your King toughens with the campaign: the enemy Kings grow to 44 HP, so 12 does not last a run.
      (kind === 'king' && side === 'white' ? Math.max(0, state.stage - 1) * 2 : 0),
    atk:
      (state.relics.includes('whetstone') && (kind === 'knight' || kind === 'bishop') && side === 'white' ? held(state, 'whetstone') : 0) +
      (kind === 'king' && side === 'white' ? held(state, 'thorns') * 2 : 0),
  };
}

export const extraActions = (state: GameState): number => held(state, 'boots');
export const guardKnockback = (state: GameState): boolean => held(state, 'bash') > 0;

