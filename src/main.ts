import { MUSIC, Sfx, readSettings, writeSettings, type Settings, type Track } from './audio/sfx';
import { IMG, PIECE_ART, chessKey, loadAssets } from './render/assets';
import { Renderer, type ViewState } from './render/renderer';
import { chooseAction } from './sim/ai';
import { PIECES, REACH, SWEEPS } from './sim/pieces';
import { RELICS } from './sim/relics';
import { DEMO_STAGES, STAGES, type StageDef } from './sim/stages';
import type { MoveOption, PieceKind, Unit } from './sim/types';
import { World, setSimDebug } from './sim/world';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = $('board') as unknown as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const sfx = new Sfx();
let settings: Settings = readSettings();
sfx.setSound(settings.sfx);
sfx.setMusic(settings.music);
renderer.setShake(settings.shake);
/** The pause menu is an overlay: the battle stays where it is behind it. */
let menuOpen = false;
// ?fast=1 shortens battle animations for QA runs. The reveal keeps its full timing.
const SPEED = new URLSearchParams(location.search).get('fast') === '1' ? 0.15 : 1;
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms * SPEED));

const view: ViewState = { visualMode: 'chess', selected: null, moves: [], preview: null, hover: null, telegraph: null, dim: 0, previewHit: null, threats: [] };
const clearPreview = (): void => {
  view.preview = null;
  view.previewHit = null;
  view.threats = [];
};
let world = new World(0);
let phase: 'title' | 'map' | 'battle' | 'relic' | 'defeat' | 'victory' | 'credits' | 'demo' = 'title';
let stageIndex = 0;
/** A demo board from `?level=`: it replaces the map of the next stage and never touches a save. */
let draftStage: StageDef | null = null;
let relics: string[] = [];
let busy = false;
let revealShown = false;
/** QA only: hold the enemy turn, so a check can photograph a moment on a still board. */
let qaHold = false;

interface Save {
  stage: number;
  relics: string[];
}
const readSave = (): Save | null => {
  try {
    const raw = localStorage.getItem('kc.save');
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    return Number.isFinite(s.stage) && s.stage >= 0 && s.stage < STAGES.length ? s : null;
  } catch {
    return null;
  }
};
const writeSave = (): void => {
  try {
    localStorage.setItem('kc.save', JSON.stringify({ stage: stageIndex, relics } satisfies Save));
  } catch {
    /* ignore */
  }
};
let save = readSave();

// ---------- the demo that plays itself ----------

/**
 * The fight on the title screen: a random field board from the second on, played by the AI for both
 * sides. Presentation only. It never saves, never scores and never touches the run.
 * `?demo=1` plays the same thing alone, with no title and no HUD, so it can be shared or iframed.
 */
const DEMO_FROM = 1;
let demoOn = false;
let demoKiosk = false;
let demoBoards = 0;
let demoTimer = 0;

/** A few relics, so a late board in the demo shows the army the campaign actually builds. */
function demoRelics(): string[] {
  const out: string[] = [];
  const n = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) out.push(RELICS[Math.floor(Math.random() * RELICS.length)].id);
  return out;
}

/** One demo board, set up the way a real board is: field, fog, the army's own relics. */
function demoBoard(): void {
  stageIndex = DEMO_FROM + Math.floor(Math.random() * (STAGES.length - DEMO_FROM));
  relics = demoRelics();
  world = new World(stageIndex, relics, 101 + demoBoards * 37);
  demoBoards++;
  renderer.setDemoFrame(true);
  renderer.reset(world);
  renderer.clearFog();
  view.visualMode = 'kingdoms';
  view.selected = null;
  view.moves = [];
  clearPreview();
  view.hover = null;
  view.telegraph = null;
  view.dim = 0;
  // The title keeps its beige card; the kiosk link shows the field with nothing over it.
  setBodyMode(!demoKiosk);
}

/** One action, then a beat. The camera drifts to whoever acts, so the fight stays in view. */
function demoRun(): void {
  if (!demoOn) return;
  if (world.state.status !== 'playing' || world.state.turnNo > 240) {
    demoBoard();
    demoTimer = window.setTimeout(demoRun, 900);
    return;
  }
  const intent = chooseAction(world);
  if (!intent) {
    world.endTurn();
    demoTimer = window.setTimeout(demoRun, 200);
    return;
  }
  const res = world.applyAction(intent);
  if (!res.ok) {
    world.endTurn();
    demoTimer = window.setTimeout(demoRun, 200);
    return;
  }
  const wait = renderer.play(world, res.events);
  const u = world.unit(intent.unitId);
  if (u) renderer.ensureVisible(u.x, u.y);
  demoTimer = window.setTimeout(demoRun, Math.min(1000, wait + 140));
}

function startDemo(): void {
  if (demoOn) return;
  demoOn = true;
  demoBoard();
  demoTimer = window.setTimeout(demoRun, 700);
}

function stopDemo(): void {
  demoOn = false;
  window.clearTimeout(demoTimer);
}

// ---------- screens ----------


const SCREENS = ['title', 'map', 'relic', 'defeat', 'victory', 'credits', 'menu'] as const;
function showScreen(name: (typeof SCREENS)[number] | null): void {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('active', s === name);
  $('hud').classList.toggle('visible', phase === 'battle');
}

/** One song per stage: the chess board keeps the old menu loop until the reveal. */
const stageTrack = (): Track => `stage${(stageIndex % 4) + 1}` as Track;

function fillMusicCredit(): void {
  const line = (id: string, t: Track): void => {
    const m = MUSIC[t];
    const el = $(id);
    el.textContent = `${m.title} — `;
    const a = document.createElement('a');
    a.href = m.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = m.artist;
    el.append(a, ` · ${m.pack}, CC0 1.0`);
  };
  line('music-stage', stageTrack());
  line('music-menu', 'menu');
}

function setBodyMode(boring: boolean): void {
  document.body.classList.toggle('boring', boring);
  document.body.classList.toggle('kingdoms', !boring);
}

// The game explains nothing. Only the end screens speak.

// ---------- game flow ----------

function startStage(): void {
  stopDemo();
  renderer.setDemoFrame(false);
  // A `?level=` board shows one rule, so the whole board is on screen at once.
  renderer.setFitBoard(!!draftStage);
  world = new World(stageIndex, relics, 11 + stageIndex * 7, draftStage ?? undefined);
  renderer.reset(world);
  renderer.clearFog();
  view.visualMode = world.state.mode;
  view.selected = null;
  view.moves = [];
  clearPreview();
  view.hover = null;
  view.telegraph = null;
  view.dim = 0;
  revealShown = false;
  goalPending = false;
  busy = true;
  setBodyMode(world.state.mode === 'chess');
  sfx.startMusic(world.state.mode === 'chess' ? 'menu' : stageTrack());

  // Every board opens straight into the fight. No card, no title, no announcement.
  beginBattle();
  console.log('[KC:SIM] stage start', stageIndex + 1, world.def.name, 'relics', relics.join(','));
}

function beginBattle(): void {
  phase = 'battle';
  busy = false;
  showScreen(null);
  updateHud();
  // A stage with weather says what it will do before the first move, in one line.
  const weather = world.def.weather;
  if (weather === 'rain') {
    noteTurn('RAIN — THE GROUND IS SLICK', 2400);
    return;
  }
  if (weather === 'meteor') {
    noteTurn('METEOR SHOWER — REACH THE FORTRESS', 2600);
    return;
  }
  noteTurn('YOUR TURN');
}

let noteTimer = 0;
/** The goal waits for the turn to come back, so the one note that matters is not cut short. */
let goalPending = false;
/** The note that greets the player: the goal once, after the crack, then a plain turn note. */
function turnNote(): void {
  if (goalPending) {
    goalPending = false;
    noteTurn(world.def.escape ? 'GET YOUR KING TO THE FORTRESS GATE' : 'KILL THEIR KING', 2600);
    return;
  }
  noteTurn('YOUR TURN');
}
/** A short note when the turn comes back, so a quiet enemy turn still reads as a turn. */
function noteTurn(text: string, ms = 1300): void {
  const el = $('turn-note');
  el.textContent = text;
  el.classList.add('on');
  window.clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => el.classList.remove('on'), ms);
}

function endStage(result: 'won' | 'lost'): void {
  busy = false;
  view.telegraph = null;
  view.moves = [];
  $('toast').classList.remove('on');
  $('turn-note').classList.remove('on');
  setBodyMode(false);
  if (result === 'lost') {
    phase = 'defeat';
    sfx.startMusic('menu');
    sfx.play('alert');
    // Lost king ends the run, so the save goes with it.
    try {
      localStorage.removeItem('kc.save');
    } catch {
      /* ignore */
    }
    save = null;
    $('defeat-line').textContent = `${STAGES[stageIndex].name} holds. Your king is gone. The run is over.`;
    updateHud();
    showScreen('defeat');
    return;
  }
  sfx.play('powerup');
  if (stageIndex >= STAGES.length - 1) {
    phase = 'victory';
    try {
      localStorage.removeItem('kc.save');
    } catch {
      /* ignore */
    }
    save = null;
    sfx.startMusic('menu');
    sfx.play('coin', 0.4);
    showScreen('victory');
    return;
  }
  stageIndex++;
  writeSave();
  save = readSave();
  showRelicChoice();
}

/** A relic's icon is the piece it affects, cut from the chess sheet: no new art needed. */
function relicIcon(kind: PieceKind, h: number, cls = 'relic-icon'): HTMLCanvasElement {
  const art = PIECE_ART[kind];
  const c = document.createElement('canvas');
  c.className = cls;
  c.height = h;
  c.width = Math.round((h * art.w) / art.h);
  const g = c.getContext('2d');
  const img = IMG[chessKey(kind)];
  if (g && img) {
    g.imageSmoothingEnabled = false;
    g.drawImage(img, art.x, art.y, art.w, art.h, 0, 0, c.width, c.height);
  }
  return c;
}

function showRelicChoice(): void {
  // Relics stack, so every stage offers three picks from the whole set: a repeat is a real upgrade,
  // and the army can never run out of choices.
  const pool = [...RELICS].sort(() => Math.random() - 0.5).slice(0, 3);
  phase = 'relic';
  setBodyMode(false);
  const wrap = $('relic-cards');
  wrap.innerHTML = '';
  for (const r of pool) {
    const card = document.createElement('button');
    card.className = 'relic-card';
    const name = document.createElement('div');
    name.className = 'relic-name';
    name.textContent = r.name;
    const desc = document.createElement('p');
    desc.className = 'relic-desc';
    desc.textContent = r.desc;
    card.append(relicIcon(r.sprite, 40), name, desc);
    card.addEventListener('click', () => {
      relics.push(r.id);
      sfx.play('powerup');
      showMap();
    });
    wrap.appendChild(card);
  }
  updateHud();
  showScreen('relic');
}

// ---------- the campaign map ----------

/**
 * Where each board sits on the map: numbered squares the player picks from. They run up the map in
 * rows of four and turn back on each row, so the campaign reads as one line that counts up.
 */
const MAP_NODES = STAGES.map((_, i) => {
  const row = Math.floor(i / 4);
  const col = i % 4;
  const even = row % 2 === 0;
  return { x: even ? 13 + col * 24.6 : 87 - col * 24.6, y: 82 - row * 30 };
});

/** The campaign map: a line of numbered squares. Pick the next board and the fight starts there. */
function showMap(): void {
  stopDemo();
  phase = 'map';
  setBodyMode(false);
  sfx.startMusic('menu');
  const svg = $('map-lines') as unknown as SVGSVGElement;
  svg.innerHTML = '';
  for (let i = 1; i < MAP_NODES.length; i++) {
    const a = MAP_NODES[i - 1];
    const b = MAP_NODES[i];
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(a.x));
    line.setAttribute('y1', String(a.y));
    line.setAttribute('x2', String(b.x));
    line.setAttribute('y2', String(b.y));
    line.setAttribute('class', i <= stageIndex ? 'map-line done' : 'map-line');
    svg.appendChild(line);
  }
  const wrap = $('map-nodes');
  wrap.innerHTML = '';
  MAP_NODES.forEach((n, i) => {
    const node = document.createElement('button');
    const state = i < stageIndex ? 'done' : i === stageIndex ? 'next' : 'locked';
    node.className = `map-node ${state}`;
    node.style.left = `${n.x}%`;
    node.style.top = `${n.y}%`;
    node.disabled = state !== 'next';
    node.textContent = String(i + 1);
    node.title = STAGES[i].name;
    if (state === 'next') {
      node.addEventListener('click', () => {
        sfx.play('accept', 0.4);
        startStage();
      });
    }
    wrap.appendChild(node);
  });
  updateHud();
  showScreen('map');
}

// ---------- reveal ----------

// The program announces a patch it never asked for, then the board breaks up into the world below.
async function runReveal(): Promise<void> {
  if (revealShown) return;
  revealShown = true;
  busy = true;
  sfx.play('explosion', 0.6);
  // The one card the game ever shows: an update nobody asked for, from nobody it knows.
  const pop = $('update-pop');
  pop.classList.add('on');
  sfx.play('powerup', 0.4);
  await sleep(1900);
  pop.classList.remove('on');
  // The frame stops where it is, so the derez never pans: the blocks do the work.
  renderer.holdFrame();
  setBodyMode(false);
  view.visualMode = 'kingdoms';
  renderer.reset(world);
  // The board breaks into blocks, the world rerezzes out of them, then the new rows open.
  renderer.startReveal();
  sfx.play('powerup', 0.5);
  // The board stops pretending: the stage's own song starts with the field.
  sfx.startMusic(stageTrack());
  await sleep(2900);
  updateHud();
  // The one thing the field never says on its own. It shows once, when the turn comes back.
  goalPending = true;
  if (world.state.turn === 'white') turnNote();
}

// ---------- input ----------

function selectUnit(id: number): void {
  const u = world.unit(id);
  if (!u || u.side !== 'white' || !u.alive) return;
  view.selected = id;
  // A piece shows its moves only while the turn has an action left for it.
  view.moves = world.actionsLeft(id) > 0 ? world.queryMoves(id) : [];
  clearPreview();
  renderer.ensureVisible(u.x, u.y);
  updateHud();
}

async function doMove(mv: MoveOption): Promise<void> {
  const unitId = view.selected;
  if (unitId === null) return;
  busy = true;
  view.moves = [];
  clearPreview();
  view.hover = null;
  const capture = mv.targetKind === 'enemy';
  // Keep the chess frame: if this move cracks the board, that frame is what falls away.
  if (world.state.mode === 'chess') renderer.snapshot();
  const res = world.applyAction({ type: 'move', unitId, to: mv.to });
  if (!res.ok) {
    busy = false;
    return;
  }
  view.selected = null;
  sfx.play(capture ? 'slash' : 'move', capture ? 0.45 : 0.35);
  const wait = renderer.play(world, res.events);
  updateHud();
  await sleep(wait);
  await afterEvents(res.events);
}

async function afterEvents(events: { t: string }[]): Promise<void> {
  if (events.some((e) => e.t === 'hit')) {
    sfx.play('hit', 0.4);
    if (settings.vibrate) navigator.vibrate?.(18);
  }
  if (events.some((e) => e.t === 'spawn')) noteTurn('REINFORCEMENTS ARRIVING', 2000);
  if (events.some((e) => e.t === 'fall')) sfx.play('impact', 0.45);
  if (events.some((e) => e.t === 'drown')) sfx.play('impact', 0.55);
  if (events.some((e) => e.t === 'gate')) sfx.play('coin', 0.4);
  if (events.some((e) => e.t === 'stomp')) sfx.play('explosion', 0.4);
  if (events.some((e) => e.t === 'reveal')) await runReveal();
  if (world.state.status === 'won') {
    endStage('won');
    return;
  }
  if (world.state.status === 'lost') {
    endStage('lost');
    return;
  }
  if (events.some((e) => e.t === 'death')) sfx.play('impact', 0.35);
  updateHud();
  if (world.state.turn === 'black') {
    await enemyTurn();
  } else {
    busy = false;
  }
}

async function enemyTurn(): Promise<void> {
  if (qaHold) return;
  busy = true;
  let guard = 0;
  let lastAt: { x: number; y: number } | null = null;
  while (phase === 'battle' && world.state.status === 'playing' && world.state.turn === 'black' && guard++ < 12) {
    const intent = chooseAction(world);
    if (!intent) {
      world.endTurn();
      updateHud();
      break;
    }
    const u = world.unit(intent.unitId);
    const opt = u ? world.queryMoves(u.id).find((o) => o.to.x === intent.to.x && o.to.y === intent.to.y) : null;
    if (u && opt) {
      // The camera stays where the player left it. An enemy that walks in the fog stays hidden.
      view.telegraph = [{ x: u.x, y: u.y }, ...opt.path];
      await sleep(520);
    }
    const res = world.applyAction(intent);
    view.telegraph = null;
    if (!res.ok) {
      world.endTurn();
      updateHud();
      break;
    }
    if (u) lastAt = { x: u.x, y: u.y };
    sfx.play('move', 0.28);
    const wait = renderer.play(world, res.events);
    updateHud();
    await sleep(wait);
    if (res.events.some((e) => e.t === 'hit' || e.t === 'hazard')) sfx.play('hit', 0.35);
    if (res.events.some((e) => e.t === 'reveal')) await runReveal();
    if (world.state.status !== 'playing') {
      endStage(world.state.status);
      return;
    }
    continue;
  }
  updateHud();
  if (phase === 'battle') {
    busy = false;
    // The enemy may have skipped or moved out of sight: say whose turn it is now.
    if (world.state.turn === 'white' && world.state.status === 'playing') turnNote();
    // Drift back to the piece nearest the trouble, so the next move is in view.
    if (lastAt) {
      const at = lastAt;
      const mine = world.state.units
        .filter((v) => v.alive && v.side === 'white')
        .sort((a, b) => Math.abs(a.x - at.x) + Math.abs(a.y - at.y) - (Math.abs(b.x - at.x) + Math.abs(b.y - at.y)));
      if (mine[0]) renderer.focus(mine[0].x, mine[0].y);
    }
  }
}

// Guard is a button of its own: bracing on a second tap slipped too easily on a phone.
function guardPressed(): void {
  const u = view.selected !== null ? world.unit(view.selected) : undefined;
  if (!u || phase !== 'battle' || busy || !world.canGuard(u.id)) return;
  busy = true;
  view.moves = [];
  clearPreview();
  const res = world.applyAction({ type: 'guard', unitId: u.id, to: { x: u.x, y: u.y } });
  if (!res.ok) {
    busy = false;
    return;
  }
  sfx.play('powerup', 0.3);
  updateHud();
  void afterEvents(res.events);
}

function endTurnPressed(): void {
  if (phase !== 'battle' || busy || world.state.status !== 'playing' || world.state.turn !== 'white') return;
  busy = true;
  view.selected = null;
  view.moves = [];
  clearPreview();
  if (world.state.mode === 'chess') renderer.snapshot();
  const events = world.endTurn();
  sfx.play('menu', 0.3);
  renderer.play(world, events);
  updateHud();
  void afterEvents(events);
}

// ---------- HUD ----------

function updateHud(): void {
  const st = world.state;
  const sel = view.selected !== null ? world.unit(view.selected) : undefined;
  // No turn label in the corner: the "YOUR TURN" note says it.

  // One count at the bottom: the actions left this turn. A picked piece has no count of its own,
  // because a player can see what it does by trying it. The same place says when black is moving.
  const fill = (id: string, n: number): void => {
    const wrap = $(id);
    wrap.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'pip on';
      wrap.appendChild(d);
    }
  };
  const waiting = phase === 'battle' && st.turn === 'black';
  $('hud-steps-label').textContent = waiting ? 'ENEMY TURN' : 'ACTIONS';
  $('hud-steps').classList.toggle('waiting', waiting);
  $('hud-pips').hidden = waiting;
  fill('hud-pips', waiting ? 0 : Math.max(0, st.actions));

  // A board with a fortress scores every piece that reaches it, so the count is always on screen.
  $('hud-score').hidden = !world.def.escape;
  $('hud-score-n').textContent = String(st.score);

  // What the picked piece does with one action: how far it reaches, and whether a line piece hits
  // every enemy on that road. One action is one move or one blow for every piece, so a strong piece
  // shows its power here, in its reach, and never in a second counter of its own.
  const pieceRow = $('hud-piece');
  const shown = !!sel && st.mode === 'kingdoms';
  pieceRow.hidden = !shown;
  if (sel && shown) {
    const reach = REACH[sel.kind] ?? 1;
    $('hud-piece-name').textContent = PIECES[sel.kind].name;
    $('hud-piece-reach').textContent = sel.kind === 'knight' ? 'JUMPS 2' : SWEEPS.has(sel.kind) ? `REACH ${reach} · HITS ALL` : `REACH ${reach}`;
  }

  // The relics the army owns, as piece icons along the bottom, so a power-up is never a mystery.
  const row = $('hud-relics');
  row.hidden = relics.length === 0;
  row.innerHTML = '';
  // One chip a relic, with a count when it stacks: ten of one relic still reads as one chip.
  const counts = new Map<string, number>();
  for (const id of relics) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, n] of counts) {
    const r = RELICS.find((x) => x.id === id);
    if (!r) continue;
    const chip = relicIcon(r.sprite, 20, 'relic-chip');
    chip.title = n > 1 ? `${r.name} x${n}` : r.name;
    if (n > 1) {
      const tag = document.createElement('b');
      tag.className = 'relic-count';
      tag.textContent = String(n);
      const wrap = document.createElement('span');
      wrap.className = 'relic-stack';
      wrap.append(chip, tag);
      row.appendChild(wrap);
      continue;
    }
    row.appendChild(chip);
  }

  // END TURN is never disabled: the player may end the turn at any time.
  ($('hud-end') as HTMLButtonElement).disabled = false;
  // Guard is always on screen in battle, so a player never wonders if it exists. The title says
  // what it does, and why it is grey when it is grey.
  const gbtn = $('hud-guard') as HTMLButtonElement;
  gbtn.hidden = phase !== 'battle';
  gbtn.disabled = busy || st.turn !== 'white' || st.status !== 'playing' || !sel || sel.side !== 'white' || !world.canGuard(sel.id);
  gbtn.title = st.mode !== 'kingdoms' ? 'Guard is a field stance' : !sel || sel.side !== 'white' ? 'Select a piece to brace it' : sel.guard ? 'That piece is already on guard' : world.canGuard(sel.id) ? 'Brace: strikes the first enemy that steps beside it' : 'No action left to brace';
  $('hud').classList.toggle('visible', phase === 'battle');
}

// ---------- loop ----------

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(60, now - last);
  last = now;
  renderer.update(dt);
  // The meteor shower runs on its own clock. It is not the turn: the sky keeps falling while the
  // player thinks, so standing still is a decision.
  if (phase === 'battle' && !busy && !menuOpen && world.def.weather === 'meteor') {
    const events = world.update(dt);
    if (events.length) {
      renderer.play(world, events);
      updateHud();
      if (world.state.status !== 'playing') {
        endStage(world.state.status);
      }
    }
  }
  renderer.draw(world, view, now);
  requestAnimationFrame(frame);
}

// ---------- boot ----------

function bind(): void {
  // Drag to look around the field; a still press selects a piece.
  let dragFrom: { x: number; y: number; moved: boolean } | null = null;
  // Two fingers zoom instead of dragging. `gap` is the finger distance of the last frame.
  const fingers = new Map<number, { x: number; y: number }>();
  let gap = 0;
  const fingerGap = (): number => {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sfx.startMusic(world.state.mode === 'chess' ? 'menu' : stageTrack());
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size >= 2) {
      gap = fingerGap();
      dragFrom = null;
      return;
    }
    dragFrom = { x: e.clientX, y: e.clientY, moved: false };
  });
  canvas.addEventListener('pointerup', (e) => {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) gap = 0;
    const d = dragFrom;
    dragFrom = null;
    // A touch has no hover, so a tap on a target square only previews it. The next tap plays it.
    if (d && !d.moved) void click(e.clientX, e.clientY, e.pointerType === 'touch');
  });
  canvas.addEventListener('pointercancel', (e) => {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) gap = 0;
    dragFrom = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size >= 2 && gap > 0) {
      const d = fingerGap();
      const [a, b] = [...fingers.values()];
      renderer.zoomBy(d / gap, (a.x + b.x) / 2, (a.y + b.y) / 2);
      gap = d;
      return;
    }
    if (dragFrom) {
      const dx = e.clientX - dragFrom.x;
      const dy = e.clientY - dragFrom.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        dragFrom.moved = true;
        dragFrom.x = e.clientX;
        dragFrom.y = e.clientY;
        view.hover = null;
        clearPreview();
        renderer.panBy(dx, dy);
      }
      return;
    }
    if (phase !== 'battle') return;
    const c = renderer.cellAt(e.clientX, e.clientY, world);
    view.hover = c;
    setPreview(c);
  });
  canvas.addEventListener('pointerleave', (e) => {
    // A finger lifts with a pointerleave too; that must not wipe the tap preview.
    if (e.pointerType === 'touch') return;
    view.hover = null;
    clearPreview();
  });

  $('btn-new').addEventListener('click', () => {
    sfx.play('accept', 0.4);
    relics = [];
    stageIndex = 0;
    try {
      localStorage.removeItem('kc.save');
    } catch {
      /* ignore */
    }
    startStage();
  });
  $('btn-continue').addEventListener('click', () => {
    sfx.play('accept', 0.4);
    const s = readSave();
    if (!s) return;
    stopDemo();
    stageIndex = s.stage;
    relics = s.relics;
    showMap();
  });
  $('btn-credits').addEventListener('click', () => {
    phase = 'credits';
    fillMusicCredit();
    showScreen('credits');
  });
  $('btn-victory-credits').addEventListener('click', () => {
    phase = 'credits';
    fillMusicCredit();
    showScreen('credits');
  });
  $('btn-credits-back').addEventListener('click', () => {
    phase = 'title';
    showScreen('title');
    startDemo();
  });
  // The king fell, so the run is over. A new run starts from the first board.
  $('btn-retry').addEventListener('click', () => {
    sfx.play('accept', 0.4);
    stageIndex = 0;
    relics = [];
    startStage();
  });
  $('btn-defeat-menu').addEventListener('click', goTitle);
  $('btn-again').addEventListener('click', () => {
    relics = [];
    stageIndex = 0;
    try {
      localStorage.removeItem('kc.save');
    } catch {
      /* ignore */
    }
    startStage();
  });
  $('hud-end').addEventListener('click', endTurnPressed);
  $('hud-guard').addEventListener('click', guardPressed);
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-resume').addEventListener('click', closeMenu);
  $('btn-menu-quit').addEventListener('click', () => {
    closeMenu();
    goTitle();
  });
  $('opt-music').addEventListener('click', () => toggle('music'));
  $('opt-sfx').addEventListener('click', () => toggle('sfx'));
  $('opt-shake').addEventListener('click', () => toggle('shake'));
  $('opt-vibrate').addEventListener('click', () => toggle('vibrate'));
  window.addEventListener('keydown', (e) => {
    if (menuOpen) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (e.key === 'Enter' && phase === 'battle') endTurnPressed();
    if (e.key === 'Escape' && phase === 'battle') {
      view.selected = null;
      view.moves = [];
      clearPreview();
      updateHud();
    }
  });
  window.addEventListener('resize', () => renderer.resize());
  // Mobile toolbars and rotation change the visible height without a window resize.
  window.visualViewport?.addEventListener('resize', () => renderer.resize());
}

function applySettings(): void {
  sfx.setSound(settings.sfx);
  sfx.setMusic(settings.music);
  renderer.setShake(settings.shake);
  const label = (id: string, on: boolean): void => {
    const el = $(id);
    el.querySelector('.state')!.textContent = on ? 'ON' : 'OFF';
    el.classList.toggle('off', !on);
  };
  label('opt-music', settings.music);
  label('opt-sfx', settings.sfx);
  label('opt-shake', settings.shake);
  label('opt-vibrate', settings.vibrate);
}

function toggle(key: keyof Settings): void {
  settings = { ...settings, [key]: !settings[key] };
  writeSettings(settings);
  applySettings();
  sfx.play('menu', 0.3);
}

function openMenu(): void {
  if (phase !== 'battle' || menuOpen) return;
  menuOpen = true;
  applySettings();
  showScreen('menu');
}

function closeMenu(): void {
  if (!menuOpen) return;
  menuOpen = false;
  showScreen(null);
}

function goTitle(): void {
  phase = 'title';
  stageIndex = 0;
  world = new World(0);
  renderer.reset(world);
  view.visualMode = 'chess';
  view.selected = null;
  view.moves = [];
  clearPreview();
  setBodyMode(true);
  sfx.startMusic('menu');
  updateHud();
  showScreen('title');
  // Back on the title, the fight picks up again behind the card.
  startDemo();
}

async function click(px: number, py: number, touch = false): Promise<void> {
  if (phase !== 'battle' || busy || world.state.status !== 'playing' || world.state.turn !== 'white') return;
  const cell = renderer.cam().cell;
  const c = renderer.cellAt(px, py, world);
  if (!c) return;

  // A finger misses more often than a mouse, so a touch tap may land near its target.
  const nearbyUnit = (): Unit | undefined => {
    let best: Unit | undefined;
    let bestD = cell * 0.9;
    for (const v of world.state.units) {
      if (!v.alive || v.side !== 'white') continue;
      const p = renderer.centerOf(v.x, v.y);
      const d = Math.hypot(px - p.x, py - p.y - cell * 0.15);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  };
  const nearbyMove = (): MoveOption | undefined => {
    let best: MoveOption | undefined;
    let bestD = cell * 0.7;
    for (const m of view.moves) {
      const p = renderer.centerOf(m.to.x, m.to.y);
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  };

  // A tall piece leans into the tile above, so read the sprite first, then the tile.
  const u = renderer.unitAtPoint(px, py, world) ?? world.occupied(c.x, c.y) ?? (touch ? nearbyUnit() : undefined);
  if (u && u.side === 'white') {
    // Tapping a selected unit again keeps it selected; tapping empty ground puts it down.
    sfx.play('menu', 0.25);
    selectUnit(u.id);
    return;
  }
  const at = u ? { x: u.x, y: u.y } : c;
  const mv = view.moves.find((m) => m.to.x === at.x && m.to.y === at.y) ?? (touch ? nearbyMove() : undefined);
  if (mv && touch && !(view.preview && view.preview.to.x === mv.to.x && view.preview.to.y === mv.to.y)) {
    // First touch on a target: show what the move hits. Touch it again to play it.
    view.hover = { x: mv.to.x, y: mv.to.y };
    setPreview({ x: mv.to.x, y: mv.to.y });
    return;
  }
  if (mv) {
    await doMove(mv);
    return;
  }
  // Tapping ground a piece cannot stand on keeps it selected, so the label can say why.
  if (view.selected !== null && (!world.tile(c.x, c.y) || !world.isWalkable(c.x, c.y))) {
    view.hover = c;
    return;
  }
  view.selected = null;
  view.moves = [];
  clearPreview();
  updateHud();
}

/** Hovering a move shows what it hits, whether it kills, and who can answer it. */
function setPreview(c: { x: number; y: number } | null): void {
  const mv = c && view.selected !== null ? view.moves.find((m) => m.to.x === c.x && m.to.y === c.y) ?? null : null;
  const u = view.selected !== null ? world.unit(view.selected) : undefined;
  // Remember the staged target: a touch tap uses it to tell a preview from a confirm.
  view.preview = mv;
  if (!mv || !u) {
    clearPreview();
    view.preview = mv;
    return;
  }
  const tgt = mv.targetKind === 'enemy' ? world.occupied(mv.to.x, mv.to.y) : undefined;
  const lethal = !!tgt && (world.state.mode === 'chess' || tgt.hp <= u.atk);
  const rest = !tgt || lethal ? mv.to : mv.path.length > 1 ? mv.path[mv.path.length - 2] : { x: u.x, y: u.y };
  // A charge that ends on an enemy pushes it: the preview shows the road, before the move is made.
  const push = tgt && !lethal ? world.projectPush(u.id, mv.to) : [];
  view.previewHit = tgt ? { x: mv.to.x, y: mv.to.y, dmg: u.atk, lethal, push } : null;
  view.threats = world.threatsAt(rest.x, rest.y, 'white');
}

async function boot(): Promise<void> {
  const params = new URLSearchParams(location.search);
  if (params.get('debug') === '1') setSimDebug(true);
  const demoParam = params.get('demo');
  demoKiosk = demoParam === '1' || demoParam === 'true';
  await loadAssets();
  bind();
  const continueBtn = $('btn-continue') as HTMLButtonElement;
  continueBtn.style.display = save ? '' : 'none';
  view.dim = 0;
  setBodyMode(true);
  phase = 'title';
  world = new World(0);
  renderer.reset(world);
  updateHud();
  showScreen('title');
  requestAnimationFrame(frame);

  // The title never shows a plain board: a fight for one of the later boards runs behind the card.
  // `?demo=1` is the same fight alone, for a share link or an iframe. QA drives the game itself.
  if (demoKiosk) {
    document.body.classList.add('demo');
    phase = 'demo';
    showScreen(null);
    startDemo();
  } else if (params.get('qa') !== '1') {
    startDemo();
  }

  if (params.get('qa') === '1') {
    (window as unknown as { __kc: unknown }).__kc = {
      state: () => ({
        stage: stageIndex,
        mode: world.state.mode,
        turn: world.state.turn,
        status: world.state.status,
        actions: world.state.actions,
        turnNo: world.state.turnNo,
        fog: !!world.def.fog && world.state.mode === 'kingdoms',
        phase,
        busy,
        alive: world.state.units.filter((u) => u.alive).length,
        weather: world.def.weather ?? null,
        falling: world.state.falling.map((f) => ({ x: f.x, y: f.y, left: Math.round(f.left) })),
        nextFall: Math.round(world.state.nextFall),
        volleys: world.state.volleys,
        score: world.state.score,
        escape: world.def.escape ?? null,
      }),
      units: () => world.state.units.map((u) => ({ ...u })),
      selected: () => view.selected,
      moves: () => view.moves.map((m) => ({ x: m.to.x, y: m.to.y, kind: m.targetKind, steps: m.steps ?? 1 })),
      /** The target square a touch tap has staged but not played. */
      preview: () => (view.preview ? { x: view.preview.to.x, y: view.preview.to.y } : null),
      hover: () => view.hover,
      cellCenter: (x: number, y: number) => renderer.centerOf(x, y),
      /** Camera trace hooks: where the field sits now, and the boxes the HUD may not cover. */
      cam: () => renderer.cam(),
      minimapRect: () => renderer.minimapRect(),
      artRect: (id: number) => {
        const unit = world.unit(id);
        return unit ? renderer.artRect(unit) : null;
      },
      unitAtPoint: (x: number, y: number) => renderer.unitAtPoint(x, y, world)?.id ?? null,
      unitAt: (x: number, y: number) => world.occupied(x, y)?.id ?? null,
      clickCell: (x: number, y: number) => {
        const c = renderer.centerOf(x, y);
        return click(c.x, c.y);
      },
      endTurn: () => endTurnPressed(),
      reveal: () => runReveal(),
      /** Test helper: the derez block size right now, 1 when the picture is clear. */
      block: () => renderer.derezBlock(),
      /** Test helper: hold the enemy turn so a moment can be photographed on a still board. */
      hold: (on: boolean) => {
        qaHold = on;
        // A held enemy turn leaves the table waiting: letting go runs the turn that was held.
        if (!on && phase === 'battle' && world.state.turn === 'black' && world.state.status === 'playing') {
          busy = false;
          void enemyTurn();
        }
      },
      /** Test helper: bring a square into view and let the camera settle. */
      focus: (x: number, y: number) => renderer.ensureVisible(x, y),
      /** Test helper: the tile under a square, so a check can find open ground. */
      tile: (x: number, y: number) => world.tile(x, y),
      /** Test helper: how long a piece has been popping in, or undefined once it settles. */
      spawnAge: (id: number) => renderer.spawnAge(id),
      /** Test helper: set a piece's health, so a check can stage a kill. */
      hp: (id: number, n: number) => {
        const u = world.unit(id);
        if (!u) return false;
        u.hp = Math.max(0, Math.min(u.maxHp, n));
        return true;
      },
      /** Test helper: kill a unit outright, so a revive can be staged. */
      kill: (id: number) => {
        const u = world.unit(id);
        if (!u) return false;
        u.alive = false;
        u.hp = 0;
        return true;
      },
      /** Test helper: play one action for either side through the normal view path. */
      act: async (unitId: number, x: number, y: number): Promise<boolean> => {
        const u = world.unit(unitId);
        if (!u) return false;
        world.state.turn = u.side;
        world.state.actions = 9;
        world.state.lordUsed = {};
        const res = world.applyAction({ type: 'move', unitId, to: { x, y } });
        if (!res.ok) return false;
        const wait = renderer.play(world, res.events);
        updateHud();
        await sleep(wait);
        // No afterEvents: a check wants the board to hold still, not the enemy turn to start.
        return true;
      },
      /** Test helper: drop a unit on a square so hover states can be staged. */
      place: (id: number, x: number, y: number) => {
        const u = world.unit(id);
        if (!u) return false;
        u.x = x;
        u.y = y;
        renderer.reset(world);
        return true;
      },
      /** Let the AI drive the player army; used by the headless playtest. */
      auto: async (actions = 60): Promise<number> => {
        let played = 0;
        for (let i = 0; i < actions && phase === 'battle'; i++) {
          if (busy) {
            await sleep(120);
            i--;
            continue;
          }
          if (world.state.turn !== 'white') {
            await sleep(120);
            i--;
            continue;
          }
          const intent = chooseAction(world);
          if (!intent) {
            endTurnPressed();
            continue;
          }
          selectUnit(intent.unitId);
          const mv = view.moves.find((m) => m.to.x === intent.to.x && m.to.y === intent.to.y);
          if (mv) {
            await doMove(mv);
            played++;
          }
        }
        return played;
      },
      win: () => {
        const k = world.king('black');
        if (k) {
          k.hp = 0;
          k.alive = false;
        }
        world.state.status = 'won';
        endStage('won');
      },
      lose: () => {
        const k = world.king('white');
        if (k) {
          k.hp = 0;
          k.alive = false;
        }
        world.state.status = 'lost';
        endStage('lost');
      },
    };
  }

  const forced = Number(params.get('stage'));
  if (Number.isFinite(forced) && forced >= 1) {
    stageIndex = Math.min(STAGES.length - 1, forced - 1);
    relics = (params.get('relics') ?? '').split(',').filter(Boolean);
    startStage();
    if (params.get('begin') === '1') beginBattle();
  }

  // A demo board for one rule of the field: `?level=rain`, `meteor`, `boss`, `fleet` or `horde`.
  const level = params.get('level');
  if (level && DEMO_STAGES[level]) {
    draftStage = DEMO_STAGES[level];
    stageIndex = 1;
    relics = [];
    startStage();
    // A demo opens where its rule is: the sky over the army, or the court it is about.
    renderer.focus(world.state.w / 2, level === 'meteor' ? world.state.h - 3 : 3);
    beginBattle();
  }

  // Dev only: registering the cache sw against Vite's unbundled URLs serves a stale sheet.
  if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  }
  console.log('[KC:BOOT] Kingdoms Chess ready');
}

void boot();
