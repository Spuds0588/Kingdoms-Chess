import { BOARD, CHESS_FRAME, FLOOR_ART, FOE_ASSET, IMG, PIECE_ART, PROP_ART, ROAD_CELLS, chessKey, type AssetKey } from './assets';

/**
 * A neon colour for one step of the cycle: bright, full saturation, a step every 30 degrees. Step 0
 * is cyan, the rogue court's own colour, so the light starts where the court's badge is.
 */
const neonRgb = (step: number): [number, number, number] => {
  const h = ((180 + step * 30) % 360) / 30;
  const f = (n: number): number => {
    const k = (n + h) % 12;
    return Math.round(255 * (0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
};
import { isFoe, key, type Coord, type MoveOption, type PieceKind, type PropKind, type Side, type SimEvent, type Unit } from '../sim/types';
import type { World } from '../sim/world';

export interface ViewState {
  visualMode: 'chess' | 'kingdoms';
  selected: number | null;
  moves: MoveOption[];
  preview: MoveOption | null;
  hover: Coord | null;
  telegraph: Coord[] | null;
  dim: number;
  /** What the hovered move would do to the enemy under it. */
  previewHit: { x: number; y: number; dmg: number; lethal: boolean; push: Coord[] } | null;
  /** Enemy units that could hit the square the move ends on. */
  threats: number[];
}

interface Anim {
  path: Coord[];
  t: number;
  dur: number;
}

interface Ghost {
  kind: PieceKind;
  side: Side;
  x: number;
  y: number;
  t: number;
  /** A court boss falls at its own size, never shrunk to a piece as it goes. */
  boss?: boolean;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  t: number;
  color: string;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** The crack, in ms: the board breaks into blocks, one beat of blocks, then the world rerezzes. */
const R_OUT = 760;
const R_HOLD = 200;
const R_IN = 900;
const R_ROWS = R_OUT + R_HOLD;
const R_ROWS_MS = 720;
/** The widest block of the derez, in CSS px. */
const DEREZ_MAX = 16;


export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private ox = 0;
  private oy = 0;
  cell = 64;
  private cellW = 64;
  private cellH = 64;
  /** Camera top-left in screen px, before clamping. */
  private camX = 0;
  private camY = 0;
  private focusTile = { x: 3.5, y: 10 };
  private lastMode = '';
  /** Where the camera is going. The camera eases toward it, never snaps. */
  private camTX = 0;
  private camTY = 0;
  /** The very first framing has nothing to ease from, so it is drawn straight. */
  private launched = false;
  private mini = { x: 0, y: 0, w: 0, h: 0 };
  /** Clear strip at the bottom of the field, where the turn buttons live. */
  private band = 0;
  /** Player pinch zoom: multiplies the tile size the screen chose. */
  private zoom = 1;
  /** The last chess frame, kept so it can fall away when the board cracks. */
  private snap: HTMLCanvasElement | null = null;
  /** The small frame the derez draws back up in blocks. */
  private low: HTMLCanvasElement | null = null;
  /** The crack: the board breaks into blocks, the field rerezzes out of them. */
  private revealMs = 0;
  private revealOn = false;
  /** From the first crack to the last frame of it, the camera is placed once and never drifts. */
  private crackHold = false;
  /** The one place the crack keeps the camera, in screen px. */
  private holdX = 0;
  private holdY = 0;
  /** Screen pixels the pieces above your army are held back by during the row insert. */
  private rowDy = 0;
  /** Enemy courts that are not black: the white art, tinted once per kingdom and kept. */
  private tints = new Map<string, HTMLCanvasElement>();
  /** The rogue court's neon wireframes: one canvas per piece and step of the colour cycle. */
  private neon = new Map<PieceKind, HTMLCanvasElement[]>();
  /** Which step of the colour cycle is lit now. */
  private neonStep = 0;
  /** The mode and board size the framing was last chosen for. */
  private frameKey = '';
  /** The attract demo: a wider frame with no turn band and no minimap, because nobody plays it. */
  private demoFrame = false;
  /** A demo board from `?level=`: the whole board is framed, whatever its shape. */
  private fitBoard = false;
  /** The bottom edge of the field in screen px: a piece rising in is clipped there, from the ground. */
  private boardBottomY = 0;
  /** Ground the army has opened: fog never returns to it. */
  private explored = new Set<string>();
  private puffs: { x: number; y: number; t: number }[] = [];

  private pos = new Map<number, Coord>();
  private anim = new Map<number, Anim>();
  /** A piece that just arrived (a returned pawn): its age in ms, for the pop-in. */
  private spawns = new Map<number, number>();
  private ghosts: Ghost[] = [];
  private floats: FloatText[] = [];
  /** A small blast: ten 16 px frames, played once where a meteor landed. */
  private blasts: { x: number; y: number; t: number }[] = [];
  /** A piece thrown over the side: the splash the sea makes as it goes under. */
  private splashes: { x: number; y: number; t: number }[] = [];
  /** Visuals held back a moment, so a boss's blow lands when its leap lands. */
  private pending: { left: number; run: () => void }[] = [];
  /** The deck shaking where a boss lands. */
  private shocks: { x: number; y: number; t: number }[] = [];
  /** A boss in the air: its age in ms, so the leap is an arc and not a slide. */
  private jumps = new Map<number, number>();
  private shake = 0;
  /** The pause menu can turn the screen shake off. */
  private shakeOn = true;
  private flash = 0;
  private glitch = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    // Measure the canvas box, not the window: the canvas fills the screen with CSS, so its box is
    // exactly the area the HUD sits over. A measuring mistake here leaves a dead strip on a phone.
    this.w = this.canvas.clientWidth || Math.round(window.innerWidth);
    this.h = this.canvas.clientHeight || Math.round(window.innerHeight);
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    console.log('[KC:RENDER] canvas', this.w, this.h, 'dpr', this.dpr);
  }

  private layout(world: World): void {
    const chess = world.state.mode === 'chess';
    // A phone gives the board the whole screen; a desktop leaves room for the frame.
    const narrow = this.w < 720;
    // A tall screen is a phone in the hand: it trades tiles for a finger-sized tap target.
    const phone = this.h > this.w + 80;
    if (chess) {
      // The boring board fits the screen; its squares are 48x40, so keep that ratio.
      const availW = this.w - (narrow ? 28 : 110);
      const availH = this.h - (narrow ? 96 : 150);
      this.cellW = Math.max(30, Math.floor(Math.min(availW / 8, (availH * 1.2) / 8)));
      this.cellH = Math.round(this.cellW / 1.2);
    } else {
      // The field stays zoomed in. A phone starts closer, so a piece is a finger wide.
      // A demo board is framed to fit the whole board on the screen, whatever its shape: a wide
      // deck and a tall field both get the size their own rows and columns ask for.
      const fit = this.demoFrame || this.fitBoard;
      const z = fit
        ? Math.floor(Math.min(this.w / world.state.w, (this.h - (this.demoFrame ? 32 : 150)) / world.state.h) / 4) * 4
        : Math.round(Math.min(this.w, this.h) / (phone ? 6 : 9) / 8) * 8;
      // A long board is scrolled, never squashed: a demo keeps a readable cell and lets the camera
      // travel, so a piece stays a thumb wide on a 22-row road and a 48-wide deck.
      this.cellW = this.cellH = fit ? clamp(z, phone ? 40 : 48, 72) : clamp(z, 56, 88);
    }
    // A pinch scales whatever the screen picked, on the board and on the field alike.
    this.cellW = clamp(Math.round(this.cellW * this.zoom), 28, 160);
    this.cellH = clamp(Math.round(this.cellH * this.zoom), 28, 160);
    this.cell = this.cellH;
    // The field keeps a clear strip at the bottom for the turn buttons, so no piece sits under them.
    // A demo used to spend that strip on the board; now that a long board scrolls, the strip is worth
    // more than the space, because a piece hidden under END TURN cannot be picked at all.
    // On a phone the turn buttons stack, so the strip is deeper there: a piece under END TURN can
    // be neither seen nor picked.
    this.band = chess ? 0 : Math.min(220, Math.round(this.h * (phone ? 0.24 : 0.17)));
    // A new stage frames the army once its own cell size and band are known. The reset that starts a
    // stage runs before this, still holding the chess board's geometry, and that framing put the back
    // rank under the turn buttons. A pinch is not a new stage, so it never re-frames.
    const frame = `${world.state.mode}|${world.state.w}x${world.state.h}`;
    if (frame !== this.frameKey) {
      this.frameKey = frame;
      this.focus(this.focusTile.x, this.focusTile.y);
    }
    const bw = world.state.w * this.cellW;
    const bh = world.state.h * this.cellH;
    const vh = this.h - this.band;
    // The camera may pull the board inside the screen by a margin. Without it the edge tile always
    // sits on the rim, where the minimap and the HUD cover it and a finger cannot reach it.
    const padX = Math.round(this.cellW * 2.4);
    const padY = Math.round(this.cellH * 1.2);
    const overX = bw > this.w;
    const overY = bh > vh;
    this.camTX = overX ? clamp(this.camTX, this.w - bw - padX, padX) : 0;
    this.camTY = overY ? clamp(this.camTY, vh - bh - padY, padY) : 0;
    this.camX = overX ? clamp(this.camX, this.w - bw - padX, padX) : 0;
    this.camY = overY ? clamp(this.camY, vh - bh - padY, padY) : 0;
    // The crack keeps the camera fixed: one place, held for the whole change of layer.
    if (this.crackHold) {
      this.holdX = overX ? clamp(this.holdX, this.w - bw - padX, padX) : 0;
      this.holdY = overY ? clamp(this.holdY, vh - bh - padY, padY) : 0;
      this.camX = this.holdX;
      this.camY = this.holdY;
    }
    this.ox = overX ? this.camX : (this.w - bw) / 2;
    // The boring board rides high, so its file labels stay clear of the turn buttons at the bottom right.
    this.oy = overY ? this.camY : (vh - bh) / 2 - (chess ? 26 : 0);
    // The HUD follows the field, not the window: on a wide screen the tools, the steps, the turn
    // buttons and the minimap stay by the board instead of drifting out to the screen edges. The
    // boring chess board keeps the plain screen edges, because its file labels run under the strip.
    const root = document.documentElement.style;
    const fieldLeft = chess ? '0px' : `${Math.max(0, Math.round(this.ox))}px`;
    const fieldRight = chess ? '0px' : `${Math.max(0, Math.round(this.w - this.ox - bw))}px`;
    if (root.getPropertyValue('--field-left') !== fieldLeft) root.setProperty('--field-left', fieldLeft);
    if (root.getPropertyValue('--field-right') !== fieldRight) root.setProperty('--field-right', fieldRight);

    // The crack never moves the camera: the board changes, the framing does not.
  }

  /** Keep the frame on screen now, so the crack can drop it away. */
  snapshot(): void {
    const c = this.snap ?? document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    c.getContext('2d')?.drawImage(this.canvas, 0, 0);
    this.snap = c;
  }

  /** The board cracks: the old frame breaks into blocks and the field rerezzes, one fixed framing. */
  startReveal(): void {
    this.revealMs = 0;
    this.revealOn = true;
    this.crackHold = true;
  }

  /**
   * The block size of the derez, in CSS px. It doubles away from a clear picture to a wall of
   * blocks, holds one beat, then halves back as the field resolves: the classic SNES swap.
   */
  derezBlock(): number {
    if (!this.revealOn) return 1;
    const t = this.revealMs;
    const steps = (p: number): number => 2 ** Math.round(clamp(p, 0, 1) * 4);
    if (t < R_OUT) return steps(t / R_OUT);
    if (t < R_OUT + R_HOLD) return DEREZ_MAX;
    if (t < R_OUT + R_HOLD + R_IN) return steps(1 - (t - R_OUT - R_HOLD) / R_IN);
    return 1;
  }

  /** 0..1 of the inserted rows opening between the two armies. */
  private revealRows(): number {
    return this.revealOn ? clamp((this.revealMs - R_ROWS) / R_ROWS_MS, 0, 1) : 1;
  }

  /** Rows the field gained when the board cracked. */
  private insertRows(world: World): number {
    const rev = world.def.reveal;
    return rev ? Math.max(0, rev.h - world.def.h) : 0;
  }

  /** Screen centre of a tile. Used by the QA harness only. */
  centerOf(x: number, y: number): { x: number; y: number } {
    return { x: this.sx(x + 0.5), y: this.sy(y + 0.5) };
  }

  cellAt(px: number, py: number, world: World): Coord | null {
    const x = Math.floor((px - this.ox) / this.cellW);
    const y = Math.floor((py - this.oy) / this.cellH);
    return x >= 0 && y >= 0 && x < world.state.w && y < world.state.h ? { x, y } : null;
  }

  /** New stage: everything is cloud again. */
  clearFog(): void {
    this.explored.clear();
    this.puffs = [];
  }

  /** The board tears apart. Used for the unexplained switch to the field. */
  setShake(on: boolean): void {
    this.shakeOn = on;
    if (!on) this.shake = 0;
  }

  /** The crack begins: the camera stops here, before the field exists, so the change never pans. */
  holdFrame(): void {
    this.crackHold = true;
    this.holdX = this.camX;
    this.holdY = this.camY;
  }

  /** Pinch zoom. The ground under the pinch point stays under it. */
  zoomBy(factor: number, mx = this.w / 2, my = this.h / 2): void {
    const f = clamp(factor, 0.5, 2);
    if (!Number.isFinite(f) || f === 1) return;
    const wx = (mx - this.ox) / this.cellW;
    const wy = (my - this.oy) / this.cellH;
    this.zoom = clamp(this.zoom * f, 0.5, 2.6);
    this.camX = mx - wx * this.cellW * f;
    this.camY = my - wy * this.cellH * f;
    this.camTX = this.camX;
    this.camTY = this.camY;
  }

  /** Drag the camera by a screen delta. */
  panBy(dx: number, dy: number): void {
    this.camX += dx;
    this.camY += dy;
    this.camTX = this.camX;
    this.camTY = this.camY;
  }

  /** Ease the camera to a tile, without a jump. */
  focus(x: number, y: number): void {
    this.camTX = this.w / 2 - (x + 0.5) * this.cellW;
    this.camTY = (this.h - this.band) / 2 - (y + 0.5) * this.cellH;
  }

  /** Camera for the QA harness: where the field is drawn right now. */
  cam(): { x: number; y: number; cell: number } {
    return { x: this.ox, y: this.oy, cell: this.cell };
  }

  /** How long a piece has been popping in, in ms, or undefined once it has settled. */
  spawnAge(id: number): number | undefined {
    return this.spawns.get(id);
  }

  /**
   * The attract demo shows the fight as a window on the game: wider framing, no band for the turn
   * buttons and no minimap. Call `reset` after, so the new cell size frames the board.
   */
  setDemoFrame(on: boolean): void {
    if (this.demoFrame === on) return;
    this.demoFrame = on;
    this.frameKey = '';
  }

  /** A one-rule demo board is framed whole, so the player sees the rule, not a corner of it. */
  setFitBoard(on: boolean): void {
    if (this.fitBoard === on) return;
    this.fitBoard = on;
    this.frameKey = '';
  }

  /** The minimap box in CSS px, so the HUD can be checked for overlap. */
  minimapRect(): { x: number; y: number; w: number; h: number } {
    return { ...this.mini };
  }

  /** Screen rect a piece is actually drawn in. */
  artRect(u: Unit): { x: number; y: number; w: number; h: number } {
    // `pos` only tracks the field, where drawUnit keeps it in step. On the chess board it would be
    // the square the piece left, so a click on that square would select it again instead of moving.
    const p = this.anim.has(u.id) ? this.pos.get(u.id) ?? { x: u.x, y: u.y } : { x: u.x, y: u.y };
    const size = this.cell * 1.05;
    const art = PIECE_ART[u.kind];
    const w = (size * art.w) / art.h;
    const foot = this.sy(p.y + 1) - this.cell * 0.06;
    // The bottom strip is the HUD's: a piece the band clips is not drawn or clicked there either.
    const top = foot - size;
    return { x: this.sx(p.x + 0.5) - w / 2, y: top, w, h: Math.max(0, Math.min(foot, this.h - this.band) - top) };
  }

  /** The piece under the cursor, judging by the sprite and not only by its tile. */
  unitAtPoint(px: number, py: number, world: World): Unit | null {
    let best: Unit | null = null;
    let bestD = Infinity;
    // A finger is wider than a chess piece, so the tap box is a little larger than the art.
    const pad = Math.max(4, this.cell * 0.12);
    for (const u of world.state.units) {
      if (!u.alive) continue;
      const r = this.artRect(u);
      if (px < r.x - pad || px > r.x + r.w + pad || py < r.y - pad || py > r.y + r.h + pad) continue;
      const d = Math.abs(px - (r.x + r.w / 2)) + Math.abs(py - (r.y + r.h * 0.8));
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  /** Ease the camera only if the tile sits outside the safe area of the screen. */
  ensureVisible(x: number, y: number): void {
    const cx = this.camTX + (x + 0.5) * this.cellW;
    const cy = this.camTY + (y + 0.5) * this.cellH;
    const padX = Math.min(this.w * 0.32, 260);
    const padY = Math.min((this.h - this.band) * 0.32, 220);
    if (cx < padX || cx > this.w - padX) this.camTX += this.w / 2 - cx;
    if (cy < padY || cy > this.h - this.band - padY) this.camTY += (this.h - this.band) / 2 - cy;
  }

  private sx(x: number): number {
    return this.ox + x * this.cellW;
  }

  private sy(y: number): number {
    return this.oy + y * this.cellH;
  }

  update(dt: number): void {
    // Smooth camera: exponential in real time, so 30 fps and 144 fps ease the same way.
    // A long frame (a stutter) is capped at 48 ms, and one frame never travels more than a
    // third of a tile, so no delta spike can ever become a one-frame jump.
    const step = Math.min(dt, 48);
    const k = 1 - Math.pow(0.5, step / 110);
    let dx = (this.camTX - this.camX) * k;
    let dy = (this.camTY - this.camY) * k;
    const cap = Math.min(32, Math.max(6, this.cell * 0.3 * (step / 16.7)));
    const len = Math.hypot(dx, dy);
    if (len > cap) {
      dx *= cap / len;
      dy *= cap / len;
    }
    this.camX += dx;
    this.camY += dy;
    for (const [id, a] of this.anim) {
      a.t += dt;
      if (a.t >= a.dur) this.anim.delete(id);
    }
    if (this.revealOn) {
      this.revealMs += dt;
      if (this.revealMs > 3200) {
        this.revealOn = false;
        this.crackHold = false;
        // The crack is over where it stood, so the camera needs no catch-up pan.
        this.camTX = this.holdX;
        this.camTY = this.holdY;
      }
    }
    for (const [id, t] of this.spawns) {
      const n = t + dt;
      if (n > 620) this.spawns.delete(id);
      else this.spawns.set(id, n);
    }
    for (const g of this.ghosts) g.t += dt;
    this.ghosts = this.ghosts.filter((g) => g.t < 620);
    for (const f of this.floats) f.t += dt;
    this.floats = this.floats.filter((f) => f.t < 900);
    for (const b of this.blasts) b.t += dt;
    this.blasts = this.blasts.filter((b) => b.t < 520);
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < 760);
    for (const s of this.shocks) s.t += dt;
    this.shocks = this.shocks.filter((s) => s.t < 520);
    for (const [id, t] of this.jumps) {
      const n = t + dt;
      if (n > 420) this.jumps.delete(id);
      else this.jumps.set(id, n);
    }
    // Visuals that waited for a leap land now.
    for (const p of this.pending) p.left -= dt;
    const due = this.pending.filter((p) => p.left <= 0);
    this.pending = this.pending.filter((p) => p.left > 0);
    for (const p of due) p.run();
    this.shake = Math.max(0, this.shake - dt * 0.045);
    this.flash = Math.max(0, this.flash - dt * 0.0022);
    this.glitch = Math.max(0, this.glitch - dt * 0.0012);
  }

  /** Feed sim events to the view. Returns how long the caller should wait before the next action. */
  play(world: World, events: SimEvent[]): number {
    let start = 0;
    let end = 0;
    // A boss's blow is its landing. From the leap until the next move the blow waits for the arc, so
    // the deck never shakes while the rook is still in the air.
    let leap = 0;
    const later = (run: () => void): void => {
      if (leap > 0) this.pending.push({ left: leap, run });
      else run();
    };
    for (const e of events) {
      if (e.t === 'move') {
        leap = 0;
        const from = this.pos.get(e.unitId) ?? e.path[e.path.length - 1];
        const dur = Math.max(120, 80 * e.path.length);
        this.anim.set(e.unitId, { path: [from, ...e.path.map((c) => ({ ...c }))], t: 0, dur });
        start += dur * 0.75;
        end = Math.max(end, start + dur * 0.25 + 90);
      } else if (e.t === 'hit') {
        later(() => {
          const u = world.unit(e.targetId);
          this.floats.push({ text: `-${e.amount}`, x: e.at.x + 0.5, y: e.at.y + 0.1, t: 0, color: '#ffd9a0' });
          this.shake = Math.max(this.shake, 6);
          this.flash = Math.max(this.flash, 0.25);
          if (u) this.anim.delete(u.id);
        });
        start += 190;
        end = Math.max(end, start);
      } else if (e.t === 'spawn') {
        // A piece that walks back in pops up: a soft flash, then the sprite settles.
        this.spawns.set(e.unitId, 0);
        this.floats.push({ text: '+', x: e.at.x + 0.5, y: e.at.y + 0.2, t: 0, color: '#f2efe6' });
        start += 240;
        end = Math.max(end, start + 240);
      } else if (e.t === 'death') {
        later(() => {
          this.ghosts.push({ kind: e.kind, side: e.side, x: e.at.x, y: e.at.y, t: 0, boss: !!world.unit(e.unitId)?.boss });
          this.pos.delete(e.unitId);
          this.shake = Math.max(this.shake, 5);
        });
        start += 150;
        end = Math.max(end, start);
      } else if (e.t === 'hazard') {
        this.floats.push({ text: `-${e.amount}`, x: e.at.x + 0.5, y: e.at.y + 0.1, t: 0, color: '#ff8a6a' });
        this.shake = Math.max(this.shake, 5);
        start += 240;
        end = Math.max(end, start);
      } else if (e.t === 'fall') {
        this.blasts.push({ x: e.at.x, y: e.at.y, t: 0 });
        this.shake = Math.max(this.shake, 10);
        this.flash = Math.max(this.flash, 0.2);
        start += 200;
        end = Math.max(end, start);
      } else if (e.t === 'drown') {
        later(() => {
          this.splashes.push({ x: e.at.x, y: e.at.y, t: 0 });
          this.floats.push({ text: 'OVERBOARD', x: e.at.x + 0.5, y: e.at.y + 0.1, t: 0, color: '#a8d7f0' });
          this.pos.delete(e.unitId);
          this.shake = Math.max(this.shake, 6);
        });
        start += 220;
        end = Math.max(end, start + 140);
      } else if (e.t === 'gate') {
        this.floats.push({ text: `+${e.points}`, x: e.at.x + 0.5, y: e.at.y + 0.2, t: 0, color: '#f4d97a' });
        if (e.inside) {
          this.pos.delete(e.unitId);
          this.anim.delete(e.unitId);
        }
        start += 200;
        end = Math.max(end, start);
      } else if (e.t === 'stomp') {
        // The leap starts now; the deck answers when the rook comes down.
        this.jumps.set(e.unitId, 0);
        leap = 380;
        this.pending.push({
          left: leap,
          run: () => {
            this.shocks.push({ x: e.at.x, y: e.at.y, t: 0 });
            this.shake = Math.max(this.shake, 16);
            this.flash = Math.max(this.flash, 0.16);
          },
        });
        start += 280;
        end = Math.max(end, start);
      } else if (e.t === 'slip') {
        this.floats.push({ text: 'SLIP', x: e.at.x + 0.5, y: e.at.y + 0.2, t: 0, color: '#9fd0ff' });
        start += 150;
        end = Math.max(end, start);
      } else if (e.t === 'reveal') {
        this.glitch = 1;
        this.shake = 12;
        this.flash = 0.8;
        end = Math.max(end, 260);
      }
    }
    return Math.max(140, end);
  }

  /** Snap every unit to its sim position (stage start, retry). */
  reset(world: World): void {
    this.revealOn = false;
    this.revealMs = 0;
    // A reset on the field is part of the crack, so the held framing stays. A reset on the chess
    // board is a new stage, and the camera is free again.
    if (world.state.mode === 'chess') {
      this.crackHold = false;
      this.holdX = 0;
      this.holdY = 0;
    }
    this.pos.clear();
    this.anim.clear();
    this.ghosts = [];
    this.floats = [];
    this.blasts = [];
    this.splashes = [];
    this.shocks = [];
    this.pending = [];
    this.jumps.clear();
    this.puffs = [];
    this.spawns.clear();
    for (const u of world.state.units) this.pos.set(u.id, { x: u.x, y: u.y });
    const mine = world.state.units.filter((u) => u.alive && u.side === 'white');
    if (mine.length) {
      this.focusTile = { x: mine.reduce((s, u) => s + u.x, 0) / mine.length, y: mine.reduce((s, u) => s + u.y, 0) / mine.length };
      // Ease into the new framing; only the very first one is placed straight.
      this.focus(this.focusTile.x, this.focusTile.y);
      if (!this.launched) {
        this.camX = this.camTX;
        this.camY = this.camTY;
        this.launched = true;
      }
    }
  }

  draw(world: World, view: ViewState, now: number): void {
    const ctx = this.ctx;
    // The rogue court cycles its colour: one step of twelve every 130 ms, so the light rolls round.
    this.neonStep = Math.floor(now / 130) % 12;
    // The field exists in the sim a beat before the view shows it: the crack has begun, so the
    // camera stops where it stands and never drifts while the board fades away and the field in.
    if (world.state.mode === 'kingdoms' && view.visualMode === 'chess' && !this.crackHold) {
      this.crackHold = true;
      this.holdX = this.camX;
      this.holdY = this.camY;
    }
    if (view.visualMode !== this.lastMode) {
      // Chess and field have different cell sizes, so reframe with the new cell size and ease there.
      this.lastMode = view.visualMode;
      this.focus(this.focusTile.x, this.focusTile.y);
      // The crack shows the new field at one fixed framing: take it now and keep it.
      if (this.crackHold) {
        this.holdX = this.camTX;
        this.holdY = this.camTY;
      }
    }
    this.layout(world);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = view.visualMode === 'chess' ? '#7e7869' : world.def.sky;
    ctx.fillRect(0, 0, this.w, this.h);
    if (view.visualMode === 'kingdoms') this.drawBackdrop(world, now);
    // Rows open in the middle: the black court and its ground start right above your army, then
    // lift away as the new rows come in under them.
    this.rowDy = (1 - this.revealRows()) * this.insertRows(world) * this.cell;

    ctx.save();
    if (this.shakeOn && this.shake > 0.2) ctx.translate(Math.sin(now * 0.09) * this.shake, Math.cos(now * 0.13) * this.shake * 0.6);

    if (view.visualMode === 'chess') this.drawChess(world, view, now);
    else {
      // The bottom strip belongs to the turn buttons: no piece is ever drawn under them, even
      // while the camera is still easing into place.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, this.w, this.h - this.band);
      ctx.clip();
      this.drawKingdoms(world, view, now);
      ctx.restore();
    }
    ctx.restore();

    // The old chess frame sits over the field while the dark fade takes it out of sight. Drawn
    // after the field, because the field is what is underneath it.
    if (view.visualMode === 'kingdoms' && this.revealOn && this.snap && this.revealMs < R_OUT + R_HOLD) {
      ctx.drawImage(this.snap, 0, 0, this.w, this.h);
    }
    if (view.dim > 0) {
      ctx.fillStyle = `rgba(6,5,4,${view.dim * 0.66})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255,248,226,${Math.min(0.7, this.flash)})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (this.glitch > 0.05) this.drawGlitch(now);
    this.drawVignette(view.visualMode === 'chess');
    this.derezPass();
  }

  /**
   * The derez itself: the frame is shrunk to a few blocks and drawn back up without smoothing, so
   * the picture breaks into squares and then forms again. One frame of work, two draw calls.
   */
  private derezPass(): void {
    const block = this.derezBlock();
    if (block < 2) return;
    const canvas = this.canvas;
    const step = block * this.dpr;
    const sw = Math.max(1, Math.round(canvas.width / step));
    const sh = Math.max(1, Math.round(canvas.height / step));
    const low = this.low ?? document.createElement('canvas');
    this.low = low;
    if (low.width !== sw || low.height !== sh) {
      low.width = sw;
      low.height = sh;
    }
    const lctx = low.getContext('2d');
    if (!lctx) return;
    // Averaging keeps the block colour honest; drawing back without smoothing keeps the edges hard.
    lctx.imageSmoothingEnabled = true;
    lctx.clearRect(0, 0, sw, sh);
    lctx.drawImage(canvas, 0, 0, sw, sh);
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(low, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  private drawBackdrop(world: World, now: number): void {
    void world;
    void now;
  }

  private drawVignette(boring: boolean): void {
    void boring;
  }

  private drawGlitch(now: number): void {
    const ctx = this.ctx;
    const ctx2 = this.ctx;
    for (let i = 0; i < 6; i++) {
      const sy = Math.floor(((i * 137 + now * 0.05) % this.h) / 8) * 8;
      const sh = 8 + ((i * 13) % 40);
      const off = ((i % 2 === 0 ? 1 : -1) * (8 + (i * 7) % 26) * this.glitch) | 0;
      ctx2.globalAlpha = 0.8;
      ctx2.drawImage(this.canvas, 0, sy * this.dpr, this.canvas.width, sh * this.dpr, off, sy, this.w, sh);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- the boring chess program ----------

  private drawChess(world: World, view: ViewState, now: number): void {
    const ctx = this.ctx;
    const board = IMG.board;
    if (board) ctx.drawImage(board, BOARD.x, BOARD.y, BOARD.w, BOARD.h, this.ox, this.oy, 8 * this.cellW, 8 * this.cellH);
    else
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#2b2b2b' : '#e8e4d8';
          ctx.fillRect(this.sx(x), this.sy(y), this.cellW, this.cellH);
        }

    // Coordinates, small and dry, like the original program.
    ctx.fillStyle = 'rgba(30,28,24,0.85)';
    ctx.font = `${Math.max(9, Math.floor(this.cellH * 0.2))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let x = 0; x < 8; x++) ctx.fillText('abcdefgh'[x], this.sx(x + 0.5), this.sy(8) + this.cellH * 0.35);
    ctx.textAlign = 'right';
    for (let y = 0; y < 8; y++) ctx.fillText(String(8 - y), this.sx(0) - this.cellW * 0.16, this.sy(y + 0.5));

    // Same boxes and dots as the field: one language for both boards.
    this.drawHints(world, view, now);

    for (const u of world.state.units) {
      if (!u.alive) continue;
      this.drawChessPiece(u, u.id === view.selected, now, world.def.kingdom?.color);
    }
  }

  /**
   * The rogue court is a neon wireframe: the dark strokes of the white art are kept and lit, and the
   * body is left clear so the grid shows through. Twelve copies, one a step of the colour cycle, are
   * built in one pass when the board first asks for them.
   */
  private buildNeon(): void {
    if (this.neon.size) return;
    const steps = 12;
    for (const kind of Object.keys(CHESS_FRAME) as PieceKind[]) {
      const img = IMG[chessKey(kind)];
      if (!img) continue;
      const w = 48;
      const h = img.height;
      const src = document.createElement('canvas');
      src.width = w;
      src.height = h;
      const sg = src.getContext('2d');
      if (!sg) continue;
      sg.imageSmoothingEnabled = false;
      sg.drawImage(img, 0, 0, w, h, 0, 0, w, h);
      const px = sg.getImageData(0, 0, w, h).data;
      const stroke = new Uint8Array(w * h);
      const ring = new Uint8Array(w * h);
      const halo = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        if (px[i * 4 + 3] < 40) continue;
        const lum = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
        if (lum < 120) stroke[i] = 1;
      }
      // One ring thickens the stroke so it reads at a phone tile size; the next is the glow.
      const grow = (from: Uint8Array, into: Uint8Array): void => {
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (from[i]) continue;
            const edge = (x > 0 && from[i - 1]) || (x < w - 1 && from[i + 1]) || (y > 0 && from[i - w]) || (y < h - 1 && from[i + w]);
            if (edge) into[i] = 1;
          }
        }
      };
      grow(stroke, ring);
      grow(ring, halo);
      const frames: HTMLCanvasElement[] = [];
      for (let s = 0; s < steps; s++) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');
        if (!g) continue;
        const data = g.createImageData(w, h);
        const [r, gr, b] = neonRgb(s);
        for (let i = 0; i < w * h; i++) {
          const lit = stroke[i] ? 255 : ring[i] ? 235 : halo[i] ? 80 : 0;
          if (!lit) continue;
          data.data[i * 4] = r;
          data.data[i * 4 + 1] = gr;
          data.data[i * 4 + 2] = b;
          data.data[i * 4 + 3] = lit;
        }
        g.putImageData(data, 0, 0);
        frames.push(c);
      }
      this.neon.set(kind, frames);
    }
  }

  /**
   * The sprite for a piece. White is the white frame, black is the black frame, and a court with its
   * own colour is the white frame multiplied by that colour, alpha kept.
   */
  private art(kind: PieceKind, side: Side, color?: string, neon = false): { img: CanvasImageSource; x: number } | null {
    // The court's other board pieces have art of their own, one 48 px frame each.
    if (isFoe(kind)) {
      const foeImg = IMG[FOE_ASSET[kind]];
      return foeImg ? { img: foeImg, x: 0 } : null;
    }
    const img = IMG[chessKey(kind)];
    if (!img) return null;
    if (neon && side !== 'white') {
      this.buildNeon();
      const frames = this.neon.get(kind);
      if (frames?.length) return { img: frames[this.neonStep % frames.length], x: 0 };
    }
    if (side === 'white' || !color) return { img, x: side === 'white' ? 0 : 48 };
    const k = `${kind}|${color}`;
    let c = this.tints.get(k);
    if (!c) {
      c = document.createElement('canvas');
      c.width = 48;
      c.height = img.height;
      const g = c.getContext('2d');
      if (!g) return { img, x: 48 };
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, 48, img.height, 0, 0, 48, img.height);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = color;
      g.fillRect(0, 0, 48, img.height);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(img, 0, 0, 48, img.height, 0, 0, 48, img.height);
      g.globalCompositeOperation = 'source-over';
      this.tints.set(k, c);
    }
    return { img: c, x: 0 };
  }

  /** Every mark, ring and badge in the game is a sprite from the packs. */
  private drawSprite(k: AssetKey, cx: number, cy: number, size: number, alpha = 1, frame = 0, frames = 1): void {
    const img = IMG[k];
    if (!img) return;
    const fw = img.width / frames;
    const h = size;
    const w = (size * fw) / img.height;
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, frame * fw, 0, fw, img.height, cx - w / 2, cy - h / 2, w, h);
    ctx.globalAlpha = 1;
  }

  /** Draws the measured art box, centred on the square and standing on its bottom edge. */
  private drawChessPiece(u: Unit, selected: boolean, now: number, color?: string, neon = false): void {
    const ctx = this.ctx;
    const sprite = this.art(u.kind, u.side, color, neon);
    if (!sprite) return;
    const art = PIECE_ART[u.kind];
    const lift = selected ? Math.sin(now * 0.006) * 3 + 5 : 0;
    const h = this.cellH * (selected ? 1.26 : 1.16);
    const w = (h * art.w) / art.h;
    const cx = this.sx(u.x + 0.5);
    const by = this.sy(u.y + 1) - this.cellH * 0.03 - lift;
    ctx.drawImage(sprite.img, sprite.x + art.x, art.y, art.w, art.h, cx - w / 2, by - h, w, h);
  }

  // ---------- the kingdoms ----------

  private drawKingdoms(world: World, view: ViewState, now: number): void {
    const ctx = this.ctx;
    const w = world.state.w;
    const h = world.state.h;
    const bx = this.ox;
    const by = this.oy;
    const bw = w * this.cell;
    const bh = h * this.cell;

    void bx;
    void by;
    void bw;
    void bh;
    this.boardBottomY = this.sy(h);

    // Ground that stays goes down first. The rows the board grew go on top, held back by `rowDy`
    // while they wait, so they can lift away from your army as the rows open.
    const ins = this.insertRows(world);
    const rowDy = this.rowDy;
    for (let y = ins; y < h; y++) for (let x = 0; x < w; x++) this.drawTile(world, x, y, 0, now);
    if (ins > 0) {
      for (let y = 0; y < ins; y++) for (let x = 0; x < w; x++) this.drawTile(world, x, y, rowDy, now);
      // The new ground is lit while it comes in, so the rows that were inserted can be seen.
      const lit = 0.16 * (1 - this.revealRows());
      if (lit > 0.01) {
        ctx.fillStyle = `rgba(240,233,208,${lit})`;
        ctx.fillRect(this.sx(0), this.sy(0) + rowDy, w * this.cell, ins * this.cell);
      }
    }

    // Standing water goes down after the whole board, so a pool that spills past its own cell is not
    // painted over by the tile beside it: a cut pool edge reads as a bug, not as water.
    if (world.def.floor !== 'grid' && world.def.floor !== 'deck') {
      for (let y = ins; y < h; y++) for (let x = 0; x < w; x++) this.drawPuddle(world, x, y, 0);
      if (ins > 0) for (let y = 0; y < ins; y++) for (let x = 0; x < w; x++) this.drawPuddle(world, x, y, rowDy);
      // The water bands go on after every cell is down: the shelf and its foam belong to the sea, so
      // a land tile can never paint over the edge of them.
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.drawCoast(world, x, y);
    }

    // Path breadcrumbs.
    if (view.preview) {
      const p = view.preview.path;
      for (let i = 0; i < p.length - 1; i++) {
        const c = p[i];
        ctx.fillStyle = `rgba(224,179,76,${0.2 + (i / p.length) * 0.22})`;
        const s = this.cell * 0.2;
        ctx.fillRect(this.sx(c.x + 0.5) - s / 2, this.sy(c.y + 0.5) - s / 2, s, s);
      }
    }

    // Fog hides ground the army has not opened. Explored ground stays explored, so an enemy that
    // walks back over old ground stays visible. It goes down before the props, so a tree in the cloud
    // stays hidden with the ground it stands on.
    const fogged = !!world.def.fog && world.state.mode === 'kingdoms';
    const fog = fogged ? world.visible() : null;
    if (fog) this.drawFog(world, fog, now);
    this.drawHints(world, view, now);

    // Ground props and living pieces take one order: what stands lower covers what stands behind it,
    // so a tree canopy hides the piece under it and a piece in front of the trunk covers the trunk.
    // The row insert: the pieces on the new rows ride their ground back, then up into place.
    const hidden = (u: Unit): boolean => fogged && u.side !== 'white' && !this.explored.has(key(u.x, u.y));
    const court = world.def.kingdom?.color;
    type DrawItem = { y: number; x?: number; prop?: PropKind; unit?: Unit };
    const items: DrawItem[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = world.tile(x, y);
        if (!t?.prop || (fogged && !this.explored.has(key(x, y)))) continue;
        items.push({ y, x, prop: t.prop });
      }
    }
    for (const u of world.state.units) if (u.alive && !hidden(u)) items.push({ y: this.drawPos(u).y, unit: u });
    items.sort((a, b) => a.y - b.y || (a.prop ? -1 : 1));
    for (const it of items) {
      if (it.prop !== undefined && it.x !== undefined) {
        this.drawProp(it.prop, it.x, it.y, now, it.y < ins ? rowDy : 0);
        continue;
      }
      const u = it.unit;
      if (!u) continue;
      const looked = u.id === view.selected || (!!view.hover && view.hover.x === u.x && view.hover.y === u.y);
      this.drawUnit(u, now, looked, u.y < ins ? rowDy : 0, court, !!world.def.glitch);
    }

    this.drawThreats(world, view, fogged ? this.explored : null, now);

    if (view.telegraph && view.telegraph.length > 1) this.drawTelegraph(view.telegraph, now);
    this.drawBlasts();
    this.drawOverboardFx();
    if (world.state.falling.length) this.drawFalling(world, now);
    if (world.def.weather === 'rain') this.drawRain(world, now);
    this.drawFloats();

    for (const g of this.ghosts) {
      const ctx2 = this.ctx;
      const a = 1 - g.t / 620;
      ctx2.globalAlpha = Math.max(0, a);
      const sprite = this.art(g.kind, g.side, court, !!world.def.glitch);
      const art = PIECE_ART[g.kind];
      const hgt = this.cell * (g.boss ? 2.3 : 1.05);
      const wid = (hgt * art.w) / art.h;
      if (sprite) ctx2.drawImage(sprite.img, sprite.x + art.x, art.y, art.w, art.h, this.sx(g.x + 0.5) - wid / 2, this.sy(g.y + 1) - hgt, wid, hgt);
      else ctx2.fillRect(this.sx(g.x + 0.5) - wid / 2, this.sy(g.y + 1) - hgt, wid, hgt);
      ctx2.globalAlpha = 1;
    }

    // The minimap draws last and always on top, so it reads the same over every piece. A demo board
    // is framed whole, so it needs no map of itself.
    if (!this.demoFrame && !this.fitBoard) this.drawMinimap(world);
  }

  /**
   * Fog of war: a bank of layered cloud sprites over the ground the army has not opened. Once a
   * tile is seen it stays seen, and its cloud puffs up and blows away for good.
   */
  private drawFog(world: World, seen: Set<string>, now: number): void {
    const ctx = this.ctx;
    const c = this.cell;
    for (const k of seen) {
      if (this.explored.has(k)) continue;
      this.explored.add(k);
      const [x, y] = k.split(',').map(Number);
      this.puffs.push({ x, y, t: now });
    }
    const hidden: Coord[] = [];
    for (let y = 0; y < world.state.h; y++) {
      for (let x = 0; x < world.state.w; x++) {
        if (!this.explored.has(key(x, y))) hidden.push({ x, y });
      }
    }
    const cloud = IMG.cloud;
    const cloud2 = IMG.cloud2 ?? cloud;
    if (!cloud) return;
    ctx.save();
    // Dark body under the cloud so no ground shows through the gaps.
    ctx.fillStyle = 'rgba(10,12,20,0.72)';
    for (const t of hidden) ctx.fillRect(this.sx(t.x), this.sy(t.y), c, c);
    for (let pass = 0; pass < 2; pass++) {
      const img = pass ? cloud2 : cloud;
      const size = c * (pass ? 2.7 : 2.2);
      const hh = (size * img.height) / img.width;
      ctx.globalAlpha = pass ? 0.55 : 0.95;
      for (const t of hidden) {
        const drift = Math.sin(now * 0.0006 + t.x * 0.8 + t.y * 1.9 + pass * 2) * c * 0.07;
        const shift = ((t.x * 7 + t.y * 5 + pass * 3) % 5) * c * 0.11;
        const cx = this.sx(t.x + 0.5) + drift + shift - c * 0.2;
        const cy = this.sy(t.y + 0.5) + Math.sin(now * 0.0009 + t.x + t.y * 2) * c * 0.03;
        ctx.drawImage(img, cx - size / 2, cy - hh / 2, size, hh);
      }
    }
    // First sight: the cloud lifts, drifts up and is gone.
    this.puffs = this.puffs.filter((p) => now - p.t < 750);
    for (const p of this.puffs) {
      const k = clamp((now - p.t) / 750, 0, 1);
      const size = c * 2.4;
      const hh = (size * cloud.height) / cloud.width;
      ctx.globalAlpha = (1 - k) * 0.95;
      ctx.drawImage(cloud, this.sx(p.x + 0.5) - size / 2, this.sy(p.y + 0.5) - hh / 2 - k * c * 1.4, size, hh);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /** Small map in the bottom left: where you are, what you have opened, what is still there. */
  private drawMinimap(world: World): void {
    const ctx = this.ctx;
    const w = world.state.w;
    const h = world.state.h;
    const tile = clamp(Math.round(110 / Math.max(w, h)), 7, 12);
    const bw = w * tile;
    const bh = h * tile;
    // A wide screen has room for the map at the bottom left, over the clear strip. A narrow one does
    // not, and the bottom of the field is where your army stands: it goes under the menu instead.
    const narrow = this.w < 700;
    // It sits at the field's own left edge, so on a wide screen it stays by the board.
    const x0 = narrow ? this.w - 14 - bw : clamp(Math.round(this.ox) + 14, 14, this.w - 14 - bw);
    const y0 = narrow ? 78 : this.h - this.band - 32 - bh;
    this.mini = { x: x0 - 5, y: y0 - 5, w: bw + 10, h: bh + 10 };
    ctx.save();
    ctx.fillStyle = 'rgba(8,9,14,0.62)';
    ctx.fillRect(x0 - 5, y0 - 5, bw + 10, bh + 10);
    ctx.strokeStyle = 'rgba(224,179,76,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 - 5, y0 - 5, bw + 10, bh + 10);
    // A stage without fog has nothing to hide on the map.
    const open = (x: number, y: number): boolean => !world.def.fog || this.explored.has(key(x, y));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!open(x, y)) {
          ctx.fillStyle = '#151822';
          ctx.fillRect(x0 + x * tile, y0 + y * tile, tile, tile);
          continue;
        }
        const t = world.tile(x, y);
        ctx.fillStyle = t?.hazard ? '#5a3340' : t?.terrain === 'dirt' ? '#6b4a3a' : t?.terrain === 'stone' ? '#4a4a55' : '#3f5236';
        ctx.fillRect(x0 + x * tile, y0 + y * tile, tile, tile);
      }
    }
    for (const u of world.state.units) {
      if (!u.alive) continue;
      const seen = u.side === 'white' || open(u.x, u.y);
      if (!seen) continue;
      ctx.fillStyle = u.side === 'white' ? '#f2e6c8' : world.def.kingdom?.color ?? '#d4564a';
      ctx.fillRect(x0 + u.x * tile + 1, y0 + u.y * tile + 1, tile - 2, tile - 2);
    }
    // Where the screen is looking, clipped to the map.
    ctx.beginPath();
    ctx.rect(x0, y0, bw, bh);
    ctx.clip();
    ctx.strokeStyle = 'rgba(232,224,205,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 - (this.ox / this.cell) * tile, y0 - (this.oy / this.cell) * tile, (this.w / this.cell) * tile, (this.h / this.cell) * tile);
    ctx.restore();
  }

  /** Red rings on the enemies that could answer the hovered move. */
  private drawThreats(world: World, view: ViewState, fog: Set<string> | null, now: number): void {
    if (!view.threats.length) return;
    const pulse = 0.5 + Math.sin(now * 0.009) * 0.3;
    for (const id of view.threats) {
      const u = world.unit(id);
      if (!u || !u.alive) continue;
      if (fog && !fog.has(key(u.x, u.y))) continue;
      const p = this.drawPos(u);
      const cx = this.sx(p.x + 0.5);
      const foot = this.sy(p.y + 1) - this.cell * 0.04;
      this.drawSprite('cell', cx, this.sy(p.y + 0.5), this.cell, pulse);
      this.drawAlert(cx, foot - this.cell * 1.12, this.cell * 0.42, pulse + 0.2);
    }
  }

  private drawAlert(cx: number, cy: number, s: number, alpha = 1): void {
    this.drawSprite('markWarn', cx, cy, s, alpha);
  }

  private drawSkull(cx: number, cy: number, s: number, alpha = 1): void {
    this.drawSprite('markSkull', cx, cy, s, alpha);
  }

  /**
   * A small blast where a meteor hit: ten 16 px frames of a tight burst, played once. The art is a
   * square a tile wide, so a rock that lands at the rim of the board is never cut off.
   */
  private drawBlasts(): void {
    const ctx = this.ctx;
    const img = IMG.blast;
    for (const b of this.blasts) {
      if (!img) continue;
      const frame = Math.min(9, Math.floor(b.t / 46));
      const a = 1 - Math.max(0, b.t - 420) / 100;
      const size = this.cell * 1.5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.drawImage(img, frame * 16, 0, 16, 16, this.sx(b.x + 0.5) - size / 2, this.sy(b.y + 0.75) - size * 0.62, size, size);
      ctx.restore();
    }
  }

  /**
   * A meteor on its way down. It falls almost straight down from above the field, burns on the way,
   * and is gone into the ground a moment later: no mark on the tile, no ring, no warning square.
   * The clock behind it is real time, so the rock is in the air before anybody moves.
   */
  private drawFalling(world: World, now: number): void {
    const ctx = this.ctx;
    const c = this.cell;
    const img = IMG.meteor;
    for (const f of world.state.falling) {
      const k = clamp(1 - f.left / f.total, 0, 1);
      // A hair off the vertical, and a little wander, so a bare sky still shows it coming.
      const cx = this.sx(f.x + 0.5) + c * 0.1 + Math.sin(now * 0.011 + f.x) * c * 0.03;
      const ground = this.sy(f.y + 1) - c * 0.04;
      const drop = (1 - k) * (1 - k) * c * 7;
      // Big enough that the burning rock, not the flame, is what the eye catches on the way down.
      const h = c * 2.4;
      const w = h * 0.5;
      const top = ground - drop - h;
      if (img) {
        // Three frames of a burning rock: 16 px wide, 32 tall, the flame trailing upward.
        const fw = img.width / 3;
        const frame = Math.floor(now / 90) % 3;
        ctx.drawImage(img, frame * fw, 0, fw, img.height, cx - w / 2, top, w, h);
      } else {
        ctx.fillStyle = '#d4622c';
        ctx.fillRect(cx - w / 2, top, w, h);
      }
    }
  }

  /** The sea, drawn under everything on a deck board: one seamless cell, scrolled as one tide. */
  private drawSea(px: number, py: number, now: number, world: World): void {
    const ctx = this.ctx;
    const c = this.cell;
    if (!IMG.water) {
      ctx.fillStyle = world.def.ground;
      ctx.fillRect(px, py, c, c);
      return;
    }
    const step = c / 16;
    const shift = Math.floor(now / 150) % 16;
    ctx.drawImage(IMG.water, 0, 0, 16, 16 - shift, px, py + shift * step, c, (16 - shift) * step);
    if (shift) ctx.drawImage(IMG.water, 0, 16 - shift, 16, shift, px, py, c, shift * step);
  }

  /** The splash a piece makes as it goes over the side, and the deck shaking under a boss. */
  private drawOverboardFx(): void {
    const ctx = this.ctx;
    const c = this.cell;
    const splash = IMG.rainSplash;
    for (const s of this.splashes) {
      const k = clamp(s.t / 760, 0, 1);
      if (splash) {
        // Eight frames of a droplet crown, thrown out around where the piece went in.
        const frame = Math.min(7, Math.floor(s.t / 85));
        const size = c * (1.1 + k * 0.9);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - k * 1.1);
        ctx.drawImage(splash, frame * 16, 0, 16, 16, this.sx(s.x + 0.5) - size / 2, this.sy(s.y + 0.75) - size * 0.55, size, size);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.strokeStyle = '#dff2ff';
      ctx.lineWidth = Math.max(1, c * 0.06 * (1 - k));
      ctx.beginPath();
      ctx.ellipse(this.sx(s.x + 0.5), this.sy(s.y + 0.7), c * (0.2 + k * 0.55), c * (0.1 + k * 0.28), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const s of this.shocks) {
      const k = clamp(s.t / 520, 0, 1);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = 'rgba(240,230,205,0.9)';
      ctx.lineWidth = Math.max(1, c * 0.09 * (1 - k));
      ctx.beginPath();
      ctx.arc(this.sx(s.x + 0.5), this.sy(s.y + 0.7), c * (0.3 + k * 1.5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Rain, drawn only over the board and never over the frame around it: sprite streaks that fall,
   * and drops that burst where they land. It is sparse on purpose — the field is what to watch.
   */
  private drawRain(world: World, now: number): void {
    const ctx = this.ctx;
    const c = this.cell;
    const w = world.state.w;
    const h = world.state.h;
    const x0 = this.sx(0);
    const y0 = this.sy(0);
    const bw = w * c;
    const bh = h * c;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, bw, bh);
    ctx.clip();
    ctx.fillStyle = 'rgba(30,52,78,0.14)';
    ctx.fillRect(x0, y0, bw, bh);
    const rain = IMG.rain;
    if (rain) {
      const fw = rain.width / 16;
      const frame = Math.floor(now / 70) % 16;
      const size = c * 0.95;
      // One drop cell for every sixth tile, each falling through its own offset, so the rain reads
      // as streaks that move and not as a pattern laid over the board.
      ctx.globalAlpha = 0.62;
      for (let ty = -1; ty < h + 1; ty++) {
        for (let tx = 0; tx < w; tx++) {
          if ((tx * 5 + ty * 7 + 3) % 6 !== 0) continue;
          const drop = (now * 0.32 + ty * 97 + tx * 41) % (size * 2.2);
          ctx.drawImage(rain, frame * fw, 0, fw, 16, this.sx(tx) - c * 0.12, this.sy(ty) + drop - size, size, size);
        }
      }
      ctx.globalAlpha = 1;
    }
    const splash = IMG.rainSplash;
    if (splash) {
      // Drops bursting on the ground and on the pieces: six at a time, a fresh lot every beat.
      const round = Math.floor(now / 620);
      const hash = (n: number): number => {
        let v = (n * 2654435761) >>> 0;
        v ^= v >>> 13;
        v = Math.imul(v, 1274126177) >>> 0;
        return (v & 0xffff) / 0xffff;
      };
      for (let i = 0; i < 4; i++) {
        const tx = Math.floor(hash(round * 31 + i * 17) * w);
        const ty = Math.floor(hash(round * 47 + i * 29) * h);
        const age = (now % 620) - i * 120;
        if (age < 0 || age > 480) continue;
        const frame = Math.min(7, Math.floor(age / 60));
        const size = c * 0.5;
        ctx.globalAlpha = Math.max(0, 0.85 - age / 620);
        ctx.drawImage(splash, frame * 16, 0, 16, 16, this.sx(tx + 0.5) - size / 2, this.sy(ty + 0.8) - size * 0.6, size, size);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private drawTile(world: World, x: number, y: number, dy: number, now: number): void {
    const ctx = this.ctx;
    const t = world.tile(x, y);
    if (!t) return;
    const px = this.sx(x);
    const py = this.sy(y) + dy;
    const c = this.cell;

    const s = t.seed;
    const floor = world.def.floor ?? 'meadow';
    // The rogue board: cyberspace, drawn from code, so every tile still carries a texture.
    if (floor === 'grid') {
      this.drawGrid(x, y, px, py, now, t.terrain === 'water' || t.terrain === 'void');
      if (t.hazard === 'spikes' && IMG.spikes) ctx.drawImage(IMG.spikes, (s % 2) * 16, 0, 16, 16, px, py, c, c);
      return;
    }
    // The deck: one whole ship, one 32 px tile to a cell. The sea goes down first, so the water
    // shows through the transparent corners the artist left around the bow and the stern. The tile
    // is cut from the ship image at the cell's own place in it, never placed at random.
    if (floor === 'deck') {
      this.drawSea(px, py, now, world);
      const deck = IMG.deck;
      // The deck image is the board: cell (0,0) of the board is tile (0,0) of the image.
      const tx = x;
      const ty = y;
      if (deck && tx >= 0 && ty >= 0 && (tx + 1) * 32 <= deck.width && (ty + 1) * 32 <= deck.height) {
        ctx.drawImage(deck, tx * 32, ty * 32, 32, 32, px, py, c, c);
      }
      return;
    }
    const set = FLOOR_ART[floor];
    // Beach: the coast pack's sand, laid on the ring of land that meets the sea. The grass does not
    // stop on a ruler line: on every side that holds grass, a ragged lip of the island's own grass
    // grows into the sand, so the two grounds meet in a broken edge.
    if (t.terrain === 'sand' && set.sand && IMG.beach) {
      const [fc, fr] = set.sand[s % set.sand.length];
      ctx.drawImage(IMG.beach, fc * 16, fr * 16, 16, 16, px, py, c, c);
      const verge = IMG.verge;
      if (verge) {
        const green = (dx: number, dy: number): number => (world.tile(x + dx, y + dy)?.terrain === 'grass' ? 1 : 0);
        const mask = green(-1, 0) | (green(0, -1) << 1) | (green(1, 0) << 2) | (green(0, 1) << 3);
        if (mask) ctx.drawImage(verge, (mask % 4) * 16, ((mask / 4) | 0) * 16, 16, 16, px, py, c, c);
      }
      return;
    }
    // Sea: SciGho's Water+ open water, one seamless cell, so the sea moves as one tide. A cell of sea
    // that touches land takes the shallow tile instead of the band: the coast reads deep water, then
    // a shelf, then foam, then the sand.
    if (t.terrain === 'water') {
      this.drawSea(px, py, now, world);
      return;
    }
    // A plank bridge over a channel: the sea under it, then the boards of the fleet's gangplank, cut
    // from the middle of that art so no kerb repeats across the bridge.
    if (t.terrain === 'plank') {
      this.drawSea(px, py, now, world);
      if (IMG.plank) ctx.drawImage(IMG.plank, 32, 96, 32, 32, px, py, c, c);
      return;
    }
    const carpet = t.terrain === 'dirt' && floor === 'throne' && IMG.floorCarpet;
    if (carpet) {
      ctx.drawImage(IMG.floorCarpet, (s % 5) * 16, 0, 16, 16, px, py, c, c);
    } else if (t.terrain === 'dirt' && set.road) {
      this.drawRoad(world, x, y, px, py);
    } else {
      const cells = t.terrain === 'dirt' ? set.dirt : t.terrain === 'stone' ? set.stone : set.grass;
      const [fc, fr] = cells[s % cells.length];
      // The rocky coast has a ground sheet of its own; every other floor cuts from TilesetFloor.
      const sheet = floor === 'rock' ? IMG.rock : IMG.floorTiles;
      if (sheet) ctx.drawImage(sheet, fc * 16, fr * 16, 16, 16, px, py, c, c);
      else {
        ctx.fillStyle = world.def.ground;
        ctx.fillRect(px, py, c, c);
      }
    }
    if (t.hazard === 'spikes' && IMG.spikes) {
      const fx = (s % 2) * 16;
      ctx.drawImage(IMG.spikes, fx, 0, 16, 16, px, py, c, c);
    }
    // The fortress: a stone gate with a roof over it, standing on the square that wins the run.
    // Its art is a building, so it rises above its own tile, and the pieces draw in front of it.
    const gate = world.def.escape;
    if (gate && gate.x === x && gate.y === y && IMG.fortress) {
      const img = IMG.fortress;
      // Three cells of castle: a gate tower, its towers and its roof. A board with a gate leaves
      // three rows above the door free, so the whole building is on the board and never cut at the sky.
      const hh = c * 2.8;
      const ww = (hh * img.width) / img.height;
      ctx.drawImage(img, this.sx(x + 0.5) - ww / 2, this.sy(y + 1) - hh, ww, hh);
    }
  }

  /**
   * A coast: deep sea, then two steps of shallow water, then the foam that breaks on the sand. The
   * bands sit on the *sea* cells, one whole cell deep, so they meet the land on its own edge and two
   * shallow cells join with no seam. The shelf is drawn at half alpha over the animated sea, so the
   * tide still moves under it and no cell carries a rim. A cell beside a plank is open water: a
   * bridge crosses a channel, not a beach.
   */
  private drawCoast(world: World, x: number, y: number): void {
    // Only the salt islands wear a beach. A hull is a hull: a shelf, a foam line and a sand rim round
    // a ship's deck read as a coastline that should not be there, so the fleet keeps bare sea.
    if (world.def.floor !== 'island' && world.def.floor !== 'rock') return;
    const t = world.tile(x, y);
    if (!t) return;
    // A rocky coast ends in a wall, not a beach: the lit lip and the shadow go on the rim of the
    // rock itself, and the sea beyond stays plain water. The band lies inside the cell, so it never
    // paints over a plank or the next land cell.
    if (world.def.floor === 'rock') {
      // The sea breaks on the foot of the wall, so a water cell beside rock gets a short foam line.
      if (t.terrain === 'water') {
        const bank = (dx: number, dy: number): boolean => {
          const n = world.tile(x + dx, y + dy);
          return !!n && n.terrain !== 'water' && n.terrain !== 'void' && n.terrain !== 'plank';
        };
        const breakMask = (bank(-1, 0) ? 1 : 0) | (bank(0, -1) ? 2 : 0) | (bank(1, 0) ? 4 : 0) | (bank(0, 1) ? 8 : 0);
        const foam = IMG.foam;
        if (!breakMask || !foam) return;
        const fw = foam.width / 4;
        const fh = foam.height / 4;
        const g = this.ctx;
        g.save();
        g.globalAlpha = 0.62;
        g.drawImage(foam, (breakMask % 4) * fw, ((breakMask / 4) | 0) * fh, fw, fh, this.sx(x), this.sy(y), this.cell, this.cell);
        g.restore();
        return;
      }
      if (t.terrain === 'void' || t.terrain === 'plank') return;
      const sea = (dx: number, dy: number): boolean => world.tile(x + dx, y + dy)?.terrain === 'water';
      const rim = (sea(-1, 0) ? 1 : 0) | (sea(0, -1) ? 2 : 0) | (sea(1, 0) ? 4 : 0) | (sea(0, 1) ? 8 : 0);
      const cliff = IMG.cliff;
      if (!rim || !cliff) return;
      const w = cliff.width / 4;
      const h = cliff.height / 4;
      this.ctx.drawImage(cliff, (rim % 4) * w, ((rim / 4) | 0) * h, w, h, this.sx(x), this.sy(y), this.cell, this.cell);
      return;
    }
    if (t.terrain !== 'water') return;
    const shelf = IMG.shallow;
    if (!shelf) return;
    const ctx = this.ctx;
    const c = this.cell;
    const px = this.sx(x);
    const py = this.sy(y);
    // Any dry ground counts as a bank. A plank is a bridge, not a bank: it spans the sea.
    const bank = (dx: number, dy: number): boolean => {
      const n = world.tile(x + dx, y + dy);
      return !!n && n.terrain !== 'water' && n.terrain !== 'void' && n.terrain !== 'plank';
    };
    const ring = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => (dx || dy ? bank(dx, dy) : false)));
    const near = ring.some(Boolean);
    // One step out, a paler shelf: water that is a cell away from land only gets a third of it.
    const outer = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => (dx || dy ? near && world.tile(x + dx, y + dy)?.terrain === 'water' && [-1, 0, 1].some((ex) => [-1, 0, 1].some((ey) => (ex || ey ? bank(dx + ex, dy + ey) : false))) : false)));
    if (!near && !outer.some(Boolean)) return;
    ctx.save();
    ctx.globalAlpha = near ? 0.62 : 0.28;
    ctx.drawImage(shelf, px, py, c, c);
    ctx.globalAlpha = 1;
    const foam = IMG.foam;
    if (near && foam) {
      const mask = (bank(-1, 0) ? 1 : 0) | (bank(0, -1) ? 2 : 0) | (bank(1, 0) ? 4 : 0) | (bank(0, 1) ? 8 : 0);
      if (mask) {
        const cellW = foam.width / 4;
        const cellH = foam.height / 4;
        ctx.drawImage(foam, (mask % 4) * cellW, ((mask / 4) | 0) * cellH, cellW, cellH, px, py, c, c);
      }
    }
    ctx.restore();
  }

  /**
   * Standing water: the rain pools in the low ground and a piece that lands there slides on. The pool
   * is its own sprite over the ground, a little wider than its cell, so it sits in the grass with a
   * damp edge and a lip that catches the sky instead of reading as a blue tile.
   */
  private drawPuddle(world: World, x: number, y: number, dy: number): void {
    const t = world.tile(x, y);
    if (!t?.puddle || !IMG.puddle) return;
    const c = this.cell;
    const pool = c * 1.1;
    this.ctx.drawImage(
      IMG.puddle,
      (t.seed % 3) * 32,
      0,
      32,
      32,
      this.sx(x) + c * 0.5 - pool / 2,
      this.sy(y) + dy + c * 0.52 - pool / 2,
      pool,
      pool,
    );
  }

  /** Cyberspace: a cold plate under a neon grid that pulses at a walking pace. */
  private drawGrid(x: number, y: number, px: number, py: number, now: number, dead: boolean): void {
    const ctx = this.ctx;
    const c = this.cell;
    ctx.fillStyle = dead ? '#03070c' : '#061a24';
    ctx.fillRect(px, py, c, c);
    const beat = 0.3 + 0.16 * Math.sin(now * 0.0022 + (x + y) * 0.8);
    ctx.strokeStyle = dead ? `rgba(57,230,255,${beat * 0.4})` : `rgba(57,230,255,${beat})`;
    ctx.lineWidth = Math.max(1, c * 0.035);
    ctx.strokeRect(px + 0.5, py + 0.5, c - 1, c - 1);
  }

  /**
   * A worn track turns to fit its neighbours. The cell is picked by a mask of the sides that hold
   * grass, so the grass edge of the art always lands where the grass is and the dirt always meets
   * the dirt it joins.
   */
  private drawRoad(world: World, x: number, y: number, px: number, py: number): void {
    const ctx = this.ctx;
    const img = IMG.floorTiles;
    if (!img) return;
    const grass = (dx: number, dy: number): number => (world.tile(x + dx, y + dy)?.terrain === 'dirt' ? 0 : 1);
    const mask = grass(-1, 0) | (grass(0, -1) << 1) | (grass(1, 0) << 2) | (grass(0, 1) << 3);
    const [col, row] = ROAD_CELLS[mask];
    ctx.drawImage(img, col * 16, row * 16, 16, 16, px, py, this.cell, this.cell);
  }

  private drawProp(prop: PropKind, x: number, y: number, now: number, dy = 0): void {
    const ctx = this.ctx;
    const cx = this.sx(x + 0.5);
    const baseY = this.sy(y + 1) + dy;
    if (prop === 'banner') {
      const img = IMG.flagRed;
      if (!img) return;
      const frame = Math.floor(now / 180) % 4;
      ctx.drawImage(img, frame * 16, 0, 16, 16, cx - this.cell * 0.4, baseY - this.cell * 1.9, this.cell * 0.8, this.cell * 1.8);
      return;
    }
    const art = PROP_ART[prop];
    if (!art) return;
    const img = IMG[art.img];
    if (!img) return;
    const w = this.cell * (art.cellsW ?? 0.95);
    const h = art.cellsH ? this.cell * art.cellsH : w * (art.h / art.w);
    ctx.drawImage(img, art.x, art.y, art.w, art.h, cx - w / 2, baseY - h, w, h);
  }

  /** Thin boxes and a dotted trail: the move, the road it takes and the square it hits. */
  private drawHints(world: World, view: ViewState, now: number): void {
    const ctx = this.ctx;
    const c = this.cell;
    const box = (x: number, y: number, colour: string, line = 2): void => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = line;
      ctx.strokeRect(this.sx(x) + 1.5, this.sy(y) + 1.5, c - 3, c - 3);
    };
    const dot = (x: number, y: number, colour: string, size = 0.16): void => {
      const s = c * size;
      ctx.fillStyle = colour;
      ctx.fillRect(this.sx(x + 0.5) - s / 2, this.sy(y + 0.5) - s / 2, s, s);
    };
    if (view.hover) box(view.hover.x, view.hover.y, 'rgba(232,224,205,0.3)');
    const me = view.selected !== null ? world.unit(view.selected) : undefined;
    if (me) box(me.x, me.y, 'rgba(224,179,76,0.95)', 3);

    // The road each move takes, drawn as a line from the piece through every tile it crosses. A
    // knight's L, a rock that stops the walk and a road that tramples an enemy all read from it.
    if (me) {
      const pick = this.picked(view);
      for (const o of view.moves) {
        if (!o.path.length) continue;
        const hot = pick === o;
        ctx.beginPath();
        ctx.moveTo(this.sx(me.x + 0.5), this.sy(me.y + 0.5));
        for (const p of o.path) ctx.lineTo(this.sx(p.x + 0.5), this.sy(p.y + 0.5));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2, c * (hot ? 0.16 : 0.09));
        ctx.strokeStyle = hot ? 'rgba(244,239,226,0.8)' : 'rgba(224,179,76,0.28)';
        ctx.stroke();
      }
    }

    // Terrain, not a hidden rule, is why a piece cannot walk on. Say which one it is.
    if (me && view.hover) {
      const t = world.tile(view.hover.x, view.hover.y);
      if (!t || !world.isWalkable(view.hover.x, view.hover.y)) {
        const why = !t
          ? 'OFF THE FIELD'
          : t.terrain === 'water'
            ? 'WATER BLOCKS'
            : t.terrain === 'void'
              ? 'NO GROUND'
              : t.prop === 'tree'
                ? 'TREE BLOCKS'
                : t.prop === 'banner'
                  ? 'BANNER BLOCKS'
                  : 'BLOCKED GROUND';
        box(view.hover.x, view.hover.y, 'rgba(200,68,58,0.6)', 2);
        this.drawLabel(this.sx(view.hover.x + 0.5), this.sy(view.hover.y) - 4, why);
      }
    }
    const pulse = 0.55 + Math.sin(now * 0.006) * 0.2;
    const dmg = me?.atk ?? 0;
    // A piece with steps to spare shows many roads to the same square: mark each foe once.
    const crossed = new Set<string>();
    const targets = new Map<string, boolean>();
    for (const o of view.moves) {
      // Enemies crossed on the way: they take the hit too.
      for (const id of o.hits ?? []) {
        const foe = world.unit(id);
        if (foe?.alive) crossed.add(key(foe.x, foe.y));
      }
      if (o.targetKind === 'enemy') {
        const tgt = world.occupied(o.to.x, o.to.y);
        targets.set(key(o.to.x, o.to.y), !!tgt && (world.state.mode === 'chess' || tgt.hp <= dmg));
      } else {
        dot(o.to.x, o.to.y, 'rgba(240,232,210,0.85)', 0.28);
      }
    }
    for (const k of crossed) {
      const [x, y] = k.split(',').map(Number);
      box(x, y, 'rgba(200,68,58,0.65)');
      this.drawDamage(this.sx(x + 0.5), this.sy(y + 0.72), dmg);
    }
    for (const [k, lethal] of targets) {
      const [x, y] = k.split(',').map(Number);
      const cx = this.sx(x + 0.5);
      const cy = this.sy(y + 0.5);
      box(x, y, lethal ? 'rgba(214,74,60,0.95)' : 'rgba(224,179,76,0.85)', 3);
      if (lethal) this.drawSkull(cx, cy - c * 0.42, c * 0.4, pulse);
      else this.drawDamage(cx, cy + c * 0.34, dmg);
    }
    const hit = view.previewHit;
    if (hit) {
      box(hit.x, hit.y, 'rgba(214,74,60,0.9)', 3);
      // A charge that ends on the piece pushes it: show the road it takes and name the push.
      if (hit.push.length) {
        for (const p of hit.push) box(p.x, p.y, 'rgba(232,224,205,0.55)', 2);
        const end = hit.push[hit.push.length - 1];
        this.drawCostTag(this.sx(end.x + 0.5), this.sy(end.y) - 4, 'PUSH');
      }
    }

    // A move that walks more than one step spends more than one action. Say the price up front.
    const pick = this.picked(view);
    const cost = Math.max(1, pick?.steps ?? 1);
    if (pick && cost > 1) this.drawCostTag(this.sx(pick.to.x + 0.5), this.sy(pick.to.y) - 4, `${cost} ACTIONS`);
  }

  /** The move the player is looking at: the staged one, or the one under the cursor. */
  private picked(view: ViewState): MoveOption | undefined {
    if (view.preview) return view.preview;
    const h = view.hover;
    return h ? view.moves.find((o) => o.to.x === h.x && o.to.y === h.y) : undefined;
  }

  /** A small gold tag: the price of the move the player is looking at. */
  private drawCostTag(cx: number, cy: number, text: string): void {
    const ctx = this.ctx;
    const size = Math.max(10, Math.round(this.cell * 0.17));
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    const w = ctx.measureText(text).width + 12;
    const h = size + 8;
    const x = clamp(cx - w / 2, 2, this.w - w - 2);
    const y = clamp(cy - h, 2, this.h - this.band - h - 2);
    ctx.fillStyle = 'rgba(12,10,8,0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(224,179,76,0.95)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = '#f0d79a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }

  /** One line of canvas text in a dark box: the game says why, in the fewest words. */
  private drawLabel(cx: number, cy: number, text: string): void {
    const ctx = this.ctx;
    const size = Math.max(10, Math.round(this.cell * 0.16));
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    const w = ctx.measureText(text).width + 10;
    const h = size + 7;
    const x = clamp(cx - w / 2, 2, this.w - w - 2);
    const y = Math.max(2, cy - h);
    ctx.fillStyle = 'rgba(12,10,8,0.86)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(200,68,58,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#e8e0cd';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 5, y + h / 2 + 0.5);
  }

  private drawDamage(cx: number, cy: number, dmg: number): void {
    const ctx = this.ctx;
    ctx.font = `bold ${Math.max(10, Math.round(this.cell * 0.26))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10,6,4,0.92)';
    ctx.strokeText(`-${dmg}`, cx, cy);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`-${dmg}`, cx, cy);
  }

  private drawPos(u: Unit): Coord {
    const a = this.anim.get(u.id);
    return a ? a.path[0] : this.pos.get(u.id) ?? { x: u.x, y: u.y };
  }

  private animPoint(a: Anim): Coord {
    const total = a.path.length - 1;
    if (total <= 0) return a.path[0];
    const p = clamp(a.t / a.dur, 0, 1) * total;
    const i = Math.min(total - 1, Math.floor(p));
    const f = p - i;
    const from = a.path[i];
    const to = a.path[i + 1] ?? from;
    return { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f };
  }

  private drawUnit(u: Unit, now: number, showHp: boolean, dy = 0, color?: string, neon = false): void {
    const ctx = this.ctx;
    const a = this.anim.get(u.id);
    const p = a ? this.animPoint(a) : this.pos.get(u.id) ?? { x: u.x, y: u.y };
    if (!a) this.pos.set(u.id, { x: u.x, y: u.y });
    const cx = this.sx(p.x + 0.5);
    // A piece that walks on with the reinforcements rises up from the square below its own, so it
    // is never a sprite that blinks into place.
    const sp = this.spawns.get(u.id);
    const rise = sp === undefined ? 0 : (1 - Math.min(1, sp / 520)) * this.cell;
    // A knight hops along its road, so a piece it jumps reads as a jump, not a slide over it.
    const hop = a && u.kind === 'knight' ? Math.sin((a.t / a.dur) * Math.PI) * this.cell * 0.5 : 0;
    // A boss leaps: it leaves the ground and comes down where it lands.
    const jt = this.jumps.get(u.id);
    const leap = jt === undefined ? 0 : Math.sin(Math.min(1, jt / 380) * Math.PI) * this.cell * 1.3;
    const foot = this.sy(p.y + 1) - this.cell * 0.06 + dy + rise - hop - leap;
    const bob = a ? 0 : Math.sin(now * 0.004 + u.id * 1.7) * this.cell * 0.014;
    // A boss stands three times the size of a piece, so the size alone says what is coming.
    const size = this.cell * (u.boss ? 2.3 : 1.05);
    if (u.boss) {
      ctx.save();
      ctx.strokeStyle = 'rgba(214,74,60,0.55)';
      ctx.lineWidth = Math.max(2, this.cell * 0.05);
      ctx.beginPath();
      ctx.ellipse(cx, foot - this.cell * 0.06, this.cell * 0.72, this.cell * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = sp === undefined ? 1 : Math.min(1, 0.2 + sp / 160);

    // The player's army is chess. A court's board piece is its own 48 px frame, on the same square.
    const sprite = this.art(u.kind, u.side, color, neon);
    const art = PIECE_ART[u.kind];
    const lift = a ? Math.abs(Math.sin(a.t * 0.02)) * this.cell * 0.12 : 0;
    // A piece on its way in is clipped at the bottom of the field, so it comes up out of the ground.
    if (sp !== undefined) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, this.w, this.boardBottomY);
      ctx.clip();
    }
    if (sprite) {
      const wDraw = (size * art.w) / art.h;
      ctx.drawImage(sprite.img, sprite.x + art.x, art.y, art.w, art.h, cx - wDraw / 2, foot - size - lift + bob, wDraw, size);
    } else {
      ctx.fillStyle = u.side === 'white' ? '#e8e0cd' : '#a9332c';
      ctx.fillRect(cx - size / 3, foot - size, size * 0.66, size);
    }
    if (sp !== undefined) ctx.restore();

    // On guard: a pale box and a shield, so a braced piece reads as a wall at a glance.
    if (u.guard) {
      ctx.strokeStyle = 'rgba(242,239,230,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.sx(u.x) + 1.5, this.sy(u.y) + 1.5, this.cell - 3, this.cell - 3);
      this.drawShield(cx, foot - size - this.cell * 0.2, this.cell * 0.38);
    }
    ctx.globalAlpha = 1;

    // Health is a row of small filled circles, and only while the piece is looked at. A relic that
    // adds health shows up as one more circle, and the field stays clean the rest of the time.
    if (!showHp) return;
    const r = Math.max(2, this.cell * 0.05);
    const gap = r * 2.6;
    const total = Math.max(1, Math.min(12, u.maxHp));
    const x0 = cx - ((total - 1) * gap) / 2;
    const y0 = Math.max(this.oy + r + 2, foot - size - r * 2.6);
    for (let i = 0; i < total; i++) {
      ctx.beginPath();
      ctx.arc(x0 + i * gap, y0, r, 0, Math.PI * 2);
      ctx.fillStyle = i < u.hp ? (u.side === 'white' ? '#f2e6c8' : '#d4564a') : 'rgba(12,10,8,0.5)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(10,8,6,0.85)';
      ctx.stroke();
    }
  }

  /** A small shield over a braced piece: hand-drawn on the 16 px grid, no new pack. */
  private drawShield(cx: number, cy: number, s: number): void {
    const ctx = this.ctx;
    const w = s * 0.8;
    const h = s;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy + h * 0.1);
    ctx.quadraticCurveTo(cx + w / 2, cy + h * 0.42, cx, cy + h / 2);
    ctx.quadraticCurveTo(cx - w / 2, cy + h * 0.42, cx - w / 2, cy + h * 0.1);
    ctx.closePath();
    ctx.fillStyle = '#f2efe6';
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.strokeStyle = '#14120f';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.26);
    ctx.lineTo(cx, cy + h * 0.2);
    ctx.moveTo(cx - w * 0.24, cy - h * 0.05);
    ctx.lineTo(cx + w * 0.24, cy - h * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  private drawTelegraph(path: Coord[], now: number): void {
    // One still red box per tile: no spinning ring follows an enemy across the field.
    const pulse = 0.45 + Math.abs(Math.sin(now * 0.006)) * 0.35;
    for (const c of path) this.drawSprite('cell', this.sx(c.x + 0.5), this.sy(c.y + 0.5), this.cell, pulse * 0.8);
  }

  drawFloats(): void {
    const ctx = this.ctx;
    for (const f of this.floats) {
      const a = 1 - f.t / 900;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = f.color;
      ctx.font = `bold ${Math.max(12, Math.floor(this.cell * 0.3))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, this.sx(f.x), this.sy(f.y) - f.t * 0.05 - 6);
      ctx.globalAlpha = 1;
    }
  }
}
