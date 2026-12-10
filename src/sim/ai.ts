import { PIECES } from './pieces';
import { rng } from './rng';
import { key, type ActionIntent, type Side, type Unit } from './types';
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
  // A queen or king acts three times on its turn, so a square next to one is not safe at all:
  // a court lord can walk in and strike three times, which is a whole King at twelve health.
  const lordZone = new Set<string>();
  for (const v of st.units) {
    if (!v.alive || v.side !== foe || (v.kind !== 'queen' && v.kind !== 'king')) continue;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) lordZone.add(key(v.x + dx, v.y + dy));
  }
  const rand = rng(st.seed + st.turnNo * 31 + st.actions * 7 + st.units.length);
  let best: ActionIntent | null = null;
  let bestScore = -Infinity;
  // A lone king must hunt, or two kings circle each other until the sun burns out.
  const lone = st.units.filter((u) => u.alive && u.side === side).length === 1;
  // Two kings left and both walk away: the board never ends. Once the foe has only its King, a King hunts.
  const foeLone = st.units.filter((u) => u.alive && u.side === foe).length === 1;
  const soldiers = st.units.filter((v) => v.alive && v.side === side && v.kind !== 'queen' && v.kind !== 'king');
  // The court is not brave. A queen or king that runs ahead of its own line is a gift, and the
  // enemy clears the field with it, so lords stay behind the soldiers and off any square the foe
  // can hit.
  const timid = (u: Unit, x: number, y: number): number => {
    // No soldiers left means no line to hide behind: the lords hunt, or the board never ends.
    if (lone || !soldiers.length || (u.kind !== 'queen' && u.kind !== 'king')) return 0;
    let near = Infinity;
    for (const s of soldiers) near = Math.min(near, Math.hypot(s.x - x, s.y - y));
    const behind = near > 3 ? (near - 3) * 6 : 0;
    return behind + (threat.has(key(x, y)) ? (u.kind === 'king' ? 80 : 50) : 0);
  };

  for (const u of st.units) {
    if (!u.alive || u.side !== side) continue;
    // A queen or king that has spent its three actions cannot act again this turn.
    if (world.actionsLeft(u.id) <= 0) continue;
    // Closing distance is scored as progress, not as an absolute penalty, or the AI shuffles.
    const before = st.mode === 'kingdoms' ? Math.hypot(u.x - king.x, u.y - king.y) : Math.hypot(u.x - st.w / 2, u.y - 3.5);
    for (const o of world.queryMoves(u.id)) {
      // A boss never strikes a piece: it leaps and lands, and the landing throws every neighbour.
      // It only jumps where the quake catches somebody, and it would rather do that than walk.
      if (o.stomp) {
        let quake = 0;
        for (const v of st.units) {
          if (!v.alive || v.side === side) continue;
          if (Math.max(Math.abs(v.x - o.to.x), Math.abs(v.y - o.to.y)) !== 1) continue;
          quake += 30 + PIECES[v.kind].value * 5 + (v.hp <= Math.ceil(u.atk / 2) ? 40 : 0);
          if (v.kind === 'king') quake += 600;
        }
        if (!quake) continue;
        const score = quake + 55 + rand();
        if (score > bestScore) {
          bestScore = score;
          best = { type: 'stomp', unitId: u.id, to: o.to };
        }
        continue;
      }
      const target = o.targetKind === 'enemy' ? world.occupied(o.to.x, o.to.y) : undefined;
      let score = rand();
      if (target) {
        const kill = st.mode === 'chess' || target.hp <= u.atk;
        score += 30 + PIECES[target.kind].value * 5 + (kill ? 40 : 0);
        if (target.kind === 'king') score += 600;
        if (threat.has(key(o.to.x, o.to.y)) && target.kind !== 'king') {
          // A lord that lands where the foe can answer trades itself for one pawn and loses the board.
          score -= u.kind === 'king' ? 220 : u.kind === 'queen' ? 60 : 8;
        }
        if (u.kind === 'king' && target.kind !== 'king' && lordZone.has(key(o.to.x, o.to.y))) score -= 60;
        // A lord answers a direct threat: a foe beside it, or one that can strike it. Without
        // this the timid court never fights and the king and queen take no attacks at all.
        const lord = u.kind === 'queen' || u.kind === 'king';
        const direct = lord && (Math.max(Math.abs(target.x - u.x), Math.abs(target.y - u.y)) <= 1 || world.queryMoves(target.id).some((m) => m.to.x === u.x && m.to.y === u.y));
        if (direct) score += 70;
      } else {
        const after = st.mode === 'kingdoms' ? Math.hypot(o.to.x - king.x, o.to.y - king.y) : Math.hypot(o.to.x - st.w / 2, o.to.y - 3.5);
        // A king walks away from the fight, not into it: the army wins the board, the king survives it.
        const pull = lone ? 18 : u.kind === 'king' ? (foeLone ? 6 : -7) : u.kind === 'queen' ? 3 : 10;
        if (u.kind === 'king' && lordZone.has(key(o.to.x, o.to.y))) score -= 60;
        score += (before - after) * pull;
        if (threat.has(key(o.to.x, o.to.y))) score -= u.kind === 'king' ? 220 : 14;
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
      // A stacked march spends two or three actions on one piece; it must earn that back.
      score -= ((o.steps ?? 1) - 1) * 5;
      // The timid rule keeps a lord from wandering into reach; it never stops a blow.
      if (!target) score -= timid(u, o.to.x, o.to.y);
      if (score > bestScore) {
        bestScore = score;
        best = { type: 'move', unitId: u.id, to: o.to };
      }
    }
  }
  if (best && st.turnNo < 4) console.log('[KC:AI]', side, 'picks', best.unitId, '->', best.to.x, best.to.y, 'score', bestScore.toFixed(1));
  return best;
}
