import { PIECES } from './pieces';
import { rng } from './rng';
import { key, type ActionIntent, type Side } from './types';
import type { World } from './world';

/**
 * Bounded heuristic scorer. It reads only public World state, picks one action per call,
 * and never plans more than the current move. Fast on 10x10 boards.
 */
export function chooseAction(world: World): ActionIntent | null {
  const st = world.state;
  const side: Side = st.turn;
  const foe: Side = side === 'white' ? 'black' : 'white';
  const king = world.king(foe);
  if (!king) return null;
  const threat = world.attacked(foe);
  const rand = rng(st.seed + st.turnNo * 31 + st.actions * 7 + st.units.length);
  let best: ActionIntent | null = null;
  let bestScore = -Infinity;
  // A lone king must hunt, or two kings circle each other until the sun burns out.
  const lone = st.units.filter((u) => u.alive && u.side === side).length === 1;

  for (const u of st.units) {
    if (!u.alive || u.side !== side) continue;
    // A queen or king that has spent its three actions cannot act again this turn.
    if (world.actionsLeft(u.id) <= 0) continue;
    // Closing distance is scored as progress, not as an absolute penalty, or the AI shuffles.
    const before = st.mode === 'kingdoms' ? Math.hypot(u.x - king.x, u.y - king.y) : Math.hypot(u.x - st.w / 2, u.y - 3.5);
    for (const o of world.queryMoves(u.id)) {
      const target = o.targetKind === 'enemy' ? world.occupied(o.to.x, o.to.y) : undefined;
      let score = rand();
      if (target) {
        const kill = st.mode === 'chess' || target.hp <= u.atk;
        score += 30 + PIECES[target.kind].value * 5 + (kill ? 40 : 0);
        if (target.kind === 'king') score += 600;
        if (threat.has(key(o.to.x, o.to.y)) && target.kind !== 'king') score -= 8;
      } else {
        const after = st.mode === 'kingdoms' ? Math.hypot(o.to.x - king.x, o.to.y - king.y) : Math.hypot(o.to.x - st.w / 2, o.to.y - 3.5);
        score += (before - after) * (lone ? 18 : 10);
        if (threat.has(key(o.to.x, o.to.y))) score -= 14;
        if (u.kind === 'king' && st.mode === 'kingdoms') score -= lone ? 0 : 12;
        if (u.kind === 'pawn') score += 2;
        // Long empty slides are usually a piece wandering off the fight.
        if (o.path.length > 3) score -= 6;
      }
      // Sweeping a line through an enemy is damage too, and hitting the king is the point.
      for (const id of o.hits ?? []) {
        const t = world.unit(id);
        if (!t || !t.alive) continue;
        score += 20 + PIECES[t.kind].value * 4 + (t.kind === 'king' ? 300 : 0);
      }
      if (o.path.some((c) => world.tile(c.x, c.y)?.hazard)) score -= 24;
      if (score > bestScore) {
        bestScore = score;
        best = { type: 'move', unitId: u.id, to: o.to };
      }
    }
  }
  if (best && st.turnNo < 4) console.log('[KC:AI]', side, 'picks', best.unitId, '->', best.to.x, best.to.y, 'score', bestScore.toFixed(1));
  return best;
}
