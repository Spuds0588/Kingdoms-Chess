/**
 * Headless sim checks. Run: npm run simcheck
 * These are the fast guardrails; browser feel is checked with npm run playtest.
 */
import { chooseAction } from '../src/sim/ai';
import { PIECES } from '../src/sim/pieces';
import { DEMO_STAGES, STAGES } from '../src/sim/stages';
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

// 1b. A stage you cannot walk across is not a stage: your king must have a road to theirs.
for (const [i] of STAGES.entries()) {
  const w = new World(i);
  const a = w.king('white');
  const b = w.king('black');
  const seen = new Set<string>();
  const open: { x: number; y: number }[] = a ? [{ x: a.x, y: a.y }] : [];
  while (open.length) {
    const c = open.pop()!;
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) continue;
    seen.add(k);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (w.isWalkable(nx, ny) && !seen.has(`${nx},${ny}`)) open.push({ x: nx, y: ny });
    }
  }
  check(`stage ${i + 1} has a road to the enemy king`, !!b && seen.has(`${b.x},${b.y}`));
}

// 2. Path-checked moves: knight walks its L, pawn does not teleport.
{
  const w = new World(1);
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  // The opening knight is boxed in by its own pawns, so test it on open ground.
  knight.x = 4;
  knight.y = 4;
  const single = w.queryMoves(knight.id).filter((o) => !o.steps);
  check('knight has L moves', single.length > 0);
  check('knight roads are all full Ls', single.every((o) => o.path.length === 3), `${single.length} options`);
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  const pawnOpts = w.queryMoves(pawn.id);
  check('field pawn walks every direction', pawnOpts.length >= 3 && pawnOpts.every((o) => o.path.length <= 2), `${pawnOpts.length} options`);
}

// 2b. The knight walks a true L and takes the road that holds an enemy.
{
  const w = new World(1);
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  knight.x = 4;
  knight.y = 4;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = 4;
  foe.y = 3;
  foe.hp = 99;
  const opts = w.queryMoves(knight.id).filter((o) => !o.steps);
  const oneStep = opts.every((o) => o.path.every((c, i) => i === 0 || Math.abs(c.x - o.path[i - 1].x) + Math.abs(c.y - o.path[i - 1].y) === 1));
  check('knight walks an orthogonal L road', oneStep, `${opts.length} options`);
  const road = opts.find((o) => o.to.x === 6 && o.to.y === 3);
  check('knight picks the L that tramples', !!road && (road.hits ?? []).includes(foe.id), road ? `hits ${(road.hits ?? []).join(',')} via ${road.path.map((p) => `${p.x},${p.y}`).join(' ')}` : 'no L');
}

// 2b2. The knight jumps a friendly piece on its road, and never lands on one.
{
  const w = new World(1);
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  knight.x = 4;
  knight.y = 4;
  const friends = w.state.units.filter((u) => u.side === 'white' && u.id !== knight.id);
  const road = friends[0];
  road.x = 5;
  road.y = 4;
  const landing = friends[1];
  landing.x = 6;
  landing.y = 5;
  const opts = w.queryMoves(knight.id);
  check('a knight jumps a friendly piece on its road', opts.some((o) => o.to.x === 6 && o.to.y === 3), `${opts.length} options`);
  check('a knight never lands on a friendly piece', !opts.some((o) => o.to.x === 6 && o.to.y === 5));
}

// 2c. Every piece can strike an enemy in the eight squares beside it, without moving.
{
  const w = new World(1);
  w.state.actions = 9;
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  knight.x = 4;
  knight.y = 4;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = knight.x - 1;
  foe.y = knight.y - 1;
  foe.hp = 99;
  foe.maxHp = 99;
  const strike = w.queryMoves(knight.id).find((o) => o.attackOnly && o.to.x === foe.x && o.to.y === foe.y);
  check('every piece can strike beside it', !!strike && strike.path.length === 0);
  if (strike) {
    const before = { x: knight.x, y: knight.y };
    const hp = foe.hp;
    const res = w.applyAction({ type: 'move', unitId: knight.id, to: strike.to });
    const me = w.state.units.find((u) => u.id === knight.id)!;
    const target = w.state.units.find((u) => u.id === foe.id)!;
    check('a strike does not move the attacker', res.ok && me.x === before.x && me.y === before.y, `${before.x},${before.y} -> ${me.x},${me.y}`);
    check('a strike takes hp', target.hp < hp, `${hp} -> ${target.hp}`);
  }
}

// 2d. Line pieces have a field reach, and a heavy hit knocks the survivor back.
{
  const w = new World(1);
  w.state.actions = 9;
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  const bishop = w.state.units.find((u) => u.kind === 'bishop' && u.side === 'white')!;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  rook.x = 4;
  rook.y = 4;
  bishop.x = 5;
  bishop.y = 4;
  // Hit downward: the black court sits in the top rows, so the road south is clear.
  foe.x = 4;
  foe.y = 5;
  foe.hp = 99;
  foe.maxHp = 99;
  check('field rook reaches 6 tiles', w.queryMoves(rook.id).every((o) => o.path.length <= 6), `max ${Math.max(0, ...w.queryMoves(rook.id).map((o) => o.path.length))}`);
  check('field bishop reaches 5 tiles', w.queryMoves(bishop.id).every((o) => o.path.length <= 5), `max ${Math.max(0, ...w.queryMoves(bishop.id).map((o) => o.path.length))}`);
  const strike = w.queryMoves(rook.id).find((o) => o.attackOnly && o.to.x === 4 && o.to.y === 5);
  if (strike) w.applyAction({ type: 'move', unitId: rook.id, to: strike.to });
  const target = w.state.units.find((u) => u.id === foe.id)!;
  check('a rook knocks the survivor two tiles back', !!strike && target.x === 4 && target.y === 7, `${target.x},${target.y}`);
  const me = w.state.units.find((u) => u.id === rook.id)!;
  check('the attacker stays put on a strike', me.x === 4 && me.y === 4, `${me.x},${me.y}`);
}

// 2e. A sweep shoves the survivor across the road, so a charge never hands it back along its line.
{
  const w = new World(1);
  w.state.actions = 9;
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'black')!;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  const kings = [w.king('white')!, w.king('black')!];
  const keep = new Set([rook.id, pawn.id, ...kings.map((u) => u.id)]);
  for (const u of w.state.units) {
    if (keep.has(u.id)) continue;
    u.alive = false;
    u.hp = 0;
  }
  kings[0].x = 0;
  kings[0].y = 0;
  kings[1].x = 0;
  kings[1].y = 1;
  // A clear cross: the charge runs left to right, so the shove has room up and down.
  let spot: { x: number; y: number } | null = null;
  const free = (x: number, y: number): boolean => w.isClear(x, y) && !w.tile(x, y)?.hazard && !w.occupied(x, y);
  for (let y = 2; y < w.state.h - 2 && !spot; y++) {
    for (let x = 3; x < w.state.w - 3 && !spot; x++) {
      const row = [-3, -2, -1, 0, 1, 2].every((dx) => free(x + dx, y));
      const col = [-2, -1, 1, 2].every((dy) => free(x, y + dy));
      if (row && col) spot = { x, y };
    }
  }
  check('a clear cross exists for the sweep test', !!spot);
  if (spot) {
    pawn.x = spot.x;
    pawn.y = spot.y;
    pawn.hp = pawn.maxHp = 99;
    rook.x = spot.x - 3;
    rook.y = spot.y;
    rook.hp = rook.maxHp = 99;
    w.state.turn = 'black';
    w.state.actions = 2;
    const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: spot.x + 2, y: spot.y } });
    check('a sweep shoves the survivor across the road', res.ok && Math.abs(pawn.y - spot.y) >= 1, `from ${spot.x},${spot.y} to ${pawn.x},${pawn.y}`);
    check('a sweep never shoves the survivor down its own road', pawn.x === spot.x, `x ${pawn.x} of ${spot.x}`);
  }
}

// 2e2. The push of a charge is known before the move, so the UI can draw its road.
{
  const w = new World(1);
  w.state.actions = 9;
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  const kings = [w.king('white')!, w.king('black')!];
  const keep = new Set([rook.id, pawn.id, ...kings.map((u) => u.id)]);
  for (const u of w.state.units) {
    if (keep.has(u.id)) continue;
    u.alive = false;
    u.hp = 0;
  }
  kings[0].x = 0;
  kings[0].y = 0;
  kings[1].x = 0;
  kings[1].y = 1;
  let spot: { x: number; y: number } | null = null;
  const free = (x: number, y: number): boolean => w.isClear(x, y) && !w.tile(x, y)?.hazard && !w.occupied(x, y);
  for (let y = 3; y < w.state.h - 2 && !spot; y++) {
    for (let x = 2; x < w.state.w - 2 && !spot; x++) {
      // The rook stands below, the pawn on the target square, and the road up is clear.
      if (free(x, y) && free(x, y - 1) && free(x, y - 2) && free(x, y + 1)) spot = { x, y };
    }
  }
  check('a clear column exists for the push preview', !!spot);
  if (spot) {
    pawn.x = spot.x;
    pawn.y = spot.y;
    pawn.hp = pawn.maxHp = 99;
    rook.x = spot.x;
    rook.y = spot.y + 1;
    const push = w.projectPush(rook.id, { x: spot.x, y: spot.y });
    check('a charge shows the road its push will take', push.length === 2 && push[0].y === spot.y - 1 && push[1].y === spot.y - 2, push.map((p) => `${p.x},${p.y}`).join(' '));
    check('a killing blow shows no push', w.projectPush(rook.id, { x: spot.x, y: spot.y }, true).length === 0);
  }
}

// 2h. A pawn that acts strikes every enemy in the eight squares around it.
{
  const w = new World(1);
  w.state.actions = 9;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = 4;
  pawn.y = 8;
  const foes = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'black');
  foes[0].x = 4;
  foes[0].y = 8;
  foes[0].hp = 3;
  foes[0].maxHp = 3;
  foes[1].x = 3;
  foes[1].y = 7;
  foes[1].hp = 3;
  foes[1].maxHp = 3;
  const hpA = foes[0].hp;
  const hpB = foes[1].hp;
  const step = w.queryMoves(pawn.id).find((o) => o.targetKind === 'empty' && o.to.x === 3 && o.to.y === 8);
  const res = step ? w.applyAction({ type: 'move', unitId: pawn.id, to: step.to }) : null;
  check('a pawn strikes every enemy beside it', !!res?.ok && foes[0].hp < hpA && foes[1].hp < hpB, `${foes[0].hp}/${foes[1].hp}`);
}

// 2i. One action is one move for every piece. A strong piece is strong by its reach and by the
// enemies it hits on the road, never by extra actions of its own.
{
  const w = new World(1);
  w.state.actions = 9;
  const q = w.state.units.find((u) => u.kind === 'queen' && u.side === 'white')!;
  q.x = 4;
  q.y = 12;
  const far = w.queryMoves(q.id).reduce((m, o) => Math.max(m, o.path.length), 0);
  check('a queen reaches most of the line in one action', far >= 6, `${far} tiles`);
  const opt = w.queryMoves(q.id).find((o) => o.targetKind === 'empty')!;
  const res = w.applyAction({ type: 'move', unitId: q.id, to: opt.to });
  check('a queen move spends one action', res.ok && w.state.actions === 8, `${w.state.actions} left`);
  check('the queen counts against the turn, not a budget of her own', w.actionsLeft(q.id) === 8, `${w.actionsLeft(q.id)}`);
  const k = w.state.units.find((u) => u.kind === 'king' && u.side === 'white')!;
  k.x = 6;
  k.y = 12;
  const march = w.queryMoves(k.id).find((o) => o.targetKind === 'empty' && o.path.length === 2);
  const kres = march ? w.applyAction({ type: 'move', unitId: k.id, to: march.to }) : null;
  check('a king walks two tiles for one action', !!kres?.ok && w.state.actions === 7, `${w.state.actions} left`);
  check('a king cannot walk past two tiles in a turn', !w.queryMoves(k.id).some((o) => o.path.length > 0 && o.targetKind === 'empty'), 'the king walked again');
  check('a king cannot reach past two steps', !w.queryMoves(k.id).some((o) => Math.max(Math.abs(o.to.x - k.x), Math.abs(o.to.y - k.y)) > 2));
}

// 2j. The chess board keeps one action a turn, even for the queen.
{
  const w = new World(0);
  const q = w.state.units.find((u) => u.kind === 'queen' && u.side === 'white')!;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white' && u.x === q.x)!;
  pawn.y = 4;
  const opt = w.queryMoves(q.id).find((o) => o.targetKind === 'empty');
  const res = opt ? w.applyAction({ type: 'move', unitId: q.id, to: opt.to }) : null;
  check('a chess queen spends the turn', !!res?.ok && w.state.turn === 'black', `${w.state.turn} actions ${w.state.actions}`);
}

// 2k. Guard: a braced piece strikes the first enemy that steps into its eight squares.
{
  const w = new World(2);
  w.state.actions = 9;
  const g = w.state.units.find((u) => u.kind === 'bishop' && u.side === 'white')!;
  g.x = 5;
  g.y = 12;
  check('a field piece can guard', w.canGuard(g.id));
  check('the first field can guard too', new World(1).canGuard(1));
  const set = w.applyAction({ type: 'guard', unitId: g.id, to: { x: 5, y: 12 } });
  check('a piece can be set on guard', set.ok && !!w.unit(g.id)!.guard);
  check('the chess board refuses guard', !new World(0).applyAction({ type: 'guard', unitId: 1, to: { x: 1, y: 7 } }).ok);

  const foes = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'black');
  foes[0].x = 5;
  foes[0].y = 14;
  foes[0].hp = 3;
  foes[0].maxHp = 3;
  w.state.turn = 'black';
  w.state.actions = 2;
  const res = w.applyAction({ type: 'move', unitId: foes[0].id, to: { x: 5, y: 13 } });
  check('a guard strikes the first enemy that steps in', res.ok && w.unit(foes[0].id)!.hp === 1, `hp ${w.unit(foes[0].id)!.hp}`);

  foes[1].x = 4;
  foes[1].y = 14;
  foes[1].hp = 3;
  foes[1].maxHp = 3;
  const res2 = w.applyAction({ type: 'move', unitId: foes[1].id, to: { x: 4, y: 13 } });
  check('a guard strikes once a turn', res2.ok && w.unit(foes[1].id)!.hp === 3, `hp ${w.unit(foes[1].id)!.hp}`);
}

// 2l. An enemy already beside the guard is not a step in, and moving drops the stance.
{
  const w = new World(2);
  w.state.actions = 9;
  const g = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  g.x = 5;
  g.y = 12;
  w.applyAction({ type: 'guard', unitId: g.id, to: { x: 5, y: 12 } });
  // A king walks one square and has no splash, so it can move beside a guard without hitting it.
  const foe = w.state.units.find((u) => u.kind === 'king' && u.side === 'black')!;
  foe.x = 5;
  foe.y = 13;
  const hp = foe.hp;
  w.state.turn = 'black';
  w.state.actions = 2;
  w.applyAction({ type: 'move', unitId: foe.id, to: { x: 4, y: 13 } });
  check('a guard does not strike an enemy that moves beside it', w.unit(foe.id)!.hp === hp, `hp ${w.unit(foe.id)!.hp} of ${hp}`);

  w.state.turn = 'white';
  w.state.actions = 9;
  const step = w.queryMoves(g.id).find((o) => o.targetKind === 'empty');
  w.applyAction({ type: 'move', unitId: g.id, to: step!.to });
  check('a move drops the guard', !w.unit(g.id)!.guard);
}

// 2m. A braced enemy holds its square: nothing rides through it, and nothing jumps over it.
{
  const w = new World(2);
  w.state.actions = 9;
  const g = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  g.x = 5;
  g.y = 11;
  w.applyAction({ type: 'guard', unitId: g.id, to: { x: 5, y: 11 } });
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'black')!;
  rook.x = 5;
  rook.y = 9;
  w.state.turn = 'black';
  w.state.actions = 2;
  const opts = w.queryMoves(rook.id);
  const stopped = !opts.some((o) => o.to.x === 5 && o.to.y === 13);
  const target = opts.some((o) => o.to.x === 5 && o.to.y === 11);
  w.unit(g.id)!.guard = false;
  const through = w.queryMoves(rook.id).some((o) => o.to.x === 5 && o.to.y === 13);
  check('a guard stops a charge: the square behind it is out of reach', stopped && through);
  check('a guard is still a target', target);

}

// 2m2. A guard answers a blow struck beside it, and every guard in reach answers that same blow.
{
  const w = new World(2);
  w.state.actions = 9;
  const pawns = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'white');
  const guards = [pawns[0], pawns[1]];
  const victim = pawns[2];
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'black')!;
  const kings = [w.king('white')!, w.king('black')!];
  // A clean board: two guards, the piece they cover, the attacker and both kings.
  const keep = new Set([...guards, victim, rook, ...kings].map((u) => u.id));
  for (const u of w.state.units) {
    if (keep.has(u.id)) continue;
    u.alive = false;
    u.hp = 0;
  }
  kings[0].x = 1;
  kings[0].y = 1;
  kings[1].x = 1;
  kings[1].y = 2;
  guards[0].x = 5;
  guards[0].y = 11;
  guards[1].x = 7;
  guards[1].y = 11;
  for (const g of guards) w.applyAction({ type: 'guard', unitId: g.id, to: { x: g.x, y: g.y } });
  victim.x = 6;
  victim.y = 12;
  victim.hp = victim.maxHp = 30;
  rook.x = 6;
  rook.y = 11;
  rook.hp = rook.maxHp = 60;
  w.state.turn = 'black';
  w.state.actions = 2;
  const before = rook.hp;
  const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: 6, y: 12 } });
  const answers = guards.reduce((n, g) => n + g.atk, 0);
  check(
    'a guard answers a blow struck beside it',
    res.ok && w.unit(rook.id)!.hp === before - answers,
    `hp ${w.unit(rook.id)!.hp} of ${before}, two guards answer ${answers}`,
  );
  check('the covered piece still takes the blow', w.unit(victim.id)!.hp === 30 - rook.atk, `hp ${w.unit(victim.id)!.hp}`);
}

// 2n. A returned pawn announces itself, so the player sees where it came from.
{
  const w = new World(2);
  const dead = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  dead.alive = false;
  dead.hp = 0;
  // The pawn returns beside the King, so the King needs one free square next to it.
  const king = w.king('white')!;
  outer: for (let y = 1; y < w.state.h - 1; y++) {
    for (let x = 1; x < w.state.w - 1; x++) {
      if (!w.isWalkable(x, y) || w.occupied(x, y)) continue;
      if (w.isWalkable(x + 1, y) && !w.occupied(x + 1, y)) {
        king.x = x;
        king.y = y;
        break outer;
      }
    }
  }
  w.state.turnNo = 3;
  const ev = w.endTurn();
  check('a returned pawn emits a spawn event', ev.some((e) => e.t === 'spawn'));
}

// 2o. SHIELD BASH: a guard's blow knocks the attacker back one square.
{
  const w = new World(2);
  w.state.relics.push('bash');
  w.state.actions = 9;
  const g = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  g.x = 5;
  g.y = 12;
  w.applyAction({ type: 'guard', unitId: g.id, to: { x: 5, y: 12 } });
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = 5;
  foe.y = 14;
  foe.hp = 6;
  foe.maxHp = 6;
  w.state.turn = 'black';
  w.state.actions = 2;
  const res = w.applyAction({ type: 'move', unitId: foe.id, to: { x: 5, y: 13 } });
  check('a guard knocks its attacker back', res.ok && foe.x === 5 && foe.y === 14, `pawn at ${foe.x},${foe.y}`);
}

// 2e. Every stage starts with the full chess complement: a pawn line and a back rank.
for (const [i] of STAGES.entries()) {
  const w = new World(i);
  const pawns = w.state.units.filter((u) => u.side === 'white' && u.kind === 'pawn');
  const back = w.state.units.filter((u) => u.side === 'white' && u.kind !== 'pawn');
  const line = new Set(pawns.map((p) => p.y)).size === 1 && new Set(pawns.map((p) => p.x)).size === pawns.length;
  check(`stage ${i + 1} starts with a pawn line and a back rank`, pawns.length === 8 && back.length === 8 && line, `${pawns.length} pawns, ${back.length} back`);
}

// 2f. Fog is taught in stage 2, not on the first field.
check('stage 1 has no fog', !STAGES[0].fog);
check('fog arrives in stage 2', !!STAGES[1].fog);

// 2g. Every fog stage spawns with the black King hidden and most of the map under cloud.
for (const [i, def] of STAGES.entries()) {
  if (!def.fog) continue;
  const w = new World(i);
  const seen = w.visible();
  const king = w.king('black')!;
  const total = w.state.w * w.state.h;
  check(`stage ${i + 1} spawn hides the black king`, !seen.has(`${king.x},${king.y}`), `king at ${king.x},${king.y}`);
  check(`stage ${i + 1} spawn is mostly fog`, seen.size <= total * 0.45, `${seen.size}/${total} tiles seen`);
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
  const court = w.state.units.filter((u) => u.alive && u.side === 'black');
  check('black court pulled back north', court.every((u) => u.y <= 3));
  // The rest of the black army is on the old board, and the old board is gone.
  check('only the listed court survives the crack', court.length <= (w.def.reveal?.blacks.length ?? 0), `${court.length} stand`);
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
  knight.x = 4;
  knight.y = 4;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = knight.x - 1;
  foe.y = knight.y - 2;
  foe.hp = 99;
  foe.maxHp = 99;
  const opt = w.queryMoves(knight.id).find((o) => o.targetKind === 'enemy' && o.path.length > 0);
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
  // 1400 actions: a one-tile corridor can turn a lone king against a court of pawns into a long
  // grind. With one action a move and the AI deciding fast, every stage ends inside 600 actions on
  // seed 7 (the slowest is stage 7 at 528), so the bound stays well clear of a real stall.
  while (w.state.status === 'playing' && guard++ < 1400) {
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

// 7. Fog only shows what the white army can see: six tiles from every piece.
{
  const w = new World(1);
  const seen = w.visible();
  const king = w.state.units.find((u) => u.side === 'black' && u.kind === 'king')!;
  check('fog hides the far court', !seen.has(`${king.x},${king.y}`), `${king.x},${king.y}`);
  check('fog shows the army', seen.has(`${w.king('white')!.x},${w.king('white')!.y}`));
  const pawn = w.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  check('sight reaches six tiles', seen.has(`${pawn.x},${pawn.y - 6}`), `${pawn.x},${pawn.y - 6}`);
  check('sight stops past six tiles', !seen.has(`${pawn.x},${pawn.y - 7}`), `${pawn.x},${pawn.y - 7}`);
}

// 7b. King HP is the only win condition.
{
  const w = new World(0);
  const king = w.king('black')!;
  check('king hp matches the stat table', king.hp === PIECES.king.hp, `${king.hp}`);
}

// 8. Rocks are rough ground: a piece may climb one, and the step breaks it.
{
  const w = new World(1);
  const rock = [...w.state.tiles.values()].find((t) => t.prop === 'rock' && !w.occupied(t.x, t.y) && w.isClear(t.x, t.y - 1) && w.isClear(t.x, t.y + 1));
  check('a rock is walkable ground', !!rock && w.isWalkable(rock.x, rock.y));
  if (rock) {
    check('a rock is not ground to walk through', !w.isClear(rock.x, rock.y));
    const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
    rook.x = rock.x;
    rook.y = rock.y + 1;
    const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: rock.x, y: rock.y } });
    const me = w.unit(rook.id)!;
    check('the step onto a rock is allowed', res.ok && me.y === rock.y, `${me.x},${me.y} rock ${rock.x},${rock.y}`);
    check('the rock breaks under the step', w.tile(rock.x, rock.y)!.prop === null);
    w.state.turn = 'white';
    w.state.actions = 2;
    w.state.lordUsed = {};
    const on = w.applyAction({ type: 'move', unitId: rook.id, to: { x: rock.x, y: rock.y - 1 } });
    check('the next step carries on', on.ok && w.unit(rook.id)!.y === rock.y - 1, `y ${w.unit(rook.id)!.y}`);
  }
}

// 8b. A queen does not ride through an enemy to hit the ones behind it.
{
  const w = new World(1);
  w.state.actions = 9;
  const q = w.state.units.find((u) => u.kind === 'queen' && u.side === 'white')!;
  q.x = 4;
  q.y = 10;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = 4;
  foe.y = 7;
  foe.hp = 99;
  foe.maxHp = 99;
  const opts = w.queryMoves(q.id);
  check('a queen cannot pass an enemy', !opts.some((o) => o.targetKind === 'empty' && o.to.x === 4 && o.to.y < foe.y));
  check('a queen strikes the first enemy in the line', opts.some((o) => o.targetKind === 'enemy' && o.to.y === foe.y));
}

// 8c. Every piece moves on the turn's actions: three actions are three moves, whoever makes them.
{
  const w = new World(1, ['boots']);
  check('boots add one action a turn', w.actionsFor('white') === STAGES[1].actions + 1, `${w.actionsFor('white')}`);
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  rook.x = 4;
  rook.y = 10;
  const budget = w.state.actions;
  let acted = 0;
  for (let i = 0; i < budget + 1; i++) {
    const opt = w.queryMoves(rook.id).find((o) => o.targetKind === 'empty' && !o.steps);
    if (opt && w.applyAction({ type: 'move', unitId: rook.id, to: opt.to }).ok) acted++;
  }
  check('a rook spends one action a move', acted === budget, `${acted} of ${budget} actions`);
  check('the turn runs out for the rook too', w.state.turn === 'black', `${w.state.turn}, ${w.state.actions} left`);
}

// 8d. On the field a move is one action however far the piece's own reach carries it, and the only
// piece that walks more than one step in an action is the king.
{
  const w = new World(1);
  w.state.actions = 4;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = 4;
  pawn.y = 14;
  const steps = w.queryMoves(pawn.id).filter((o) => o.targetKind === 'empty');
  check('a field pawn walks one step an action', steps.length > 0 && steps.every((o) => o.path.length === 1), `${steps.length} walks`);
  const before = w.state.actions;
  const res = w.applyAction({ type: 'move', unitId: pawn.id, to: steps[0].to });
  check('a pawn step is one action', res.ok && w.state.actions === before - 1, `${before} -> ${w.state.actions}`);
  const knight = w.state.units.find((u) => u.kind === 'knight' && u.side === 'white')!;
  knight.x = 4;
  knight.y = 14;
  const reach = w.queryMoves(knight.id);
  check('a knight jumps once in one action', reach.every((o) => (o.steps ?? 1) === 1), 'two jumps in one move');
}

// 8e. A braced piece answers the blow that kills it.
{
  const w = new World(2);
  w.state.actions = 9;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = 5;
  pawn.y = 12;
  pawn.hp = 2;
  pawn.maxHp = 2;
  w.applyAction({ type: 'guard', unitId: pawn.id, to: { x: 5, y: 12 } });
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'black')!;
  rook.x = 5;
  rook.y = 13;
  rook.hp = 5;
  rook.maxHp = 5;
  w.state.turn = 'black';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: 5, y: 12 } });
  const after = w.unit(rook.id)!;
  check('a killing blow on a braced piece still costs the attacker', res.ok && !w.unit(pawn.id)!.alive && after.hp === 4, `rook hp ${after.hp}, pawn alive ${w.unit(pawn.id)!.alive}`);
}

// 8g. A charge shoves every enemy it crosses, not only the one it lands on.
{
  const w = new World(1);
  w.state.actions = 9;
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'white')!;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  rook.x = 1;
  rook.y = 15;
  pawn.x = 2;
  pawn.y = 15;
  pawn.hp = 6;
  pawn.maxHp = 6;
  const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: 6, y: 15 } });
  // The shove goes across the charge, so the pawn leaves the rook's road to its side.
  check('a charge shoves the enemy it crosses off the road', res.ok && pawn.x === 2 && Math.abs(pawn.y - 15) === 2, `pawn at ${pawn.x},${pawn.y}`);
}

// 8h. A braced piece strikes a piece that sweeps past it, not only one that stops beside it.
{
  const w = new World(2);
  w.state.actions = 9;
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = 3;
  pawn.y = 15;
  pawn.hp = 6;
  pawn.maxHp = 6;
  w.applyAction({ type: 'guard', unitId: pawn.id, to: { x: 3, y: 15 } });
  const rook = w.state.units.find((u) => u.kind === 'rook' && u.side === 'black')!;
  rook.x = 1;
  rook.y = 15;
  rook.hp = 5;
  rook.maxHp = 5;
  w.state.turn = 'black';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: rook.id, to: { x: 6, y: 15 } });
  check('a guard stops a charge at its square', !res.ok && rook.x === 1, `rook at ${rook.x},${rook.y}`);
  const hit = w.applyAction({ type: 'move', unitId: rook.id, to: { x: 3, y: 15 } });
  check('the charge lands on the guard instead', hit.ok && w.unit(pawn.id)!.hp < 6, `pawn hp ${w.unit(pawn.id)!.hp}`);
}

// 8i. A lord answers a foe that stands beside it, even with its own line behind it.
{
  const w = new World(1);
  const q = w.state.units.find((u) => u.side === 'black' && u.kind === 'queen')!;
  const keep = w.state.units.find((u) => u.side === 'black' && u.kind === 'pawn')!;
  for (const u of w.state.units) if (u.side === 'black' && u.id !== q.id && u.id !== keep.id) u.alive = false;
  keep.x = 0;
  keep.y = 0;
  q.x = 5;
  q.y = 10;
  const pawn = w.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  pawn.x = 5;
  pawn.y = 11;
  pawn.hp = 2;
  pawn.maxHp = 2;
  w.state.turn = 'black';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const intent = chooseAction(w);
  check('a lord strikes the foe beside it', !!intent && intent.unitId === q.id && intent.to.x === 5 && intent.to.y === 11, JSON.stringify(intent));
}

// 8f. The black court holds back behind its own soldiers.
{
  const w = new World(1, [], 7);
  const q = w.state.units.find((u) => u.side === 'black' && u.kind === 'queen')!;
  const k = w.king('black')!;
  for (let turn = 0; turn < 6; turn++) {
    let guard = 0;
    while (w.state.turn === 'black' && guard++ < 8) {
      const intent = chooseAction(w);
      if (!intent || !w.applyAction(intent).ok) break;
    }
    if (w.state.turn === 'black' || w.state.turn === 'white') w.endTurn();
    while (w.state.turn === 'white' && guard++ < 12) w.endTurn();
  }
  const foot = w.state.units.filter((u) => u.alive && u.side === 'black' && u.kind !== 'queen' && u.kind !== 'king');
  const front = foot.length ? Math.max(...foot.map((u) => u.y)) : 0;
  check('the black queen stays with the line', q.y <= front + 3, `queen y ${q.y}, front ${front}`);
  check('the black king stays with the line', k.y <= front + 3, `king y ${k.y}, front ${front}`);
}

// 8g. The first field lets a pawn hit back the moment the board cracks.
{
  const w = new World(0);
  const step = (): boolean => {
    w.state.turn = 'white';
    w.state.actions = 1;
    for (const u of w.state.units.filter((v) => v.alive && v.side === 'white')) {
      const o = w.queryMoves(u.id).find((m) => m.targetKind === 'empty');
      if (o && w.applyAction({ type: 'move', unitId: u.id, to: o.to }).ok) return true;
    }
    return false;
  };
  for (let i = 0; i < 4; i++) step();
  check('the first field is open', w.state.mode === 'kingdoms', w.state.mode);
  check('the first field gives one action', w.actionsFor('white') === 1, `${w.actionsFor('white')}`);
  const pawn = w.state.units.find((u) => u.side === 'white' && u.kind === 'pawn' && u.alive)!;
  const foe = w.state.units.find((u) => u.side === 'black' && u.alive)!;
  pawn.x = 4;
  pawn.y = 8;
  foe.x = 3;
  foe.y = 7;
  foe.hp = 4;
  foe.maxHp = 4;
  w.state.turn = 'white';
  w.state.actions = 2;
  w.state.lordUsed = {};
  const before = foe.hp;
  // Walk to a square that touches the foe, so the splash has something to bite.
  const o = w.queryMoves(pawn.id).find(
    (m) => m.targetKind === 'empty' && !m.steps && Math.max(Math.abs(m.to.x - foe.x), Math.abs(m.to.y - foe.y)) === 1,
  );
  const res = o ? w.applyAction({ type: 'move', unitId: pawn.id, to: o.to }) : null;
  check('a pawn hits back on the first field', !!res?.ok && foe.hp < before, `${before} -> ${foe.hp}`);
}

// 9b. Relics stack: the same relic twice does its work twice.
{
  const banner = new World(1, ['banner', 'banner', 'banner']);
  const pawn = banner.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  check('three banners give three more health', pawn.maxHp === PIECES.pawn.hp + 3, `${pawn.maxHp}`);
  const boots = new World(1, ['boots', 'boots']);
  check('two pairs of boots give two more actions', boots.actionsFor('white') === STAGES[1].actions + 2, `${boots.actionsFor('white')}`);
  const levy = new World(1, ['levy', 'levy']);
  check('two levies bring two pawns', levy.state.units.filter((u) => u.side === 'white' && u.kind === 'pawn').length === 10);
  const thorns = new World(1, ['thorns', 'thorns']);
  check('two thorn crowns give the king four more attack', thorns.king('white')!.atk === PIECES.king.atk + 4, `${thorns.king('white')!.atk}`);
}

// 9c. The rogue court hacks the grid, and only the rogue court.
{
  const w = new World(11);
  const pawn = w.state.units.find((u) => u.side === 'black' && u.kind === 'pawn')!;
  const foe = w.state.units.find((u) => u.side === 'white' && u.kind === 'knight')!;
  pawn.x = 5;
  pawn.y = 16;
  foe.x = 5;
  foe.y = 18;
  check('a rogue pawn hacks two tiles away', w.queryMoves(pawn.id).some((o) => o.attackOnly && o.to.x === 5 && o.to.y === 18));
  const plain = new World(10);
  const theirs = plain.state.units.find((u) => u.side === 'black' && u.kind === 'pawn')!;
  const mine = plain.state.units.find((u) => u.side === 'white' && u.kind === 'knight')!;
  theirs.x = 5;
  theirs.y = 16;
  mine.x = 5;
  mine.y = 18;
  check('a player pawn never hacks', !plain.queryMoves(theirs.id).some((o) => o.attackOnly && o.to.y === 18));
  const white = new World(11);
  const myPawn = white.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  const theirPawn = white.state.units.find((u) => u.side === 'black' && u.kind === 'pawn')!;
  myPawn.x = 2;
  myPawn.y = 16;
  theirPawn.x = 2;
  theirPawn.y = 18;
  check('the player has no hack, even on the rogue board', !white.queryMoves(myPawn.id).some((o) => o.attackOnly && o.to.y === 18));
}

// 9. Recruit relics add the pieces they name, on free ground.
{
  const w = new World(1, ['walls', 'church', 'training', 'barracks']);
  const count = (k: string): number => w.state.units.filter((u) => u.side === 'white' && u.kind === k && u.alive).length;
  check('fortify walls adds a rook', count('rook') === 3, `${count('rook')} rooks`);
  check('build church adds a bishop', count('bishop') === 3, `${count('bishop')} bishops`);
  check('knight training adds a knight', count('knight') === 3, `${count('knight')} knights`);
  check('build barracks adds three pawns', count('pawn') === 11, `${count('pawn')} pawns`);
  const alive = w.state.units.filter((u) => u.alive);
  check('recruits do not stack', new Set(alive.map((u) => `${u.x},${u.y}`)).size === alive.length);
}

// 10. Two pieces never share a square: a stacked pair is split, and the pushed piece moves one step.
{
  const w = new World(1);
  const [a, b] = w.state.units.filter((u) => u.alive && u.side === 'white');
  b.x = a.x;
  b.y = a.y;
  w.endTurn([]);
  const there = w.state.units.filter((u) => u.alive && u.x === a.x && u.y === a.y).length;
  const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  check('a stacked pair is split', there === 1, `${there} on ${a.x},${a.y}`);
  check('the pushed piece takes the closest free cell', far === 1, `distance ${far}`);
}

// 11. A long AI run never leaves a stack: charges, shoves and guards all settle.
{
  const w = new World(2, ['bash'], 7);
  for (let i = 0; i < 80 && w.state.status === 'playing'; i++) {
    const intent = chooseAction(w);
    if (!intent) {
      w.endTurn();
      continue;
    }
    w.applyAction(intent);
  }
  const alive = w.state.units.filter((u) => u.alive);
  const stacks = alive.length - new Set(alive.map((u) => `${u.x},${u.y}`)).size;
  check('80 AI actions leave no two pieces on one square', stacks === 0, `${stacks} stacks`);
}

// 12. Reinforcements start on the second board, and they come in from the near edge.
{
  const w = new World(0);
  w.state.mode = 'kingdoms';
  const pawn = w.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  pawn.alive = false;
  let spawns = 0;
  for (let i = 1; i <= 12; i++) {
    w.state.turn = 'white';
    w.state.turnNo = 3 * i;
    spawns += w.endTurn().filter((e) => e.t === 'spawn').length;
  }
  check('the first board brings no reinforcements', spawns === 0, `${spawns} spawns`);
}
{
  const w = new World(1);
  const pawn = w.state.units.find((u) => u.side === 'white' && u.kind === 'pawn')!;
  pawn.alive = false;
  w.state.turn = 'white';
  w.state.turnNo = 3;
  const spawn = w.endTurn().find((e) => e.t === 'spawn');
  const at = spawn && 'at' in spawn ? spawn.at : null;
  check('a later board sends a pawn on from the back rows', !!at && at.y >= w.state.h - 3, at ? `${at.x},${at.y}` : 'no spawn');
}

// 13. Your king taken on the enemy's own turn ends the run, and the board stops.
{
  const w = new World(1);
  const king = w.state.units.find((u) => u.alive && u.side === 'white' && u.kind === 'king')!;
  const queen = w.state.units.find((u) => u.alive && u.side === 'black' && u.kind === 'queen')!;
  king.x = 4;
  king.y = 12;
  king.hp = 1;
  queen.x = 4;
  queen.y = 8;
  w.state.turn = 'black';
  w.state.actions = 2;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: queen.id, to: { x: 4, y: 12 } });
  check('the enemy taking your king is a loss', res.ok && w.state.status === 'lost', `${w.state.status}, ok ${res.ok}`);
  const after = w.applyAction({ type: 'move', unitId: queen.id, to: { x: 4, y: 11 } });
  check('a lost board takes no more actions', !after.ok, `ok ${after.ok}`);
}

// 14. No stage is a one-tile maze: a row is the stage width, every land square has two land
// neighbours, and no single square gates a pocket off.
for (const [i, def] of STAGES.entries()) {
  const w = new World(i);
  const short = def.rows.filter((r) => r.length !== def.w);
  check(`stage ${i + 1} rows are all ${def.w} wide`, short.length === 0, short.length ? JSON.stringify(short.slice(0, 2)) : '');
  const land = [...w.state.tiles.values()].filter((t) => w.isWalkable(t.x, t.y));
  const ledges = land.filter((t) => {
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => w.isWalkable(t.x + dx, t.y + dy)).length;
    return n < 2;
  });
  check(`stage ${i + 1} has no one-tile ledge`, ledges.length === 0, ledges.slice(0, 4).map((t) => `${t.x},${t.y}`).join(' '));
  const gates: string[] = [];
  for (const t of land) {
    const root = land.find((o) => o !== t)!;
    const seen = new Set<string>();
    const open = [{ x: root.x, y: root.y }];
    while (open.length) {
      const c = open.pop()!;
      const k = `${c.x},${c.y}`;
      if (seen.has(k) || (c.x === t.x && c.y === t.y)) continue;
      seen.add(k);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = c.x + dx;
        const ny = c.y + dy;
        if (w.isWalkable(nx, ny) && !seen.has(`${nx},${ny}`)) open.push({ x: nx, y: ny });
      }
    }
    if (seen.size < land.length - 1) gates.push(`${t.x},${t.y}`);
  }
  check(`stage ${i + 1} has no one-tile gate`, gates.length === 0, gates.slice(0, 4).join(' '));
}

// 9. The meteor shower runs on a clock of its own, not on the turn.
{
  const w = new World(1, [], 5, DEMO_STAGES.meteor);
  check('the sky starts empty', w.state.falling.length === 0);
  check('the first turn is white', w.state.turn === 'white' && w.state.turnNo === 1);
  w.update(4200);
  check('no rock falls in the first four seconds', w.state.falling.length === 0, `${w.state.falling.length} in the air`);
  w.update(1000);
  check('a meteor falls with no turn ended', w.state.falling.length === 1, `${w.state.falling.length} in the air`);
  const f = w.state.falling[0];
  check('a rock is in the air for a moment, not for a turn', f.total <= 1000, `${f.total} ms`);
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = f.x;
  pawn.y = f.y;
  pawn.hp = 9;
  w.update(f.left + 10);
  check('a meteor hits the square it falls on', pawn.hp === 6, `pawn ${pawn.hp}`);
  check('the fall never moves the turn', w.state.turn === 'white' && w.state.turnNo === 1);
  check('the next rock is a long way off', w.state.nextFall > 9000, `${Math.round(w.state.nextFall)} ms`);
}

{
  const w = new World(1, [], 5, DEMO_STAGES.meteor);
  w.update(5200);
  const f = w.state.falling.find((m) => m.x < w.state.w - 1) ?? w.state.falling[0];
  const pawns = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'white');
  const mate = { x: f.x + 1, y: f.y };
  pawns[0].x = f.x;
  pawns[0].y = f.y;
  pawns[0].hp = 9;
  pawns[1].x = mate.x;
  pawns[1].y = mate.y;
  pawns[1].hp = 9;
  // Clear the two squares the rock covers, so no other piece is shoved off them.
  for (const u of w.state.units) {
    if (u === pawns[0] || u === pawns[1] || !u.alive) continue;
    if ((u.x === f.x && u.y === f.y) || (u.x === mate.x && u.y === mate.y)) {
      u.x = u.id % 10;
      u.y = 0;
    }
  }
  w.update(f.left + 10);
  check('the rock also hits the square beside it', pawns[1].hp < 9, `pawn ${pawns[1].hp}`);
}

// 10. Rain: a push carries one square further, and a walk can slip.
{
  const w = new World(1, [], 5, DEMO_STAGES.rain);
  // A king shoves one square on dry ground, so a shower is two: the wet road takes it further.
  const king = w.king('white')!;
  king.x = 4;
  king.y = 5;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  foe.x = 4;
  foe.y = 4;
  foe.hp = 99;
  check('rain pushes a survivor one square further', w.projectPush(king.id, { x: 4, y: 4 }).length === 2);
}

{
  let slipped = false;
  for (let seed = 1; seed <= 60 && !slipped; seed++) {
    const w = new World(1, [], seed, DEMO_STAGES.rain);
    const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
    pawn.x = 4;
    pawn.y = 4;
    w.state.actions = 9;
    w.applyAction({ type: 'move', unitId: pawn.id, to: { x: 4, y: 3 } });
    if (pawn.y === 2) {
      slipped = true;
      check('a slip carries the piece one more square', true);
    }
  }
  check('rain slips a walk somewhere in sixty boards', slipped);
}

// 11. The fortress gate wins the run, scores every piece that reaches it, and is never a target.
{
  const gate = DEMO_STAGES.meteor.escape!;
  const run = new World(1, [], 5, DEMO_STAGES.meteor);
  for (let i = 0; i < 40; i++) run.update(700);
  check('the gate is never a meteor target', !run.state.falling.some((f) => f.x === gate.x && f.y === gate.y));
  const king = run.king('white')!;
  king.x = gate.x;
  king.y = gate.y + 1;
  const res = run.applyAction({ type: 'move', unitId: king.id, to: { x: gate.x, y: gate.y } });
  check('the gate wins the run', res.ok && run.state.status === 'won', run.state.status);

  // A foot soldier that reaches the door is inside the walls: it scores and leaves the field.
  const w = new World(1, [], 5, DEMO_STAGES.meteor);
  const pawn = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  pawn.x = gate.x;
  pawn.y = gate.y + 1;
  w.state.actions = 9;
  const before = w.state.score;
  const walk = w.applyAction({ type: 'move', unitId: pawn.id, to: { x: gate.x, y: gate.y } });
  check('a piece that reaches the gate scores', walk.ok && w.state.score > before, `${w.state.score}`);
  check('a piece inside the fortress is off the field', !pawn.alive && !!pawn.safe);

  // The door is a goal, not ground: a piece of the army that stands beside it steps in, whatever
  // road its own kind walks. A bishop cannot move one square sideways, so this move is the doorway.
  const b = new World(1, [], 5, DEMO_STAGES.meteor);
  const bishop = b.state.units.find((u) => u.kind === 'bishop' && u.side === 'white')!;
  bishop.x = gate.x + 1;
  bishop.y = gate.y;
  b.state.actions = 9;
  const banked = b.state.score;
  check('a piece beside the door is offered the way in', b.queryMoves(bishop.id).some((o) => o.to.x === gate.x && o.to.y === gate.y));
  const jump = b.applyAction({ type: 'move', unitId: bishop.id, to: { x: gate.x, y: gate.y } });
  check('a piece beside the door jumps into it', jump.ok && !bishop.alive && !!bishop.safe, `${b.state.score}`);
  check('the jump scores', b.state.score > banked, `${b.state.score}`);

  // The sky picks a new square for every volley, so standing still is not a shelter.
  const sky = new World(1, [], 5, DEMO_STAGES.meteor);
  const spots = new Set<string>();
  for (let i = 0; i < 200; i++) {
    sky.update(500);
    for (const f of sky.state.falling) spots.add(`${f.x},${f.y}`);
  }
  check('every volley picks its own ground', spots.size > 3, `${spots.size} squares`);
}

// 12. A boss: twice the actions, and a jump-and-stomp instead of a plain blow.
{
  const start = new World(1, [], 5, DEMO_STAGES.boss);
  check('a board with no black king is not won at the start', start.state.status === 'playing', start.state.status);

  const w = new World(1, [], 5, DEMO_STAGES.boss);
  const boss = w.state.units.find((u) => u.boss)!;
  check('a court boss stands on the board', !!boss);
  check('a boss acts twice a turn', !!boss && w.actionsLeft(boss.id) === 2);
  boss.x = 4;
  boss.y = 2;
  const pawns = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'white');
  pawns[0].x = 4;
  pawns[0].y = 4;
  pawns[1].x = 3;
  pawns[1].y = 4;
  pawns[2].x = 5;
  pawns[2].y = 4;
  for (const p of pawns) p.hp = 9;
  w.state.turn = 'black';
  w.state.actions = 9;
  w.state.lordUsed = {};
  check('a boss never offers a plain blow', !w.queryMoves(boss.id).some((o) => o.targetKind === 'enemy'));
  const landings = w.queryMoves(boss.id).filter((o) => o.stomp);
  check('a boss offers a jump and stomp', landings.length > 0, `${landings.length} landings`);
  const res = w.applyAction({ type: 'stomp', unitId: boss.id, to: { x: 4, y: 3 } });
  const me = w.state.units.find((u) => u.id === boss.id)!;
  check('the boss lands where it leaps', res.ok && me.x === 4 && me.y === 3, `${me.x},${me.y}`);
  check('the landing hurts every neighbour', pawns.slice(0, 3).every((p) => p.hp < 9), pawns.slice(0, 3).map((p) => p.hp).join(','));
}

// 12b. A giant piece holds its square: no blow shoves it.
{
  const w = new World(1, [], 5, DEMO_STAGES.boss);
  const boss = w.state.units.find((u) => u.boss)!;
  const queen = w.state.units.find((u) => u.kind === 'queen' && u.side === 'white')!;
  boss.x = 4;
  boss.y = 4;
  boss.hp = 99;
  // Clear the file between the queen and the boss: the pawns move to the very back.
  let i = 0;
  for (const p of w.state.units) {
    if (p.kind !== 'pawn' || p.side !== 'white') continue;
    p.x = i++;
    p.y = 7;
  }
  queen.x = 4;
  queen.y = 5;
  w.state.turn = 'white';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: queen.id, to: { x: 4, y: 4 } });
  check('a giant piece is not shoved', res.ok && boss.x === 4 && boss.y === 4, `${boss.x},${boss.y}`);
  check('a giant piece still takes the blow', boss.hp < 99, `${boss.hp}`);
}

// 12b2. Every board, campaign and demo alike: a piece starts on ground it can stand on, and water is
// never ground. This is the check that a new layout has to pass before anybody looks at it.
for (const [label, def] of [...STAGES.map((d, i) => [`stage ${i + 1}`, d] as const), ...Object.entries(DEMO_STAGES)]) {
  const w = new World(0, [], 7, def);
  const off = w.state.units.filter((u) => !w.isWalkable(u.x, u.y));
  check(`${label} starts every piece on walkable ground`, off.length === 0, off.slice(0, 3).map((u) => `${u.side} ${u.kind} ${u.x},${u.y}`).join(' '));
  const wet = [...w.state.tiles.values()].filter((t) => t.terrain === 'water' && w.isWalkable(t.x, t.y));
  check(`${label} marks no water walkable`, wet.length === 0, wet.slice(0, 3).map((t) => `${t.x},${t.y}`).join(' '));
  const outside = w.state.tiles.size !== def.w * def.h;
  check(`${label} is a full ${def.w}x${def.h} board`, !outside, `${w.state.tiles.size} tiles`);
  const seen = new Set<string>();
  const a = w.state.units.find((u) => u.side === 'white' && u.alive)!;
  const open = [{ x: a.x, y: a.y }];
  while (open.length) {
    const c = open.pop()!;
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) continue;
    seen.add(k);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (w.isWalkable(c.x + dx, c.y + dy) && !seen.has(`${c.x + dx},${c.y + dy}`)) open.push({ x: c.x + dx, y: c.y + dy });
    }
  }
  const cut = w.state.units.filter((u) => !seen.has(`${u.x},${u.y}`));
  check(`${label} is one board a piece can walk across`, cut.length === 0, cut.slice(0, 3).map((u) => `${u.side} ${u.kind} ${u.x},${u.y}`).join(' '));
}

// 12c. The deck: every piece starts on the boards, only a blow puts one in the sea, and the sea keeps it.
{
  const w = new World(1, [], 5, DEMO_STAGES.fleet);
  check('every piece on the fleet starts on the deck', w.state.units.every((u) => w.isWalkable(u.x, u.y)), 'a piece started off the boards');
  // Three hulls, two planks: everything that is not deck or plank is sea.
  check('the sea between the hulls is not walkable', !w.isWalkable(8, 8));
  check('the sea below the last hull is not walkable', !w.isWalkable(10, 29));
  check('the first gangplank is walkable', w.isWalkable(11, 8));
  check('the far gangplank is walkable', w.isWalkable(6, 19));
  // The court holds two of the three ships, and no piece of it starts in the water.
  check('the court holds two ships', new Set(w.state.units.filter((u) => u.side === 'black').map((u) => (u.y < 10 ? 'far' : u.y < 20 ? 'near' : 'army'))).size === 2);
  const queen = w.state.units.find((u) => u.kind === 'queen' && u.side === 'white')!;
  const foe = w.state.units.find((u) => u.kind === 'pawn' && u.side === 'black')!;
  // The near hull's deck ends one row from the sea: a blow that throws straight up the deck sends
  // the pawn over the bow and into the water.
  queen.x = 14;
  queen.y = 24;
  foe.x = 14;
  foe.y = 23;
  foe.hp = 99;
  w.state.turn = 'white';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: queen.id, to: { x: 14, y: 23 } });
  check('a shove over the rail is a drowning', res.ok && res.events.some((e) => e.t === 'drown') && !foe.alive, `${foe.x},${foe.y} alive ${foe.alive}`);

  // A piece that somehow ends on the rail goes over the side too, whatever put it there.
  const w2 = new World(1, [], 5, DEMO_STAGES.fleet);
  const stray = w2.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  stray.x = 8;
  stray.y = 8;
  w2.state.actions = 9;
  w2.endTurn();
  check('a piece left off the boards drowns', !stray.alive);
}

// 13. The court's other board pieces: a shrine idol and a carved sphinx, both on a plinth.
{
  const w = new World(1, [], 5, DEMO_STAGES.horde);
  check('a court can field an idol', w.state.units.some((u) => u.kind === 'idol'));
  const sphinx = w.state.units.find((u) => u.kind === 'sphinx')!;
  sphinx.x = 4;
  sphinx.y = 4;
  const walks = w.queryMoves(sphinx.id).filter((o) => !o.steps && o.path.length > 0 && o.targetKind === 'empty');
  check('a sphinx walks in eight directions', walks.length > 3, `${walks.length} walks`);
  // A sphinx throws its target two squares, so beside the rail that throw is the sea.
  const s = new World(1, [], 5, DEMO_STAGES.horde);
  const sp = s.state.units.find((u) => u.kind === 'sphinx')!;
  const mark = s.state.units.find((u) => u.kind === 'pawn' && u.side === 'white')!;
  sp.x = 5;
  sp.y = 1;
  mark.x = 5;
  mark.y = 2;
  mark.hp = 9;
  s.state.turn = 'black';
  s.state.actions = 9;
  s.state.lordUsed = {};
  const push = s.projectPush(sp.id, { x: 5, y: 2 });
  check('a sphinx throws a piece two squares', push.length === 2, `${push.length} squares`);

  const idol = w.state.units.find((u) => u.kind === 'idol')!;
  const pawns = w.state.units.filter((u) => u.kind === 'pawn' && u.side === 'white');
  idol.x = 4;
  idol.y = 4;
  pawns[0].x = 4;
  pawns[0].y = 5;
  pawns[0].hp = 9;
  pawns[1].x = 5;
  pawns[1].y = 5;
  pawns[1].hp = 9;
  w.state.turn = 'black';
  w.state.actions = 9;
  w.state.lordUsed = {};
  const res = w.applyAction({ type: 'move', unitId: idol.id, to: { x: 4, y: 5 } });
  check('an idol strikes the squares beside it', res.ok && pawns[1].hp < 9, `${pawns[1].hp}`);

  // The court's two other statues: a totem and a stone head. Both swing at every square beside
  // them when they act, like the idol, and the head is the heaviest blow on the board.
  for (const kind of ['totem', 'stonehead'] as const) {
    const t = new World(1, [], 5, DEMO_STAGES.horde);
    const statue = t.state.units.find((u) => u.kind === kind)!;
    check(`the horde fields a ${kind}`, !!statue);
    const near = t.state.units.filter((u) => u.kind === 'pawn' && u.side === 'white');
    statue.x = 4;
    statue.y = 4;
    near[0].x = 4;
    near[0].y = 5;
    near[0].hp = 9;
    near[1].x = 5;
    near[1].y = 5;
    near[1].hp = 9;
    t.state.turn = 'black';
    t.state.actions = 9;
    t.state.lordUsed = {};
    const r = t.applyAction({ type: 'move', unitId: statue.id, to: { x: 4, y: 5 } });
    check(`a ${kind} strikes the squares beside it`, r.ok && near[1].hp < 9, `${near[1].hp}`);
  }
}

console.log(failed === 0 ? '\nSIM OK' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
