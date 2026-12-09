/**
 * Headless sim checks. Run: npm run simcheck
 * These are the fast guardrails; browser feel is checked with npm run playtest.
 */
import { chooseAction } from '../src/sim/ai';
import { PIECES } from '../src/sim/pieces';
import { STAGES } from '../src/sim/stages';
import { World } from '../src/sim/world';

let failed = 0;
const check = (name: string, ok: boolean, extra = ''): void => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
};

// 1. Every stage spawns on legal ground.
for (const [i, def] of STAGES.entries()) {
  const w = new World(i);
  const bad = def.units.filter((u) => !w.isWalkable(u.x, u.y) || w.state.units.filter((o) => o.x === u.x && o.y === u.y).length !== 1);
  check(`stage ${i + 1} spawns are legal`, bad.length === 0, bad.length ? JSON.stringify(bad) : '');
  check(`stage ${i + 1} has both kings`, !!w.king('white') && !!w.king('black'));
}

// 2. Path-checked moves: knight walks its L, pawn does not teleport.
{
  const w = new World(1);
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  const opts = w.queryMoves(knight.id);
  check('knight has L moves', opts.length > 0);
  check('knight paths are 2 steps', opts.every((o) => o.path.length === 2), `${opts.length} options`);
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  const pawnOpts = w.queryMoves(pawn.id);
  check('field pawn walks every direction', pawnOpts.length >= 3 && pawnOpts.every((o) => o.path.length === 1), `${pawnOpts.length} options`);
}

// 3. A few honest chess moves, then the board grows and the court retreats north.
{
  const w = new World(0);
  // Any quiet white move: from the opening position the bishops and rooks are boxed in.
  const moveOnce = () => {
    w.state.turn = 'white';
    w.state.actions = 1;
    for (const u of w.state.units.filter((v) => v.alive && v.side === 'white')) {
      const opt = w.queryMoves(u.id).find((o) => o.targetKind === 'empty');
      if (opt) return w.applyAction({ type: 'move', unitId: u.id, to: opt.to });
    }
    return null;
  };
  check('chess starts quiet', w.state.mode === 'chess' && w.state.h === 8);
  for (let i = 0; i < 3; i++) moveOnce();
  check('three moves keep it chess', w.state.mode === 'chess' && w.state.h === 8);
  const shot = moveOnce();
  check('fourth move cracks the board', !!shot && w.state.mode === 'kingdoms' && w.state.h === 14);
  check('black court pulled back north', w.state.units.filter((u) => u.side === 'black').every((u) => u.y <= 3));
  check('white army keeps the south', w.state.units.filter((u) => u.side === 'white').every((u) => u.y >= 9));
}

// 3b. Threats: an enemy in reach reports the square it can hit.
{
  const w = new World(1);
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = pawn.x - 1;
  foe.y = pawn.y - 1;
  check('threat scan finds the square a black pawn guards', w.threatsAt(pawn.x, pawn.y, 'white').includes(foe.id));
  check('empty corner reports no threats', w.threatsAt(9, 8, 'white').length === 0);
}

// 4. Slide-back and hazard halt.
{
  const w = new World(1);
  w.state.actions = 9;
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = knight.x - 1;
  foe.y = knight.y - 2;
  foe.hp = 99;
  foe.maxHp = 99;
  const opt = w.queryMoves(knight.id).find((o) => o.targetKind === 'enemy');
  if (opt) {
    const before = { x: knight.x, y: knight.y };
    const res = w.applyAction({ type: 'move', unitId: knight.id, to: opt.to });
    const bumped = w.state.units.find((u) => u.id === knight.id)!;
    check('non-lethal attack bumps the attacker back', res.events.some((e) => e.t === 'bump') && !(bumped.x === opt.to.x && bumped.y === opt.to.y), `${before.x},${before.y} -> ${bumped.x},${bumped.y}`);
  } else {
    check('non-lethal attack bumps the attacker back', false, 'no enemy target found');
  }
}
{
  const w = new World(2);
  w.state.actions = 9;
  const spikes = [...w.state.tiles.values()].find((t) => t.hazard === 'spikes')!;
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  rook.x = spikes.x;
  rook.y = spikes.y + 1;
  const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: spikes.x, y: spikes.y } });
  const after = w.state.units.find((u) => u.id === rook.id)!;
  check('hazard halts the mover on the spike tile', res.events.some((e) => e.t === 'hazard') && after.y === spikes.y, `${after.x},${after.y} spikes ${spikes.x},${spikes.y}`);
}

// 4b. A hazard can kill, and the body stops on the spike tile.
{
  const w = new World(2);
  w.state.actions = 9;
  const spikes = [...w.state.tiles.values()].find((t) => t.hazard === 'spikes')!;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = spikes.x;
  pawn.y = spikes.y + 1;
  pawn.hp = 1;
  pawn.fresh = false;
  const res = w.applyAction({ type: 'move', unitId: pawn.id, to: { x: spikes.x, y: spikes.y } });
  const after = w.state.units.find((u) => u.id === pawn.id)!;
  check('spike death resolves', res.events.some((e) => e.t === 'death') && !after.alive && after.y === spikes.y, `hp ${after.hp} at ${after.x},${after.y}`);
}

// 5. Every stage resolves under AI vs AI.
for (const [i] of STAGES.entries()) {
  const w = new World(i, [], 7);
  let guard = 0;
  while (w.state.status === 'playing' && guard++ < 900) {
    const intent = chooseAction(w);
    if (!intent) w.endTurn();
    else if (!w.applyAction(intent).ok) break;
  }
  check(`stage ${i + 1} terminates`, w.state.status !== 'playing', `${w.state.status} in ${w.state.turnNo} turns, guard ${guard}`);
}

// 6. State is JSON-safe.
{
  const w = new World(2, ['banner', 'boots']);
  const plain = JSON.parse(JSON.stringify({ ...w.state, tiles: [...w.state.tiles.values()] })) as { units: unknown[] };
  check('state serializes', plain.units.length === w.state.units.length);
  check('boots add an action', w.actionsFor('white') === STAGES[2].actions + 1);
}

// 7. Fog only shows what the white army can see.
{
  const w = new World(0);
  for (let i = 0; i < 4; i++) {
    w.state.turn = 'white';
    w.state.actions = 1;
    const b = w.state.units.find((u) => u.kind === 'bishop' && u.side === 'white')!;
    const opt = w.queryMoves(b.id).find((o) => o.targetKind === 'empty');
    if (opt) w.applyAction({ type: 'move', unitId: b.id, to: opt.to });
  }
  const seen = w.visible();
  const king = w.state.units.find((u) => u.side === 'black' && u.kind === 'king')!;
  check('fog hides the far court', !seen.has(`${king.x},${king.y}`));
  check('fog shows the army', seen.has(`${w.king('white')!.x},${w.king('white')!.y}`));
}

// 7b. King HP is the only win condition.
{
  const w = new World(1);
  const king = w.king('black')!;
  check('king hp matches the stat table', king.hp === PIECES.king.hp, `${king.hp}`);
}

console.log(failed === 0 ? '\nSIM OK' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
