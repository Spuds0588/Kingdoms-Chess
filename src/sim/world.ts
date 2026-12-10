import { BISHOP_DIRS, KING_DIRS, KING_STEPS, KNIGHT_STEPS, KNOCKBACK, PIECES, ROOK_DIRS, SLIDE_RANGE } from './pieces';
import { extraActions, guardKnockback, recruits, relicStats } from './relics';
import { rng } from './rng';
import { STAGES, terrainFor, type StageDef } from './stages';
import { isFoe, key, square, type ActionIntent, type ActionResult, type Coord, type Falling, type GameState, type MoveOption, type SimEvent, type Side, type Tile, type Unit } from './types';

/**
 * The meteor clock, in ms. A rock is in the air for a moment and then hits: the turn clock never
 * moves it. The shower is slow on purpose. A volley every eleven seconds is a decision about where
 * to stand, not a clock that clears the board for you.
 */
const METEOR_START = 5000;
const METEOR_GAP = 11000;
const METEOR_WARN = 900;
const METEOR_DMG = 3;
const METEOR_SPLASH = 1;
/** Points for a piece that reaches the fortress door, and for one that only walks across it. */
const GATE_POINTS = 150;
const GATE_PASS = 40;

export let DEBUG = false;
export const setSimDebug = (on: boolean): void => {
  DEBUG = on;
};
const log = (...args: unknown[]): void => {
  if (DEBUG) console.log('[KC:SIM]', ...args);
};

/** Headless authoritative state. Only applyAction / endTurn change it. */
export class World {
  state: GameState;
  def: StageDef;

  constructor(stageIndex: number, relics: string[] = [], seed = 1, draft?: StageDef) {
    // A demo board is a field board with its own map. Index 1 keeps the field rules and the saves
    // untouched, because the map comes from the draft and no campaign stage is ever replaced.
    const def = draft ?? STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIndex))];
    this.def = def;
    if (draft) stageIndex = 1;
    const rand = rng(seed * 7 + stageIndex * 131);
    const tiles = new Map<string, Tile>();
    for (let y = 0; y < def.h; y++) {
      for (let x = 0; x < def.w; x++) {
        const c = (def.rows[y] ?? '')[x] ?? '.';
        const t = terrainFor(c);
        tiles.set(key(x, y), { x, y, terrain: t.terrain, hazard: t.hazard, prop: t.prop, ...(t.puddle ? { puddle: true } : {}), seed: Math.floor(rand() * 100) });
      }
    }
    const state: GameState = {
      stage: stageIndex,
      mode: def.mode,
      w: def.w,
      h: def.h,
      tiles,
      units: [],
      turn: 'white',
      actions: def.mode === 'chess' ? 1 : def.actions + relics.filter((r) => r === 'boots').length,
      lordUsed: {},
      walked: {},
      turnNo: 1,
      playerMoves: 0,
      relics,
      falling: [],
      nextFall: METEOR_START,
      volleys: 0,
      score: 0,
      status: 'playing',
      check: null,
      log: [],
      seed,
    };
    def.units.forEach((u, i) => {
      const stat = PIECES[u.kind];
      const bonus = relicStats(state, u.kind, u.side);
      // The black court fields fewer pieces, so each one is a step tougher than yours — one step,
      // not three. With the same orders per turn, a much tougher court wins on arithmetic alone.
      const hp = (u.hp ?? stat.hp) + bonus.hp;
      // The court's pieces are capped a step above their kind, so a pawn is never a wall. A boss is
      // not a piece: the health the stage gives it is the health it has.
      const tough = u.side === 'black' && u.kind !== 'king' && !u.boss ? Math.min(hp, stat.hp + 1) : hp;
      state.units.push({
        id: i + 1,
        side: u.side,
        kind: u.kind,
        x: u.x,
        y: u.y,
        hp: def.mode === 'chess' ? stat.hp : tough,
        maxHp: tough,
        atk: stat.atk + bonus.atk,
        alive: true,
        fresh: true,
        ...(u.boss ? { boss: true } : {}),
      });
    });
    this.state = state;
    // Recruit relics only join the field: the first board stays a real chess opening.
    if (stageIndex > 0) this.addRecruits();
    this.separate([]);
    if (DEBUG) {
      for (const u of state.units) {
        const t = this.tile(u.x, u.y);
        if (!t || !this.isWalkable(u.x, u.y)) console.log('[KC:INVARIANT] unit on blocked tile', u.id, u.kind, u.x, u.y);
      }
    }
  }

  tile(x: number, y: number): Tile | undefined {
    return this.state.tiles.get(key(x, y));
  }

  unit(id: number): Unit | undefined {
    return this.state.units.find((u) => u.id === id);
  }

  occupied(x: number, y: number): Unit | undefined {
    return this.state.units.find((u) => u.alive && u.x === x && u.y === y);
  }

  /**
   * Two pieces never share a square. A shove, a charge or a spawn can land one on another, so the
   * one that is not the piece that just acted is pushed to the closest free cell, out loud.
   */
  private separate(events: SimEvent[], keepId?: number): void {
    const seen = new Map<string, Unit>();
    for (const u of this.state.units) {
      if (!u.alive) continue;
      const k = key(u.x, u.y);
      const first = seen.get(k);
      if (!first) {
        seen.set(k, u);
        continue;
      }
      // The piece that just acted holds its ground; otherwise the piece that was there first.
      const keep = keepId === u.id ? u : first;
      const push = keep === u ? first : u;
      const spot = this.nearestFree(u.x, u.y, keep.id);
      if (!spot) continue;
      push.x = spot.x;
      push.y = spot.y;
      seen.set(key(spot.x, spot.y), push);
      events.push({ t: 'move', unitId: push.id, path: [{ ...spot }] });
      log('separate', push.kind, '->', spot);
    }
  }

  /** The closest walkable, empty square to a point, searched ring by ring. */
  private nearestFree(x: number, y: number, exceptId?: number): Coord | null {
    const st = this.state;
    for (let r = 1; r <= Math.max(st.w, st.h); r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (!this.tile(nx, ny) || !this.isWalkable(nx, ny)) continue;
          const o = this.occupied(nx, ny);
          if (!o || o.id === exceptId) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  isWalkable(x: number, y: number): boolean {
    const t = this.tile(x, y);
    if (!t || t.terrain === 'water' || t.terrain === 'void') return false;
    // A rock is rough ground, not a wall: a piece may climb it. A bush and a palm are low cover too:
    // a piece walks past the trunk and under the fronds. Every other prop (a tree, a banner, a mast,
    // a moored boat) holds its square.
    return !(t.prop && t.prop !== 'bush' && t.prop !== 'rock' && t.prop !== 'palm');
  }

  /** Ground a piece can walk over, not just stand on. A rock stops the step that enters it. */
  isClear(x: number, y: number): boolean {
    const t = this.tile(x, y);
    return this.isWalkable(x, y) && t?.prop !== 'rock';
  }

  king(side: Side): Unit | undefined {
    return this.state.units.find((u) => u.alive && u.kind === 'king' && u.side === side);
  }

  actionsFor(side: Side): number {
    if (this.state.mode === 'chess') return 1;
    return Math.max(1, this.def.actions + (side === 'white' ? extraActions(this.state) : 0));
  }

  /** Guard is a field rule: it exists on every field and never on the chess board. */
  canGuard(id: number): boolean {
    const u = this.unit(id);
    return !!u && u.alive && !u.guard && this.state.mode === 'kingdoms' && this.actionsLeft(id) > 0;
  }

  /**
   * How many more actions this piece may take this turn. Every piece shares the turn's actions, and
   * one action is one move or one blow: a strong piece is strong by its reach and by the enemies it
   * hits on the road, never by a second count of its own. A boss is the one exception, because it is
   * too big to be spent on a single blow: it acts twice a turn.
   */
  actionsLeft(id: number): number {
    const u = this.unit(id);
    if (!u) return 0;
    const st = this.state;
    if (u.boss) return Math.max(0, 2 - (st.lordUsed[id] ?? 0));
    return Math.max(0, st.actions);
  }

  /** Relics that add pieces put them on the free ground behind the army. */
  private addRecruits(): void {
    for (const r of recruits(this.state)) {
      for (let i = 0; i < r.n; i++) {
        const spot = this.freeSpot();
        if (!spot) return;
        const stat = PIECES[r.kind];
        const bonus = relicStats(this.state, r.kind, 'white');
        this.state.units.push({ id: this.state.units.length + 1, side: 'white', kind: r.kind, x: spot.x, y: spot.y, hp: stat.hp + bonus.hp, maxHp: stat.hp + bonus.hp, atk: stat.atk + bonus.atk, alive: true, fresh: true });
      }
    }
  }

  /** The first free tile, from the back rows forward. */
  private freeSpot(): Coord | null {
    for (let y = this.state.h - 1; y >= 0; y--) {
      for (let x = 0; x < this.state.w; x++) {
        if (this.isWalkable(x, y) && !this.occupied(x, y)) return { x, y };
      }
    }
    return null;
  }

  /** Every move this piece can make with one action, from the square it stands on. */
  private singleMoves(u: Unit): MoveOption[] {
    const out: MoveOption[] = [];
    const field = this.state.mode === 'kingdoms';

    const push = (path: Coord[], target?: Unit, hits: number[] = []): void => {
      const to = path[path.length - 1];
      out.push({ unitId: u.id, to, path, targetKind: target ? 'enemy' : 'empty', hits });
    };

    // A rook or bishop runs the whole line: it hurts every enemy it passes and lands on empty
    // ground. That is its strength. In chess mode it still stops at the first enemy.
    // A line piece sweeps, but only so far on the field: a rook or bishop that crossed the whole
    // map in one action was too strong. Chess keeps the real, unlimited line.
    const slide = (dirs: readonly (readonly [number, number])[]): void => {
      const range = field ? SLIDE_RANGE[u.kind] ?? 9 : 9;
      for (const [dx, dy] of dirs) {
        const path: Coord[] = [];
        const hits: number[] = [];
        let x = u.x;
        let y = u.y;
        for (let step = 0; step < range; step++) {
          x += dx;
          y += dy;
          if (!this.tile(x, y) || !this.isWalkable(x, y)) break;
          const occ = this.occupied(x, y);
          path.push({ x, y });
          if (occ) {
            if (occ.side === u.side) break;
            // A queen stops at the first enemy, and a braced enemy holds its square against any
            // charge: the piece hits it and the move ends there.
            if (!field || u.kind === 'queen' || occ.guard) {
              push([...path], occ, [...hits]);
              break;
            }
            hits.push(occ.id);
            continue;
          }
          if (field && !this.isClear(x, y)) {
            // A rock: the piece may stand on it, but not walk past it in the same action.
            push([...path], undefined, [...hits]);
            break;
          }
          push([...path], undefined, [...hits]);
        }
      }
    };

    switch (u.kind) {
      case 'rook':
        slide(ROOK_DIRS);
        break;
      case 'bishop':
        slide(BISHOP_DIRS);
        break;
      case 'queen':
        slide([...ROOK_DIRS, ...BISHOP_DIRS]);
        break;
      case 'king': {
        for (const [dx, dy] of KING_DIRS) {
          const x = u.x + dx;
          const y = u.y + dy;
          if (!this.tile(x, y) || !this.isWalkable(x, y)) continue;
          const occ = this.occupied(x, y);
          if (occ && occ.side === u.side) continue;
          push([{ x, y }], occ);
        }
        break;
      }
      case 'knight': {
        for (const [dx, dy] of KNIGHT_STEPS) {
          const sx = Math.sign(dx);
          const sy = Math.sign(dy);
          const to = { x: u.x + dx, y: u.y + dy };
          if (!this.tile(to.x, to.y) || !this.isWalkable(to.x, to.y)) continue;
          const occ = this.occupied(to.x, to.y);
          if (occ && occ.side === u.side) continue;
          // Two true L roads reach the same square: two tiles along one axis then one across, or
          // one across then two along. The horse takes the road with an enemy on it and tramples
          // everyone it rides over. A friendly piece on the road is jumped, never landed on.
          const longX = Math.abs(dx) === 2;
          const roads: Coord[][] = longX
            ? [[{ x: u.x + sx, y: u.y }, { x: u.x + sx * 2, y: u.y }], [{ x: u.x, y: u.y + sy }, { x: u.x + sx, y: u.y + sy }]]
            : [[{ x: u.x, y: u.y + sy }, { x: u.x, y: u.y + sy * 2 }], [{ x: u.x + sx, y: u.y }, { x: u.x + sx, y: u.y + sy }]];
          let best: { path: Coord[]; hits: number[] } | null = null;
          for (const road of roads) {
            if (!road.every((c) => this.isClear(c.x, c.y))) continue;
            const hits = field ? road.map((c) => this.occupied(c.x, c.y)).filter((o): o is Unit => !!o && o.side !== u.side).map((o) => o.id) : [];
            if (!best || hits.length > best.hits.length) best = { path: [...road, to], hits };
          }
          if (best) push(best.path, occ, best.hits);
        }
        break;
      }
      case 'pawn':
      case 'idol':
      case 'sphinx':
      case 'totem':
      case 'stonehead': {
        if (field) {
          // Foot soldiers and the court's statues walk and strike in all eight directions once the
          // board is gone.
          for (const [dx, dy] of KING_DIRS) {
            const x = u.x + dx;
            const y = u.y + dy;
            if (!this.tile(x, y) || !this.isWalkable(x, y)) continue;
            const occ = this.occupied(x, y);
            if (occ && occ.side === u.side) continue;
            push([{ x, y }], occ);
          }
          break;
        }
        const dir = u.side === 'white' ? -1 : 1;
        const one = { x: u.x, y: u.y + dir };
        const two = { x: u.x, y: u.y + dir * 2 };
        if (this.tile(one.x, one.y) && this.isWalkable(one.x, one.y) && !this.occupied(one.x, one.y)) {
          push([one]);
          if (u.fresh && this.tile(two.x, two.y) && this.isWalkable(two.x, two.y) && !this.occupied(two.x, two.y)) push([one, two]);
        }
        for (const dx of [-1, 1]) {
          const x = u.x + dx;
          const y = u.y + dir;
          const occ = this.occupied(x, y);
          if (occ && occ.side !== u.side) push([{ x, y }], occ);
        }
        break;
      }
    }

    // The gate is a goal, not ground: a piece of the army that stands beside the doorway can step
    // into it, whatever road its own kind walks — a bishop that is one square from the door jumps
    // that square and is inside. The king is the one piece that must walk in by its own rule, and
    // no piece enters a doorway an enemy is holding shut.
    const door = this.def.escape;
    if (field && door && u.side === 'white' && u.kind !== 'king') {
      const beside = Math.max(Math.abs(u.x - door.x), Math.abs(u.y - door.y)) === 1;
      const held = this.occupied(door.x, door.y);
      if (beside && !held) push([{ x: door.x, y: door.y }]);
    }

    // Any piece can strike an enemy beside it instead of walking. On the field a foot soldier,
    // a knight and a king all answer the eight squares around them; the chess board keeps its
    // real rules.
    if (field) {
      for (const [dx, dy] of KING_DIRS) {
        const x = u.x + dx;
        const y = u.y + dy;
        const occ = this.occupied(x, y);
        if (!occ || occ.side === u.side) continue;
        if (out.some((o) => o.to.x === x && o.to.y === y)) continue;
        out.push({ unitId: u.id, to: { x, y }, path: [], targetKind: 'enemy', attackOnly: true });
      }
      // The rogue court hacks the grid: on its board a black foot soldier strikes two tiles away.
      // Only the enemy has the skill, so the player meets a wall of daemons, not untouchable ones.
      if (this.def.glitch && u.side === 'black' && u.kind === 'pawn') {
        for (let dx = -2; dx <= 2; dx++) {
          for (let dy = -2; dy <= 2; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2) continue;
            const occ = this.occupied(u.x + dx, u.y + dy);
            if (!occ || occ.side === u.side) continue;
            out.push({ unitId: u.id, to: { x: occ.x, y: occ.y }, path: [], targetKind: 'enemy', attackOnly: true });
          }
        }
      }
    }
    // A boss never lands a normal blow: it leaps and the deck shakes. Its reach is the stomp.
    return u.boss ? out.filter((o) => o.targetKind !== 'enemy') : out;
  }

  /**
   * A boss's attack: it leaps up to two squares and lands. Every enemy beside the landing square
   * takes half its blow, so a boss threatens a whole rank, not one piece. Only a square that
   * shakes somebody is offered: the leap is a blow, never a walk.
   */
  private stompMoves(u: Unit): MoveOption[] {
    const out: MoveOption[] = [];
    if (!u.boss || this.state.mode !== 'kingdoms') return out;
    const near = (x: number, y: number): boolean =>
      KING_DIRS.some(([dx, dy]) => {
        const o = this.occupied(x + dx, y + dy);
        return !!o && o.side !== u.side;
      });
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dy) continue;
        const x = u.x + dx;
        const y = u.y + dy;
        if (!this.tile(x, y) || !this.isWalkable(x, y) || this.occupied(x, y)) continue;
        if (!near(x, y)) continue;
        out.push({ unitId: u.id, to: { x, y }, path: [], targetKind: 'empty', stomp: true });
      }
    }
    return out;
  }

  /**
   * The whole reach: a piece with actions to spare shows every square it can walk to with its
   * remaining actions, and every enemy it can finish on. Pick a far square and the steps stack.
   */
  queryMoves(unitId: number): MoveOption[] {
    const u = this.unit(unitId);
    if (!u || !u.alive || this.state.status !== 'playing') return [];
    const first = this.singleMoves(u);
    // A boss adds its leap to whatever it can walk to.
    if (u.boss) first.push(...this.stompMoves(u));
    // One action carries a piece as far as its own reach goes. A king takes two steps in one action,
    // and only while his two tiles a turn hold: a slower king can be run down, and a caught king is
    // the whole game. Every other piece walks one step, or runs its whole line, in one action, so a
    // two-step road is the king's alone.
    if (this.actionsLeft(u.id) <= 0) return first.filter((o) => o.targetKind !== 'empty');
    if (u.kind !== 'king') return first;
    const budget = Math.max(0, KING_STEPS - (this.state.walked[u.id] ?? 0));
    if (budget < 1) return first.filter((o) => o.targetKind !== 'empty');
    if (budget < 2) return first;
    const best = new Map<string, MoveOption>();
    for (const o of first) best.set(key(o.to.x, o.to.y), o);
    let level = first.filter((o) => o.targetKind === 'empty');
    for (let step = 2; step <= budget && level.length; step++) {
      const next: MoveOption[] = [];
      for (const prev of level) {
        for (const seg of this.singleMoves({ ...u, x: prev.to.x, y: prev.to.y })) {
          // Walking away and back again is not a move.
          if (seg.to.x === u.x && seg.to.y === u.y) continue;
          const o: MoveOption = {
            unitId: u.id,
            to: seg.to,
            path: [...prev.path, ...(seg.attackOnly ? [seg.to] : seg.path)],
            targetKind: seg.targetKind,
            hits: [...(prev.hits ?? []), ...(seg.hits ?? [])],
            steps: step,
          };
          const k = key(o.to.x, o.to.y);
          const had = best.get(k);
          if (!had || (had.steps ?? 1) > step) best.set(k, o);
          if (seg.targetKind === 'empty') next.push(o);
        }
      }
      level = next;
    }
    return [...best.values()];
  }

  /** Every square a side can hit next turn. Used by the AI and the threat display. */
  attacked(side: Side): Set<string> {
    const set = new Set<string>();
    for (const u of this.state.units) {
      if (!u.alive || u.side !== side) continue;
      for (const o of this.queryMoves(u.id)) set.add(key(o.to.x, o.to.y));
    }
    return set;
  }

  applyAction(intent: ActionIntent): ActionResult {
    const events: SimEvent[] = [];
    const st = this.state;
    if (st.status !== 'playing') return { ok: false, events };
    const u = this.unit(intent.unitId);
    if (!u || !u.alive || u.side !== st.turn) return { ok: false, events };
    if (this.actionsLeft(u.id) <= 0) return { ok: false, events };

    // Brace instead of walking: the stance costs the action and holds until the piece acts.
    if (intent.type === 'guard') {
      if (!this.canGuard(u.id)) return { ok: false, events };
      u.guard = true;
      u.guardSpent = false;
      this.spend(u);
      log('guard', u.kind, 'at', u.x, u.y);
      if (st.actions <= 0 && st.status === 'playing') this.endTurn(events);
      return { ok: true, events };
    }

    // A boss leaps and lands: the blow is the shockwave, and it never walks into a piece.
    if (intent.type === 'stomp') {
      const leap = this.stompMoves(u).find((o) => o.to.x === intent.to.x && o.to.y === intent.to.y);
      if (!leap) return { ok: false, events };
      u.fresh = false;
      u.guard = false;
      u.x = leap.to.x;
      u.y = leap.to.y;
      events.push({ t: 'move', unitId: u.id, path: [{ ...leap.to }] });
      events.push({ t: 'stomp', unitId: u.id, at: { ...leap.to } });
      this.quake(u, events);
      if (st.turn === 'white') st.playerMoves++;
      this.spend(u);
      this.checkStatus(events);
      if (st.actions <= 0 && st.status === 'playing') this.endTurn(events);
      return { ok: true, events };
    }

    const opt = this.queryMoves(u.id).find((o) => o.to.x === intent.to.x && o.to.y === intent.to.y);
    if (!opt) {
      if (DEBUG) console.log('[KC:PATH] rejected', intent.unitId, intent.to);
      return { ok: false, events };
    }
    const target = opt.targetKind === 'enemy' ? this.occupied(opt.to.x, opt.to.y) : undefined;
    const from = { x: u.x, y: u.y };
    // One action, however far the road went: reach is the piece's own power, not a cost.
    const cost = 1;
    u.fresh = false;
    // A piece that acts drops its guard: the stance is for standing still.
    u.guard = false;

    // The body walks the road first, so a blow lands when the piece arrives, not before.
    const walkPath = target ? opt.path.slice(0, -1) : opt.path;
    if (st.mode === 'kingdoms' && u.kind === 'king') st.walked[u.id] = (st.walked[u.id] ?? 0) + walkPath.length;
    let moveEmitted = false;
    const emitMove = (path: Coord[]): void => {
      if (moveEmitted || !path.length) return;
      moveEmitted = true;
      events.push({ t: 'move', unitId: u.id, path: path.map((c) => ({ ...c })) });
    };
    emitMove(walkPath);

    // Rooks and bishops sweep through, knights ride over: every enemy on the way takes the hit
    // and is shoved aside, so a charge can line a piece up for the next blow.
    for (const id of opt.hits ?? []) {
      const foe = this.unit(id);
      if (!foe || !foe.alive || foe.side === u.side) continue;
      const dmg = u.atk;
      const killed = st.mode === 'chess' || foe.hp <= dmg;
      foe.hp = Math.max(0, foe.hp - dmg);
      events.push({ t: 'hit', unitId: u.id, targetId: foe.id, amount: dmg, at: { x: foe.x, y: foe.y }, killed });
      // A braced piece answers the blow that crosses it, even when the blow kills it.
      this.riposte(foe, u, events);
      if (killed) {
        foe.alive = false;
        foe.hp = 0;
        foe.guard = false;
        events.push({ t: 'death', unitId: foe.id, kind: foe.kind, side: foe.side, at: { x: foe.x, y: foe.y } });
      } else if (st.mode === 'kingdoms') {
        // A survivor is shoved off the road, across it: a charge that passed through you leaves you
        // at its side, never back in front of it.
        const i = opt.path.findIndex((c) => c.x === foe.x && c.y === foe.y);
        const prev = i > 0 ? opt.path[i - 1] : from;
        const dx = Math.sign(foe.x - prev.x);
        const dy = Math.sign(foe.y - prev.y);
        this.shove(foe, -dy, dx, this.knockOf(u), events, true);
      }
      if (!u.alive) break;
    }
    // The guard's answer can fell the attacker before its charge lands.
    if (!u.alive) {
      this.checkStatus(events);
      if (st.actions <= 0 && st.status === 'playing') this.endTurn(events);
      return { ok: true, events };
    }

    // 1. Walk the path. Hazards are checked in order and halt the mover.
    let halted: Coord | null = null;
    const travelled: Coord[] = [];
    for (const step of walkPath) {
      travelled.push(step);
      const tile = this.tile(step.x, step.y);
      if (tile?.hazard && st.mode === 'kingdoms') {
        u.hp -= 1;
        events.push({ t: 'hazard', unitId: u.id, amount: 1, at: { ...step } });
        if (u.hp <= 0) {
          u.hp = 0;
          u.alive = false;
          halted = step;
          events.push({ t: 'move', unitId: u.id, path: travelled });
          events.push({ t: 'death', unitId: u.id, kind: u.kind, side: u.side, at: { ...step } });
          break;
        }
        halted = step;
        break;
      }
      if (tile?.prop === 'rock' && st.mode === 'kingdoms') {
        // A rock is rough ground, not a wall: one step breaks it, the next step carries on.
        tile.prop = null;
        halted = step;
        break;
      }
    }

    if (halted) {
      // The body lands on the hazard whether it lives or dies, so the corpse sits where it fell.
      u.x = halted.x;
      u.y = halted.y;
      events.push({ t: 'move', unitId: u.id, path: travelled });
    } else if (target) {
      const dmg = u.atk;
      const killed = st.mode === 'chess' || target.hp <= dmg;
      // A strike from beside the enemy does not move the attacker; a charge walks in.
      emitMove(opt.path);
      target.hp = Math.max(0, target.hp - dmg);
      events.push({ t: 'hit', unitId: u.id, targetId: target.id, amount: dmg, at: { x: target.x, y: target.y }, killed });
      this.pushLog(`${PIECES[u.kind].glyph}${square(from.x, from.y, st.h)}x${square(target.x, target.y, st.h)}`);
      this.riposte(target, u, events);
      if (!u.alive) {
        // The braced defender's blow felled the attacker where it stood.
        u.x = from.x;
        u.y = from.y;
      } else if (killed) {
        target.alive = false;
        target.hp = 0;
        target.guard = false;
        events.push({ t: 'death', unitId: target.id, kind: target.kind, side: target.side, at: { x: target.x, y: target.y } });
        if (opt.path.length) {
          u.x = target.x;
          u.y = target.y;
        }
      } else {
        // The attacker stops on the last free tile of its road, never on a piece; a heavy piece
        // shoves the survivor back.
        const free = (c: Coord): boolean => {
          const o = this.occupied(c.x, c.y);
          return (!o || o.id === u.id) && this.isWalkable(c.x, c.y);
        };
        let bump = from;
        for (const c of [from, ...opt.path.slice(0, -1)]) if (free(c)) bump = c;
        u.x = bump.x;
        u.y = bump.y;
        events.push({ t: 'bump', unitId: u.id, to: { ...bump } });
        const knock = st.mode === 'kingdoms' ? this.knockOf(u) : 0;
        this.shove(target, Math.sign(target.x - u.x), Math.sign(target.y - u.y), knock, events);
      }
    } else {
      u.x = opt.to.x;
      u.y = opt.to.y;
      emitMove(opt.path);
      this.pushLog(`${PIECES[u.kind].glyph}${square(from.x, from.y, st.h)}-${square(u.x, u.y, st.h)}`);
    }

    // Rain: a finished walk can slip on the wet ground and carry the piece one square further.
    if (st.mode === 'kingdoms' && st.status === 'playing' && u.alive && this.def.weather === 'rain' && opt.path.length) {
      this.slip(u, from, opt.path, events);
    }

    // Nothing may end this action on top of another piece.
    this.separate(events, u.id);

    // A foot soldier, and every statue the court fields, strikes each enemy beside it when it acts,
    // so none of them is free food.
    if (st.mode === 'kingdoms' && (u.kind === 'pawn' || isFoe(u.kind)) && u.alive) {
      for (const [dx, dy] of KING_DIRS) {
        const foe = this.occupied(u.x + dx, u.y + dy);
        if (!foe || foe.side === u.side || foe.id === target?.id) continue;
        const splash = u.atk;
        const dead = foe.hp <= splash;
        foe.hp = Math.max(0, foe.hp - splash);
        events.push({ t: 'hit', unitId: u.id, targetId: foe.id, amount: splash, at: { x: foe.x, y: foe.y }, killed: dead });
        this.riposte(foe, u, events);
        if (dead) {
          foe.alive = false;
          foe.hp = 0;
          foe.guard = false;
          events.push({ t: 'death', unitId: foe.id, kind: foe.kind, side: foe.side, at: { x: foe.x, y: foe.y } });
        }
        if (!u.alive) break;
      }
    }

    // The fortress door: a piece that reaches it is inside the walls for good, and the run is scored
    // for it. A piece that only walks across the door still counts for a little.
    if (st.mode === 'kingdoms' && this.def.escape && u.alive && u.side === 'white' && u.kind !== 'king') {
      const g = this.def.escape;
      if (u.x === g.x && u.y === g.y) {
        st.score += GATE_POINTS;
        events.push({ t: 'gate', unitId: u.id, at: { ...g }, points: GATE_POINTS, inside: true });
        u.alive = false;
        u.hp = 0;
        u.guard = false;
        u.safe = true;
      } else if (opt.path.some((c) => c.x === g.x && c.y === g.y)) {
        st.score += GATE_PASS;
        events.push({ t: 'gate', unitId: u.id, at: { ...g }, points: GATE_PASS, inside: false });
      }
    }

    // Anything that ended off the deck went over the side, whatever pushed it there.
    this.seaSweep(events);

    if (st.turn === 'white') st.playerMoves++;
    this.spend(u, cost);
    // A blow of this piece's own, whatever it landed on, is what lets a guard beside it answer.
    const struck = events.some((e) => e.t === 'hit' && e.unitId === u.id);
    this.guardStrike(u, from, halted ? travelled : opt.path, events, struck);

    this.checkStatus(events);
    if (st.actions <= 0 && st.status === 'playing') this.endTurn(events);
    log('action', intent.type, u.kind, '->', intent.to, 'actions', st.actions);
    return { ok: true, events };
  }

  /** One action spent: a queen or king uses its own budget, everyone else the turn's. */
  private spend(u: Unit, n = 1): void {
    const st = this.state;
    // Every piece records what it spent, so the rook and bishop cap has something to count.
    st.lordUsed[u.id] = (st.lordUsed[u.id] ?? 0) + n;
    // Every piece, queen and king included, spends the turn's actions: one action is one move.
    st.actions = Math.max(0, st.actions - n);
  }

  /**
   * How far a blow shoves the defender. Rain adds a square: the ground is wet, so a pushed piece
   * slides one tile further than it would on dry ground, and the preview shows the longer road.
   */
  private knockOf(u: Unit): number {
    const n = KNOCKBACK[u.kind] ?? 0;
    return n + (this.def.weather === 'rain' ? 1 : 0);
  }

  /** A repeatable 0..1 roll from the board, the turn and two numbers. Weather is never random noise. */
  private roll(a: number, b: number): number {
    const st = this.state;
    let h = (st.seed * 2654435761 + st.turnNo * 40503 + a * 668265263 + b * 2246822519) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 1274126177) >>> 0;
    return (h & 0xffff) / 0xffff;
  }

  /** A braced piece strikes back at the enemy that attacked it, even if the blow killed it. */
  private riposte(g: Unit, by: Unit, events: SimEvent[]): void {
    if (!g.guard || g.guardSpent || g.side === by.side || !by.alive) return;
    g.guardSpent = true;
    const dmg = g.atk;
    const killed = by.hp <= dmg;
    by.hp = Math.max(0, by.hp - dmg);
    events.push({ t: 'hit', unitId: g.id, targetId: by.id, amount: dmg, at: { x: by.x, y: by.y }, killed });
    if (!killed) {
      // SHIELD BASH: the blow throws the attacker back one square, away from the guard.
      if (guardKnockback(this.state)) this.shove(by, Math.sign(by.x - g.x), Math.sign(by.y - g.y), 1, events);
      return;
    }
    by.alive = false;
    by.hp = 0;
    events.push({ t: 'death', unitId: by.id, kind: by.kind, side: by.side, at: { x: by.x, y: by.y } });
  }

  /**
   * Push a survivor away from a blow, over free ground only. A sweep pushes sideways: the blow went
   * across the piece, so it leaves the road at right angles, on whichever side has more room.
   */
  private shove(foe: Unit, kx: number, ky: number, n: number, events: SimEvent[], sideways = false): void {
    // A giant piece is too heavy to be shoved: its square is its own.
    if (!n || foe.boss) return;
    let path = this.shovePath(foe, kx, ky, n);
    if (sideways) {
      const other = this.shovePath(foe, -kx, -ky, n);
      if (other.length > path.length) path = other;
    }
    if (!path.length) return;
    foe.x = path[path.length - 1].x;
    foe.y = path[path.length - 1].y;
    events.push({ t: 'move', unitId: foe.id, path });
    // A shoved piece that ends in the sea is gone: on a deck the water is the last step.
    if (this.tile(foe.x, foe.y)?.terrain === 'water') this.drown(foe, events);
  }

  /** Over the side: the sea does not give a piece back. */
  private drown(u: Unit, events: SimEvent[]): void {
    if (!u.alive) return;
    u.alive = false;
    u.hp = 0;
    u.guard = false;
    events.push({ t: 'drown', unitId: u.id, kind: u.kind, side: u.side, at: { x: u.x, y: u.y } });
    log('overboard', u.kind, u.x, u.y);
  }

  /** The free road a pushed piece would take, up to `n` tiles. */
  private shovePath(foe: Unit, kx: number, ky: number, n: number): Coord[] {
    const path: Coord[] = [];
    // On a ship a blow may throw a piece over the side: the sea is the end of the shove, not a wall.
    const deck = this.def.floor === 'deck';
    for (let i = 0; i < n; i++) {
      const nx = (path[i - 1]?.x ?? foe.x) + kx;
      const ny = (path[i - 1]?.y ?? foe.y) + ky;
      const t = this.tile(nx, ny);
      if (!t || this.occupied(nx, ny)) break;
      if (deck && t.terrain === 'water') {
        path.push({ x: nx, y: ny });
        break;
      }
      if (!this.isWalkable(nx, ny)) break;
      path.push({ x: nx, y: ny });
    }
    return path;
  }

  /**
   * The squares a charging piece would push its target onto, for the move preview. Empty when the
   * blow kills, the piece has no knockback, or the ground behind the target is blocked.
   */
  projectPush(unitId: number, to: Coord, lethal = false): Coord[] {
    const u = this.unit(unitId);
    if (!u || lethal || this.state.mode !== 'kingdoms') return [];
    const knock = this.knockOf(u);
    const target = knock ? this.occupied(to.x, to.y) : undefined;
    const opt = target ? this.queryMoves(unitId).find((o) => o.to.x === to.x && o.to.y === to.y && o.targetKind === 'enemy') : undefined;
    if (!u || !target || !opt) return [];
    // Where the charge ends: the last free tile of its road, never on the target.
    const free = (c: Coord): boolean => {
      const o = this.occupied(c.x, c.y);
      return (!o || o.id === u.id) && this.isWalkable(c.x, c.y);
    };
    let bump: Coord = { x: u.x, y: u.y };
    for (const c of [bump, ...opt.path.slice(0, -1)]) if (free(c)) bump = c;
    return this.shovePath(target, Math.sign(target.x - bump.x), Math.sign(target.y - bump.y), knock);
  }

  /**
   * A piece on guard strikes the first enemy that steps into its eight squares, once a turn. A piece
   * that strikes a neighbour from inside those squares is in reach too: it never walked in, but the
   * guard answers the blow, so a braced piece covers the ground beside it.
   */
  private guardStrike(mover: Unit, from: Coord, path: Coord[], events: SimEvent[], struck = false): void {
    const st = this.state;
    if (st.status !== 'playing' || !mover.alive) return;
    const near = (g: Unit, c: Coord): boolean => Math.max(Math.abs(g.x - c.x), Math.abs(g.y - c.y)) === 1;
    const at = { x: mover.x, y: mover.y };
    for (const g of st.units) {
      if (!g.alive || !g.guard || g.guardSpent || g.side === mover.side) continue;
      // Every tile of the road counts, so a rook that sweeps past a braced pawn still takes its blow.
      let prev = from;
      let stepped = struck && near(g, at);
      for (const step of path) {
        if (stepped) break;
        if (near(g, step) && !near(g, prev)) stepped = true;
        prev = step;
      }
      if (!stepped) continue;
      g.guardSpent = true;
      const dmg = g.atk;
      const killed = mover.hp <= dmg;
      mover.hp = Math.max(0, mover.hp - dmg);
      events.push({ t: 'hit', unitId: g.id, targetId: mover.id, amount: dmg, at: { x: mover.x, y: mover.y }, killed });
      if (!killed) {
        if (guardKnockback(st)) this.shove(mover, Math.sign(mover.x - g.x), Math.sign(mover.y - g.y), 1, events);
        continue;
      }
      mover.alive = false;
      mover.hp = 0;
      events.push({ t: 'death', unitId: mover.id, kind: mover.kind, side: mover.side, at: { x: mover.x, y: mover.y } });
      break;
    }
  }

  /** Every dead white piece walks back on to the near rows. */
  private reviveArmy(): void {
    const st = this.state;
    const taken = new Set(st.units.filter((u) => u.alive).map((u) => key(u.x, u.y)));
    for (const u of st.units) {
      if (u.side !== 'white' || u.alive || u.safe) continue;
      let spot: Coord | null = null;
      for (let d = 0; d < 6 && !spot; d++) {
        for (let x = 0; x < st.w; x++) {
          const y = st.h - 1 - d;
          if (this.isWalkable(x, y) && !taken.has(key(x, y))) {
            spot = { x, y };
            break;
          }
        }
      }
      if (!spot) return;
      u.alive = true;
      u.x = spot.x;
      u.y = spot.y;
      u.hp = u.maxHp;
      taken.add(key(spot.x, spot.y));
    }
  }

  /**
   * A fallen pawn walks back on with the reinforcements: it comes up from the near edge of the
   * field, on the closest free square behind the army, never under another piece.
   */
  private revivePawn(events: SimEvent[]): void {
    const st = this.state;
    const p = st.units.find((u) => u.side === 'white' && u.kind === 'pawn' && !u.alive && !u.safe);
    if (!p) return;
    const spot = this.freeSpot();
    if (!spot) return;
    p.alive = true;
    p.x = spot.x;
    p.y = spot.y;
    p.hp = p.maxHp;
    events.push({ t: 'spawn', unitId: p.id, at: spot });
  }

  endTurn(events: SimEvent[] = []): SimEvent[] {
    const st = this.state;
    if (st.status !== 'playing') return events;
    // Reinforcements are a field rule from the second board on: the first board stays the fight it
    // opened with, and nothing arrives before the first relic.
    if (st.mode === 'kingdoms' && st.stage > 0 && st.turn === 'white' && st.turnNo % 3 === 0) this.revivePawn(events);
    // Spawns and knockbacks are done: no square may hold two pieces before the next turn starts.
    this.separate(events);
    this.seaSweep(events);
    // A few honest chess moves first; then the board stops pretending.
    if (st.mode === 'chess' && st.playerMoves >= (this.def.revealAfter ?? 4)) this.enterKingdoms(events);
    st.turn = st.turn === 'white' ? 'black' : 'white';
    st.lordUsed = {};
    st.walked = {};
    for (const u of st.units) u.guardSpent = false;
    st.turnNo++;
    // The sky runs on its own clock (`update`), never on the turn: the turn change does nothing to it.
    st.actions = this.actionsFor(st.turn);
    st.check = this.kingAttacked(st.turn) ? st.turn : null;
    events.push({ t: 'turn', side: st.turn, actions: st.actions });
    events.push({ t: 'check', side: st.check });
    return events;
  }

  kingAttacked(side: Side): boolean {
    const king = this.king(side);
    if (!king) return false;
    const foe: Side = side === 'white' ? 'black' : 'white';
    for (const u of this.state.units) {
      if (!u.alive || u.side !== foe) continue;
      if (this.queryMoves(u.id).some((o) => o.to.x === king.x && o.to.y === king.y)) return true;
    }
    return false;
  }

  private enterKingdoms(events: SimEvent[]): void {
    const st = this.state;
    if (st.mode === 'kingdoms') return;
    st.mode = 'kingdoms';
    this.growField();
    for (const u of st.units) {
      if (!u.alive) continue;
      const stat = PIECES[u.kind];
      const bonus = relicStats(st, u.kind, u.side);
      const authored = this.def.units.find((d) => d.side === u.side && d.kind === u.kind && d.x === u.x && d.y === u.y)?.hp;
      u.maxHp = (authored ?? stat.hp) + bonus.hp;
      u.hp = u.maxHp;
      u.atk = stat.atk + bonus.atk;
    }
    // You meet the field with your whole army. Losses are for battles, not for the board.
    this.reviveArmy();
    this.separate(events);
    st.actions = 0;
    events.push({ t: 'reveal' });
    console.log('[KC:REVEAL] the old board cracks at stage', st.stage + 1);
  }

  /** Rows are inserted above the board and the black court retreats to the new far side. */
  private growField(): void {
    const st = this.state;
    const rev = this.def.reveal;
    if (!rev) return;
    const added = rev.h - st.h;
    for (const u of st.units) u.y += added;
    st.w = rev.w;
    st.h = rev.h;
    st.tiles.clear();
    const rand = rng(st.seed * 13 + st.stage * 17);
    for (let y = 0; y < rev.h; y++) {
      for (let x = 0; x < rev.w; x++) {
        const t = terrainFor((rev.rows[y] ?? '')[x] ?? '.');
        st.tiles.set(key(x, y), { x, y, terrain: t.terrain, hazard: t.hazard, prop: t.prop, ...(t.puddle ? { puddle: true } : {}), seed: Math.floor(rand() * 100) });
      }
    }
    const queue = new Map<string, Coord[]>();
    for (const b of rev.blacks) queue.set(b.kind, [...(queue.get(b.kind) ?? []), { x: b.x, y: b.y }]);
    const taken = new Set<string>();
    const spare: Coord[] = [];
    for (let y = 0; y < Math.min(4, rev.h); y++) for (let x = 0; x < rev.w; x++) if (this.isWalkable(x, y)) spare.push({ x, y });
    for (const u of st.units) {
      if (!u.alive || u.side !== 'black') continue;
      // The court that the reveal does not list is the part of the army still standing on the old
      // board: it falls with the board. Without this the first field is 16 against 15, not 16 against 7.
      const spot = queue.get(u.kind)?.shift();
      if (!spot) {
        u.alive = false;
        u.hp = 0;
        continue;
      }
      u.x = spot.x;
      u.y = spot.y;
      taken.add(key(spot.x, spot.y));
    }
    log('field grown', st.w, 'x', st.h, 'rows added', added);
  }

  /** Squares the white army can see: a 6-tile square around each piece, clipped to the board. */
  visible(): Set<string> {
    const seen = new Set<string>();
    const R = 6;
    for (const u of this.state.units) {
      if (!u.alive || u.side !== 'white') continue;
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) > R) continue;
          if (this.tile(u.x + dx, u.y + dy)) seen.add(key(u.x + dx, u.y + dy));
        }
      }
    }
    return seen;
  }

  /** Enemy units that could hit this square if the player came to rest on it. */
  threatsAt(x: number, y: number, side: Side): number[] {
    const out: number[] = [];
    for (const u of this.state.units) {
      if (!u.alive || u.side === side) continue;
      if (this.queryMoves(u.id).some((o) => o.to.x === x && o.to.y === y)) out.push(u.id);
    }
    return out;
  }

  /** One blow's worth of damage on a piece, with the hit and the death it may cause. */
  private hurt(u: Unit, dmg: number, events: SimEvent[]): void {
    const killed = u.hp <= dmg;
    u.hp = Math.max(0, u.hp - dmg);
    events.push({ t: 'hit', unitId: 0, targetId: u.id, amount: dmg, at: { x: u.x, y: u.y }, killed });
    if (!killed) return;
    u.alive = false;
    u.hp = 0;
    events.push({ t: 'death', unitId: u.id, kind: u.kind, side: u.side, at: { x: u.x, y: u.y } });
  }

  /**
   * The landing: every enemy beside the boss takes a point of the quake, and a survivor is thrown
   * outwards. Beside the rail that throw is the sea, so a stomp near the edge can clear a whole rank.
   */
  private quake(boss: Unit, events: SimEvent[]): void {
    const dmg = Math.max(1, Math.floor(boss.atk / 2));
    for (const [dx, dy] of KING_DIRS) {
      const foe = this.occupied(boss.x + dx, boss.y + dy);
      if (!foe || foe.side === boss.side) continue;
      this.hurt(foe, dmg, events);
      if (foe.alive) this.shove(foe, dx, dy, 1, events);
    }
  }

  /**
   * Rain on the road: a finished walk can slip, and the piece carries one square further the way it
   * was going — straight on, or one of the two squares beside it on the same heading. The roll is
   * built from the board, the turn and the piece, so a check can repeat it. Standing water is not a
   * chance: a piece that lands in a puddle always slides on through, straight ahead.
   */
  private slip(u: Unit, from: Coord, path: Coord[], events: SimEvent[]): void {
    const last = path[path.length - 1];
    const prev = path.length > 1 ? path[path.length - 2] : from;
    const dx = Math.sign(last.x - prev.x);
    const dy = Math.sign(last.y - prev.y);
    if (!dx && !dy) return;
    const puddle = !!this.tile(u.x, u.y)?.puddle;
    if (!puddle && this.roll(u.id, path.length) > 0.4) return;
    // The road the piece is on, and the two ways beside it: forward, forward-left, forward-right.
    const ways: [number, number][] = [[dx, dy]];
    if (!dx) ways.push([1, dy], [-1, dy]);
    else if (!dy) ways.push([dx, 1], [dx, -1]);
    else ways.push([dx, 0], [0, dy]);
    const open = ways.filter(([kx, ky]) => {
      const nx = u.x + kx;
      const ny = u.y + ky;
      return !!this.tile(nx, ny) && this.isWalkable(nx, ny) && !this.occupied(nx, ny);
    });
    if (!open.length) return;
    // A puddle carries the piece straight on; a wet tile picks one of the open ways.
    const way = puddle ? open[0] : open[Math.floor(this.roll(u.id + 7, path.length) * open.length)];
    const nx = u.x + way[0];
    const ny = u.y + way[1];
    u.x = nx;
    u.y = ny;
    events.push({ t: 'slip', unitId: u.id, at: { x: nx, y: ny } });
    log('slip', u.kind, nx, ny, puddle ? '(puddle)' : '');
  }

  /**
   * The sea takes what is not on the deck. Any piece standing on the water, the void or a rail is
   * gone, whatever put it there: a shove, a slide, a spawn. Walking never reaches these squares.
   */
  private seaSweep(events: SimEvent[]): void {
    if (this.def.floor !== 'deck') return;
    for (const u of [...this.state.units]) {
      if (!u.alive) continue;
      const t = this.tile(u.x, u.y);
      if (!t || t.terrain === 'water' || t.terrain === 'void' || !this.isWalkable(u.x, u.y)) this.drown(u, events);
    }
  }

  /**
   * The meteor shower's own clock, in real milliseconds. It is not the turn: the sky keeps falling
   * while the player thinks, and a volley lands whether or not a piece moved. A rock hangs over its
   * square for a moment first, so the danger can be seen and walked out of.
   */
  update(dt: number): SimEvent[] {
    const st = this.state;
    const events: SimEvent[] = [];
    if (this.def.weather !== 'meteor' || st.mode !== 'kingdoms' || st.status !== 'playing') return events;
    if (!(dt > 0)) return events;
    for (const f of [...st.falling]) {
      f.left -= dt;
      if (f.left > 0) continue;
      st.falling = st.falling.filter((o) => o !== f);
      const occ = this.occupied(f.x, f.y);
      if (occ) this.hurt(occ, METEOR_DMG, events);
      // A rock this size is not tidy: the squares beside it take a share of the blow too.
      for (const [dx, dy] of KING_DIRS) {
        if (dx && dy) continue;
        const near = this.occupied(f.x + dx, f.y + dy);
        if (near) this.hurt(near, METEOR_SPLASH, events);
      }
      events.push({ t: 'fall', at: { x: f.x, y: f.y }, amount: METEOR_DMG });
      this.checkStatus(events);
      if (st.status !== 'playing') return events;
    }
    st.nextFall -= dt;
    if (st.nextFall <= 0) {
      this.dropMeteors();
      st.nextFall += METEOR_GAP;
    }
    return events;
  }

  /**
   * One rock leaves the sky over the ground the army is crossing. It is aimed by the board and the
   * volley count — never by the turn alone, or a player who stands still would see the sky land on
   * the same square for ever — so a check can still repeat a volley. The gate is never a target.
   */
  private dropMeteors(): void {
    const st = this.state;
    st.volleys++;
    const army = st.units.filter((u) => u.alive && u.side === 'white');
    let spot: Coord | null = null;
    for (let tries = 0; tries < 40 && !spot; tries++) {
      const seed = st.volleys * 977 + tries * 13;
      // Every other rock falls near the army, and the rest fall anywhere on the field, so the sky is
      // never a private storm over your own pieces and never the same square twice in a row.
      const near = st.volleys % 2 === 1;
      const base = near && army.length ? army[Math.floor(this.roll(seed, 3) * army.length)] : null;
      const spread = near ? 7 : Math.max(st.w, st.h) + 2;
      const half = Math.floor(spread / 2);
      const x = Math.min(st.w - 1, Math.max(0, (base?.x ?? Math.floor(st.w / 2)) + Math.floor(this.roll(seed, 5) * spread) - half));
      const y = Math.min(st.h - 1, Math.max(0, (base?.y ?? Math.floor(st.h / 2)) + Math.floor(this.roll(seed, 11) * spread) - half));
      if (this.def.escape && this.def.escape.x === x && this.def.escape.y === y) continue;
      if (st.falling.some((f) => f.x === x && f.y === y)) continue;
      // The rock hits open ground, never a piece and never the rim of the board, so the mark the
      // sky leaves is on the field where the army can see it and step around it.
      if (x < 1 || y < 1 || x > st.w - 2 || y > st.h - 2) continue;
      if (this.occupied(x, y) || !this.isWalkable(x, y)) continue;
      spot = { x, y };
    }
    if (!spot) return;
    const f: Falling = { x: spot.x, y: spot.y, left: METEOR_WARN, total: METEOR_WARN };
    st.falling.push(f);
  }

  private checkStatus(events: SimEvent[]): void {
    const st = this.state;
    if (st.status !== 'playing') return;
    // A run that is won at a square, not by a killing: the escape rune is the goal.
    if (st.mode === 'kingdoms' && this.def.escape) {
      const own = this.king('white');
      if (!own) {
        st.status = 'lost';
        events.push({ t: 'status', status: 'lost' });
      } else if (own.x === this.def.escape.x && own.y === this.def.escape.y) {
        st.status = 'won';
        events.push({ t: 'status', status: 'won' });
        log('escaped in', st.turnNo, 'turns');
      }
      return;
    }
    // The kings decide it, not whose turn it is: the enemy can take your king on its own turn. The
    // army with no king loses, and that is checked first: a blow that takes both kings is a loss, not
    // a board that plays on for ever.
    const enemyKing = this.king('black');
    const ownKing = this.king('white');
    if (!ownKing) {
      st.status = 'lost';
      events.push({ t: 'status', status: 'lost' });
      log('lost in', st.turnNo, 'turns');
      return;
    }
    // A court with no king at all (a boss board, a horde) is won when the last of it falls, never
    // on the first frame: a board nobody stands on is not a victory, it is an empty board.
    if (!enemyKing) {
      const left = st.units.some((u) => u.alive && u.side === 'black');
      if (left) return;
      st.status = 'won';
      events.push({ t: 'status', status: 'won' });
      log('won in', st.turnNo, 'turns');
    }
  }

  private pushLog(text: string): void {
    this.state.log.push(text);
    if (this.state.log.length > 40) this.state.log.shift();
    log('log', text);
  }
}
